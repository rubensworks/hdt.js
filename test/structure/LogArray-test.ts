import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import type { IByteSource } from '../../lib/io/IByteSource';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { WindowReader } from '../../lib/io/WindowReader';
import { LogArray, parseLogArrayHeader } from '../../lib/structure/LogArray';
import { crc8 } from '../../lib/util/Crc';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';
import { runSteps } from '../../lib/util/Steps';

function header(type: number, bits: number, length: number[]): Uint8Array {
  const data = [ type, bits, ...length ];
  return new Uint8Array([ ...data, crc8(new Uint8Array(data), 0, data.length) ]);
}

function vbyte(value: number): number[] {
  const bytes: number[] = [];
  while (value > 127) {
    bytes.push(value & 127);
    value >>>= 7;
  }
  bytes.push(value | 0x80);
  return bytes;
}

function serialize(array: LogArray): Uint8Array {
  const data = array.region.page(0).bytes.subarray(0, array.region.length);
  const head = header(1, array.bits, vbyte(array.length));
  return new Uint8Array([ ...head, ...data, 0, 0, 0, 0 ]);
}

/**
 * A source with views of the given data, followed by zeros, such as a memory-mapped file.
 */
function createViewSource(data: Uint8Array): IByteSource {
  const mapping = new Uint8Array(data.length + 16);
  mapping.set(data);
  return {
    inMemory: false,
    getSize: async() => data.length,
    read: async(offset, length) => data.subarray(offset, offset + length),
    view: (offset, length) => mapping.subarray(offset, offset + length),
    close: async() => {},
  };
}

function concat(chunks: Uint8Array[]): Uint8Array {
  return new Uint8Array(chunks.flatMap(chunk => [ ...chunk ]));
}

let seed = 1;
function random(): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed / 2_147_483_648;
}

describe('parseLogArrayHeader', () => {
  it('parses a header', () => {
    expect(parseLogArrayHeader(header(1, 5, [ 0x83 ]))).toEqual({ bits: 5, length: 3, headerLength: 4, dataLength: 2 });
  });

  it('throws on unsupported types', () => {
    expect(() => parseLogArrayHeader(header(2, 5, [ 0x83 ]))).toThrow('Unsupported HDT sequence type 2');
  });

  it('throws on too many bits', () => {
    expect(() => parseLogArrayHeader(header(1, 54, [ 0x83 ]))).toThrow('Unsupported HDT sequence with 54 bits');
  });

  it('throws on CRC mismatches', () => {
    const data = header(1, 5, [ 0x83 ]);
    data[3]++;
    expect(() => parseLogArrayHeader(data)).toThrow('header CRC mismatch');
  });

  it('throws on truncated data', () => {
    const data = header(1, 5, [ 0x01, 0x83 ]);
    for (let length = 0; length < data.length; length++) {
      expect(() => parseLogArrayHeader(data.subarray(0, length))).toThrow(EndOfWindowError);
    }
  });
});

describe('LogArray', () => {
  const cache = new PageCache(Number.POSITIVE_INFINITY);

  it.each([ 1, 3, 8, 13, 31, 32, 33, 47, 53 ])('stores and reads %d-bit values', (bits) => {
    const values = Array.from({ length: 200 }, () => Math.floor(random() * (2 ** bits)));
    values[0] = (2 ** bits) - 1;
    const array = LogArray.fromValues(values, bits, cache);
    expect(array).toHaveLength(200);
    expect(values.map((_, i) => array.get(i))).toEqual(values);
  });

  it.each([ 1, 3, 13, 31, 32, 33, 53 ])('sets %d-bit values of allocated arrays', (bits) => {
    const values = Array.from({ length: 200 }, () => Math.floor(random() * (2 ** bits)));
    const array = LogArray.allocate(200, bits, cache);
    expect(array).toHaveLength(200);
    expect(array.get(199)).toBe(0);
    // Overwriting values must clear their previous bits
    for (let i = 0; i < 200; i++) {
      array.set(i, (2 ** bits) - 1);
    }
    for (const [ i, value ] of values.entries()) {
      array.set(i, value);
    }
    expect(values.map((_, i) => array.get(i))).toEqual(values);
  });

  it('reads values across pages', async() => {
    const values = Array.from({ length: 300 }, () => Math.floor(random() * (2 ** 45)));
    const data = serialize(LogArray.fromValues(values, 45, cache));
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
    const { array, byteLength } = await LogArray.read(reader, 0, new PageCache(256), 16);
    expect(byteLength).toBe(data.length);
    for (const [ i, value ] of values.entries()) {
      await array.ensure(i, i + 1);
      expect(array.get(i)).toBe(value);
    }
    expect(array.ensure(5, 5)).toBeUndefined();
  });

  it.each([ 1, 7, 31, 32, 33, 53 ])('decodes ranges of %d-bit values', async(bits) => {
    const values = Array.from({ length: 300 }, () => Math.floor(random() * (2 ** bits)));
    const resident = LogArray.fromValues(values, bits, cache);
    const out = new Float64Array(310);
    resident.decode(5, 290, out, 3);
    expect([ ...out.subarray(3, 288) ]).toEqual(values.slice(5, 290));

    const data = serialize(resident);
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
    const { array } = await LogArray.read(reader, 0, new PageCache(Number.POSITIVE_INFINITY), 16);
    await array.ensure(0, 300);
    const pagedOut = new Float64Array(300);
    array.decode(0, 300, pagedOut, 0);
    expect([ ...pagedOut ]).toEqual(values);
  });

  it.each([ 3, 13, 32, 33, 53 ])('reads %d-bit values of views that start anywhere', async(bits) => {
    const values = Array.from({ length: 100 }, () => Math.floor(random() * (2 ** bits)));
    const serialized = serialize(LogArray.fromValues(values, bits, cache));
    for (let skip = 0; skip < 8; skip++) {
      const data = new Uint8Array(skip + serialized.length);
      data.set(serialized, skip);
      const source = createViewSource(data);
      const reader = new WindowReader(new PagedRegion(source, cache, 0, data.length, 64));
      const { array, byteLength } = await LogArray.read(reader, skip, new PageCache(256), 16);
      expect(byteLength).toBe(serialized.length);
      expect(array.region.mapped).toBe(true);
      // Views start at a multiple of 8 bytes
      expect(array.region.start % 8).toBe(0);
      const headerLength = serialized.length - Math.ceil((bits * 100) / 8) - 4;
      expect(array.offset).toBe(((skip + headerLength) % 8) * 8);
      expect(array.ensure(0, 100)).toBeUndefined();
      expect(array.ensureRanges([ 0, 10, 50, 60 ])).toBeUndefined();
      expect(array.ensureIndexes([ 5, 99 ], 0, 2)).toBeUndefined();
      expect(array.isLoaded(99)).toBe(true);
      expect(values.map((_, i) => array.get(i))).toEqual(values);
      const out = new Float64Array(100);
      array.decode(0, 100, out, 0);
      expect([ ...out ]).toEqual(values);
      const copiedReader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
      const copied = await LogArray.read(copiedReader, skip, cache, 16);
      expect(concat(await array.serialize())).toEqual(concat(await copied.array.serialize()));
    }
  });

  it('reads values at bit positions beyond 32 bits', () => {
    const words = new Uint32Array([ 0xFFFFFFFF, 0xFF, 0 ]);
    const region = <PagedRegion> <unknown> { resident: false, pageSize: 2 ** 30, pages: { 5: { words }}};
    const array = new LogArray(40, 2 ** 31, region);
    expect(array.get(2 ** 30)).toBe((2 ** 40) - 1);
  });

  it('searches values', async() => {
    const array = LogArray.fromValues([ 1, 3, 5, 7, 9, 11 ], 4, cache);
    await expect(array.binarySearch(7, 0, 6)).resolves.toBe(3);
    await expect(array.binarySearch(1, 0, 6)).resolves.toBe(0);
    await expect(array.binarySearch(11, 0, 6)).resolves.toBe(5);
    await expect(array.binarySearch(6, 0, 6)).resolves.toBe(-1);
    await expect(array.binarySearch(12, 0, 6)).resolves.toBe(-1);
    await expect(array.binarySearch(0, 0, 6)).resolves.toBe(-1);
    await expect(array.binarySearch(7, 4, 6)).resolves.toBe(-1);
  });

  it('searches and loads values lazily', async() => {
    const values = Array.from({ length: 100 }, (_, i) => i * 2);
    const data = serialize(LogArray.fromValues(values, 8, cache));
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
    const { array } = await LogArray.read(reader, 0, new PageCache(1_000), 16);
    await expect(array.binarySearch(42, 0, 100)).resolves.toBe(21);
    const pins = new PinSet();
    await expect(array.binarySearch(44, 0, 100, pins)).resolves.toBe(22);
    pins.release();
    expect(array.region.pages.filter(Boolean).length).toBeLessThan(array.region.pages.length);
  });

  it('finds lower bounds', async() => {
    const values = Array.from({ length: 1_000 }, (_, i) => Math.floor(i / 3) * 2);
    const resident = LogArray.fromValues(values, 11, cache);
    const data = serialize(resident);
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
    const { array: paged } = await LogArray.read(reader, 0, new PageCache(512), 16);
    const pins = new PinSet();
    for (const array of [ resident, paged ]) {
      for (const [ from, to ] of [[ 0, 1_000 ], [ 100, 900 ], [ 5, 5 ], [ 999, 1_000 ]]) {
        for (const value of [ -1, 0, 1, 2, 301, 302, 666, 667, 700 ]) {
          const expected = values.slice(from, to).findIndex(current => current >= value);
          await expect(runSteps(array.lowerBoundSteps(value, from, to, pins)))
            .resolves.toBe(expected < 0 ? to : from + expected);
        }
      }
    }
    pins.release();
  });

  it('passes on errors when finding lower bounds', async() => {
    const values = Array.from({ length: 1_000 }, (_, i) => i);
    const data = serialize(LogArray.fromValues(values, 10, cache));
    const source = new ByteSourceBuffer(data);
    const reader = new WindowReader(new PagedRegion(source, cache, 0, data.length, 64));
    const { array } = await LogArray.read(reader, 0, new PageCache(512), 16);
    jest.spyOn(source, 'read').mockRejectedValue(new Error('read failed'));
    const pins = new PinSet();
    await expect(runSteps(array.lowerBoundSteps(500, 0, 1_000, pins))).rejects.toThrow('read failed');
    pins.release();
  });

  it('loads values at given indexes', async() => {
    const values = Array.from({ length: 100 }, (_, i) => i);
    const data = serialize(LogArray.fromValues(values, 8, cache));
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), cache, 0, data.length, 64));
    const { array } = await LogArray.read(reader, 0, new PageCache(1_000), 16);
    const indexes = [ 3, 50, 99 ];
    await array.ensureIndexes(indexes, 0, 3);
    expect(indexes.map(i => array.get(i))).toEqual(indexes);
    expect(array.ensureIndexes(indexes, 0, 3)).toBeUndefined();
    expect(LogArray.fromValues(values, 8, cache).ensureIndexes(indexes, 0, 3)).toBeUndefined();
  });
});
