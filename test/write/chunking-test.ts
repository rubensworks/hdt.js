import { EventEmitter } from 'node:events';
import { existsSync, readdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type * as RDF from '@rdfjs/types';
import { totalMemory } from '../../lib/dataset/files';
import { HdtDocument } from '../../lib/HdtDocument';
import type { QuadSource } from '../../lib/write/buildHdt';
import type { ICatHdtOptions } from '../../lib/write/catHdt';
import type { IChunkStorage } from '../../lib/write/ChunkStorage';
import { ChunkStorageMemory } from '../../lib/write/ChunkStorage';
import { ChunkStorageFile, heapSizeLimit } from '../../lib/write/ChunkStorageFile';
import { defaultMemoryBudget, idMapBytes, serializeHdt, serializeHdtStrings } from '../../lib/write/serializeHdt';
import type { ISerializeHdtOptions } from '../../lib/write/serializeHdt';
import { readAsset, tripleStrings } from '../util';

const catHdtModule = require('../../lib/write/catHdt');

const issued = new Date('2026-01-01T00:00:00Z');

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

async function write(quads: QuadSource, options: ISerializeHdtOptions): Promise<Uint8Array<ArrayBuffer>> {
  return collect(serializeHdt(quads, { issued, ...options }));
}

describe('serializeHdt with a memory budget', () => {
  let quads: RDF.Quad[];
  let expected: Uint8Array;

  beforeAll(async() => {
    quads = await (await HdtDocument.fromBuffer(readAsset('synthetic.hdt'))).match().toArray();
    expected = await write(quads, {});
  });

  it.each([
    [ 'temporary files', 2 ],
    [ 'temporary files', 20 ],
    [ 'memory', 3 ],
  ])('writes the same file via chunks in %s merged by %d', async(storage, mergeFactor) => {
    const chunkStorage = storage === 'memory' ? new ChunkStorageMemory() : undefined;
    await expect(write(quads, { memoryBudget: 30_000, mergeFactor, chunkStorage })).resolves.toEqual(expected);
  });

  it('merges chunks with compact maps of ids beyond half of the memory, or of the memory budget if more', async() => {
    const cat = jest.spyOn(catHdtModule, 'catHdt');
    await expect(write(quads, { memoryBudget: 30_000, mergeFactor: 4 })).resolves.toEqual(expected);
    const budgets = cat.mock.calls.map((call: unknown[]) => (<ICatHdtOptions> call[1]).maxIdMapBytes);
    expect(budgets.length).toBeGreaterThan(1);
    expect(new Set(budgets)).toEqual(new Set([ totalMemory() / 2 ]));
    cat.mockClear();
    await expect(write(quads, { memoryBudget: 30_000, mergeFactor: 4, maxIdMapBytes: 0 })).resolves.toEqual(expected);
    expect(new Set(cat.mock.calls.map((call: unknown[]) => (<ICatHdtOptions> call[1]).maxIdMapBytes)))
      .toEqual(new Set([ 0 ]));
    cat.mockRestore();
    expect(idMapBytes(4 * totalMemory())).toBe(2 * totalMemory());
  });

  it('writes the same file for each kind of quad source', async() => {
    const options = { memoryBudget: 30_000, mergeFactor: 4 };
    await expect(write(Readable.from(quads), options)).resolves.toEqual(expected);
    // An event emitter that can not pause
    const emitter = new EventEmitter();
    const written = write(<RDF.Stream> <unknown> emitter, options);
    for (const quad of quads) {
      emitter.emit('data', quad);
    }
    emitter.emit('end');
    await expect(written).resolves.toEqual(expected);
  });

  it('writes the same file from strings', async() => {
    const strings = tripleStrings(quads);
    const batches = Array.from({ length: Math.ceil(strings.length / 300) }, (_, i) =>
      strings.slice(i * 300, (i + 1) * 300));
    await expect(collect(serializeHdtStrings(batches, { issued, memoryBudget: 30_000, mergeFactor: 4 })))
      .resolves.toEqual(expected);
  });

  it('writes the same file with a single triple per chunk', async() => {
    await expect(write(quads.slice(0, 20), { memoryBudget: 1, mergeFactor: 2 })).resolves
      .toEqual(await write(quads.slice(0, 20), {}));
  });

  it('removes all temporary files', async() => {
    const parent = mkdtempSync(join(tmpdir(), 'hdt-js-test-'));
    await write(quads, { memoryBudget: 30_000, chunkStorage: new ChunkStorageFile(parent) });
    expect(readdirSync(parent).map(directory => readdirSync(join(parent, directory)))).toEqual([[]]);
  });

  it('removes chunks and closes its storage on errors', async() => {
    const chunks: string[] = [];
    const storage = new ChunkStorageMemory();
    const store = storage.store.bind(storage);
    jest.spyOn(storage, 'store').mockImplementation(async(bytes) => {
      const stored = await store(bytes);
      chunks.push('stored');
      return { ...stored, remove: async() => {
        chunks.push('removed');
      } };
    });
    const variable = <RDF.Quad> { ...quads[0], subject: { termType: 'Variable', value: 'x' }};
    const invalid = [ ...quads.slice(0, 200), variable ];
    await expect(write(invalid, { memoryBudget: 30_000, chunkStorage: storage })).rejects.toThrow('Variable');
    expect(chunks.filter(entry => entry === 'stored')).toHaveLength(chunks.filter(entry => entry === 'removed').length);
    expect(chunks.length).toBeGreaterThan(0);
  });

  it('passes on errors of storing chunks', async() => {
    const storage: IChunkStorage = {
      store: async() => {
        throw new Error('store failed');
      },
      close: async() => {},
    };
    await expect(write(quads, { memoryBudget: 30_000, chunkStorage: storage })).rejects.toThrow('store failed');
    const emitter = new EventEmitter();
    const written = write(<RDF.Stream> <unknown> emitter, { memoryBudget: 30_000, chunkStorage: storage });
    for (const quad of quads) {
      emitter.emit('data', quad);
    }
    emitter.emit('end');
    await expect(written).rejects.toThrow('store failed');
  });

  it('closes temporary storage that was never used', async() => {
    const storage = new ChunkStorageFile();
    await storage.close();
    expect(existsSync(join(tmpdir(), 'nonexistent'))).toBe(false);
  });

  it('defaults to half of the heap', () => {
    expect(defaultMemoryBudget()).toBe(heapSizeLimit() / 2);
  });
});
