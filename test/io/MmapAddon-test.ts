import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { HdtDocument } from '../../lib/HdtDocument';
import { ByteSourceMapped, loadMmapAddon } from '../../lib/io/ByteSourceMapped';
import { ASSETS, readExpected } from '../util';

// The native addon of the package in mmap/, which is only tested if it is built, such as via `npm run install`
const addon = loadMmapAddon(join(__dirname, '..', '..', 'mmap'));

describe('hdt-js-mmap', () => {
  if (!addon) {
    it.todo('is tested once it is built');
    return;
  }
  const mmap = addon;
  const directory = mkdtempSync(join(tmpdir(), 'hdt-'));

  function mapFile(data: Uint8Array, padding: number): ArrayBuffer {
    const path = join(directory, `${data.length}.bin`);
    writeFileSync(path, data);
    const descriptor = openSync(path, 'r');
    try {
      return mmap.map(descriptor, padding);
    } finally {
      closeSync(descriptor);
    }
  }

  // The mappings of the process are only listed on Linux
  (existsSync('/proc/self/maps') ? it : it.skip)('releases the mappings of workers that stop', async() => {
    writeFileSync(join(directory, 'worker.bin'), new Uint8Array(65_536).fill(1));
    // The mappings list resolved paths
    const path = realpathSync(join(directory, 'worker.bin'));
    const mappings = (): number => readFileSync('/proc/self/maps', 'utf8').split('\n')
      .filter(line => line.includes(path)).length;
    const worker = new Worker(`
      const { closeSync, openSync } = require('node:fs');
      const { parentPort, workerData } = require('node:worker_threads');
      const descriptor = openSync(workerData.path, 'r');
      globalThis.mapping = require(workerData.addon).map(descriptor, 16);
      closeSync(descriptor);
      parentPort.postMessage(new Uint8Array(globalThis.mapping)[0]);
      // Runs until it is terminated
      parentPort.on('message', () => {});
    `, { eval: true, workerData: { addon: join(__dirname, '..', '..', 'mmap'), path }});
    await expect(new Promise(resolve => worker.once('message', resolve))).resolves.toBe(1);
    expect(mappings()).toBeGreaterThan(0);
    await worker.terminate();
    expect(mappings()).toBe(0);
  });

  it.each([ 0, 1, 4_095, 4_096, 4_097, 65_536 ])('maps files of %d bytes followed by zeros', (size) => {
    const data = new Uint8Array(size).map((_, i) => (i % 251) + 1);
    const mapping = mapFile(data, 16);
    expect(mapping.byteLength).toBe(size + 16);
    expect(new Uint8Array(mapping, 0, size)).toEqual(data);
    expect(new Uint8Array(mapping, size)).toEqual(new Uint8Array(16));
    mmap.advise(mapping, 0, mapping.byteLength, 'load');
    mmap.advise(mapping, 1, size, 'random');
  });

  it('can not be detached, since that would release mappings while they are used', () => {
    const mapping = mapFile(new Uint8Array(10).fill(1), 0);
    expect(() => structuredClone(mapping, { transfer: [ mapping ]})).toThrow('ArrayBufferDetachKey');
    expect(new Uint8Array(mapping)[9]).toBe(1);
  });

  it('rejects invalid arguments', () => {
    const mapping = mapFile(new Uint8Array(10), 0);
    expect(() => mmap.advise(mapping, 5, 6, 'load')).toThrow('outside of the buffer');
    expect(() => mmap.advise(mapping, 0, 1, <any> 'sequential')).toThrow('must be \'random\' or \'load\'');
    expect(() => mmap.advise(<any> {}, 0, 1, 'load')).toThrow('Expected an ArrayBuffer');
    expect(() => mmap.map(<any> 'file', 0)).toThrow('Expected a file descriptor');
    expect(() => mmap.map(0, -1)).toThrow('Expected a file descriptor');
  });

  it('throws if files can not be mapped', () => {
    const descriptor = openSync(directory, 'r');
    try {
      expect(() => mmap.map(descriptor, 16)).toThrow('mmap');
    } finally {
      closeSync(descriptor);
    }
    expect(() => mmap.map(descriptor, 16)).toThrow('fstat');
  });

  it.each([ 'edge', 'single', 'synthetic', 'lists' ])('opens %s with the same results as hdt-cpp', async(name) => {
    const expected = readExpected(name);
    const document = await HdtDocument.fromSource(ByteSourceMapped.open(join(ASSETS, `${name}.hdt`), mmap)!, {
      index: ByteSourceMapped.open(join(ASSETS, `${name}.hdt.index.v1-1`), mmap),
    });
    for (const [ role, id, value ] of expected.dictionary) {
      expect(document.dictionary.idToString(id, role)).toBe(value);
      await expect(document.dictionary.stringToId(value, role)).resolves.toBe(id);
    }
    for (const [ s, p, o, offset, limit, count, exact, triples ] of expected.patterns) {
      const actual: number[] = [];
      for await (const batch of document.searchTripleIds(s, p, o, { offset, limit })) {
        for (let i = 0; i < batch.length; i++) {
          actual.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
        }
      }
      expect([ s, p, o, offset, limit, actual ]).toEqual([ s, p, o, offset, limit, triples ]);
      await expect(document.searcher.count(s, p, o)).resolves.toEqual({ count, exact });
    }
    await document.close();
  });
});
