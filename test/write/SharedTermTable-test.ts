import { Worker } from 'node:worker_threads';
import { sortUtf8 } from '../../lib/write/compareUtf8';
import { ensure } from '../../lib/write/growable';
import { SharedTermTable } from '../../lib/write/SharedTermTable';

const decoder = new TextDecoder();

/**
 * Release the locks of all segments in another thread, a while after it started.
 */
async function releaseLater(table: SharedTermTable, state: number, act: () => void): Promise<void> {
  const control = new Int32Array(table.buffers.control);
  for (let segment = 0; segment < 256; segment++) {
    control[2 + (segment * 16)] = state;
  }
  const worker = new Worker(`
    const { parentPort, workerData } = require('node:worker_threads');
    const control = new Int32Array(workerData);
    parentPort.postMessage('started');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    for (let segment = 0; segment < 256; segment++) {
      Atomics.store(control, 2 + (segment * 16), 0);
      Atomics.notify(control, 2 + (segment * 16));
    }
  `, { eval: true, workerData: table.buffers.control });
  await new Promise(resolve => worker.once('message', resolve));
  act();
  await worker.terminate();
}

describe('SharedTermTable', () => {
  it('gives strings ids in order of insertion', () => {
    const table = new SharedTermTable();
    expect(table.estimatedBytes).toBe(0);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"b"')).toBe(1);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('')).toBe(2);
    expect(table.add('')).toBe(2);
    // Bytes are counted in KiB once the thread commits them
    expect(table.estimatedBytes).toBe(3 * 48);
    table.add(`<${'x'.repeat(2_000)}>`);
    table.commit();
    expect(table.estimatedBytes).toBe((2 * 1_024) + (4 * 48));
    table.add(`<${'y'.repeat(100)}>`);
    table.commit();
    expect(table.estimatedBytes).toBe((4 * 1_024) + (5 * 48));
    expect(decoder.decode(table.bytes(1))).toBe('"b"');
    expect(table.bytes(2)).toEqual(new Uint8Array(0));
    expect(table.size).toBe(5);
  });

  it('stores strings with other characters than ASCII as UTF-8', () => {
    const table = new SharedTermTable();
    expect(table.add('"é"')).toBe(0);
    expect(table.add('"😀"')).toBe(1);
    expect(table.add('"é"')).toBe(0);
    expect(table.add('"😀"')).toBe(1);
    expect(table.bytes(0)).toEqual(new TextEncoder().encode('"é"'));
    // Longer than the buffer of encoded strings, and than a block
    const long = `"${'é'.repeat(1_000_000)}"`;
    expect(table.add(long)).toBe(2);
    expect(table.add(long)).toBe(2);
    expect(decoder.decode(table.bytes(2))).toBe(long);
    expect(table.add('<c>')).toBe(3);
  });

  it('finds strings among many, which other tables of the same buffers find too', () => {
    const table = new SharedTermTable();
    const other = new SharedTermTable(table.buffers);
    // More than fit in the first slots of segments, and than the first arrays of ids
    // With strings of the same lengths and hashes, of which half have other characters than ASCII
    const count = 1_100_000;
    const value = (i: number): string => i % 2 === 0 ? `<http://ex.org/${i}>` : `"é${i}"`;
    const wrong: number[] = [];
    for (let i = 0; i < count; i++) {
      if (table.add(value(i)) !== i) {
        wrong.push(i);
      }
    }
    for (let i = 0; i < count; i += 997) {
      if (other.add(value(i)) !== i || table.add(value(i)) !== i) {
        wrong.push(i);
      }
    }
    expect(wrong).toEqual([]);
    expect(other.add('<new>')).toBe(count);
    expect(table.add('<new>')).toBe(count);
    expect(table.size).toBe(count + 1);
  });

  it('tells strings with the same hashes apart', () => {
    const table = new SharedTermTable();
    // Strings of which the FNV-1a hashes of the bytes are the same
    for (const [ left, right ] of [[ '<1565786>', '<2024240>' ], [ '"é1412789"', '"é1649192"' ]]) {
      const id = table.add(left);
      expect(table.add(right)).toBe(id + 1);
      expect(table.add(left)).toBe(id);
      expect(table.add(right)).toBe(id + 1);
    }
  });

  it('finds strings that other tables of the same buffers added', () => {
    const table = new SharedTermTable();
    const ascii = new SharedTermTable(table.buffers);
    const bytes = new SharedTermTable(table.buffers);
    const roles = new SharedTermTable(table.buffers);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
    expect(ascii.add('<a>')).toBe(0);
    expect(bytes.add('"é"')).toBe(1);
    roles.setRole(1, 2);
    roles.setRole(1, 2);
    roles.setRole(1, 1);
    table.refresh();
    expect(table.roles[1]).toBe(3);
    expect(table.roles[0]).toBe(0);
  });

  it('sorts ids in the order of the UTF-8 bytes of their strings', () => {
    const table = new SharedTermTable();
    const values = [ '<b>', '<a>', '"a"', '', '"é"', '"😀"', '"\uFFFF"', '<ab>', '<a', '"a"@en', '"a"^^<x>' ];
    for (let i = 0; i < 300; i++) {
      values.push(`<http://ex.org/${(i * 7_919) % 300}>`, `"${i % 13}"`, `_:b${i}`);
    }
    const ids = Uint32Array.from(values, value => table.add(value));
    const sorted = [ ...table.sort(ids) ].map(id => decoder.decode(table.bytes(id)));
    expect(sorted).toEqual(sortUtf8(values));
  });

  it('gives strings the ids of other threads that added them while it waited for their locks', () => {
    const table = new SharedTermTable();
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
    // Strings are found without locks before they are added
    jest.spyOn(<any> table, 'findAscii').mockReturnValueOnce(-1);
    jest.spyOn(<any> table, 'findBytes').mockReturnValueOnce(-1);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
    expect(table.size).toBe(2);
  });

  it('waits for the locks of other threads', async() => {
    const table = new SharedTermTable();
    // Locked without and with waiting threads
    await releaseLater(table, 1, () => expect(table.add('<a>')).toBe(0));
    await releaseLater(table, 2, () => expect(table.add('"é"')).toBe(1));
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
  });

  it('finds strings of which another thread grew some of the arrays of ids', () => {
    const buffers = SharedTermTable.allocate();
    // Another thread is growing the arrays
    ensure(buffers.offsets, 1_024 * 8, '');
    ensure(buffers.lengths, 1_024 * 4, '');
    const table = new SharedTermTable(buffers);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"é"')).toBe(1);
    expect(table.size).toBe(2);
    expect(decoder.decode(table.bytes(0))).toBe('<a>');
  });

  it('removes all strings once cleared', () => {
    const table = new SharedTermTable();
    const other = new SharedTermTable(table.buffers);
    for (let i = 0; i < 2_000; i++) {
      table.setRole(table.add(`<${i}>`), 1);
    }
    other.add('"é"');
    table.commit();
    expect(table.estimatedBytes).toBeGreaterThan(0);
    table.clear();
    other.forget();
    expect(table.size).toBe(0);
    expect(table.estimatedBytes).toBe(0);
    expect(table.add('<b>')).toBe(0);
    expect(other.add('"é"')).toBe(1);
    expect(table.add('<0>')).toBe(2);
    expect(other.add('<b>')).toBe(0);
    expect([ ...table.roles.subarray(0, 3) ]).toEqual([ 0, 0, 0 ]);
    expect(decoder.decode(other.bytes(1))).toBe('"é"');
  });

  it('fails once it has too many terms', () => {
    const table = new SharedTermTable();
    new Int32Array(table.buffers.control)[0] = -(2 ** 31);
    expect(() => table.add('<a>')).toThrow('Too many terms for a shared term table');
  });
});
