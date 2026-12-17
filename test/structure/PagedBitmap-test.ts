import type { IByteSource } from '../../lib/io/IByteSource';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { WindowReader } from '../../lib/io/WindowReader';
import { Bitmap, SUPERBLOCK_WORDS } from '../../lib/structure/Bitmap';
import type { IReadBitmapOptions } from '../../lib/structure/PagedBitmap';
import { PagedBitmap, readBitmap, readCrc } from '../../lib/structure/PagedBitmap';
import { parseRankDirectory, serializeRankDirectory } from '../../lib/structure/RankDirectory';
import { crc8 } from '../../lib/util/Crc';
import { encodeVByte } from '../../lib/util/VByte';

let seed = 11;
function random(): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed / 2_147_483_648;
}

function concatenate(chunks: Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

/**
 * A source of bytes that are not in memory, which reads them asynchronously, or synchronously too.
 */
function source(bytes: Uint8Array, synchronous: boolean): IByteSource {
  return {
    getSize: async() => bytes.length,
    read: async(offset, length) => bytes.subarray(offset, offset + length),
    close: async() => {},
    inMemory: false,
    ...synchronous ?
        {
          readInto(offset: number, target: Uint8Array): number {
            const data = bytes.subarray(offset, offset + target.length);
            target.set(data);
            return data.length;
          },
        } :
        {},
  };
}

function reader(byteSource: IByteSource, size: number): WindowReader {
  return new WindowReader(new PagedRegion(byteSource, new PageCache(1_000_000), 0, size, 64));
}

function options(overrides: Partial<IReadBitmapOptions> = {}): IReadBitmapOptions {
  return {
    residentCache: new PageCache(Number.POSITIVE_INFINITY),
    // Room for a few pages, so that pages are evicted
    cache: new PageCache(3 * 8_200),
    pageSize: 8_192,
    residentSize: 0,
    ...overrides,
  };
}

/**
 * Run an operation once the data it needs is loaded and pinned.
 */
async function loaded<T>(ensure: (pins: PinSet) => Promise<void> | undefined, operation: () => T): Promise<T> {
  const pins = new PinSet();
  try {
    await ensure(pins);
    return operation();
  } finally {
    pins.release();
  }
}

function randomBitmap(bits: number, density: number): Bitmap {
  const ones: number[] = [];
  for (let i = 0; i < bits; i++) {
    if (random() < density) {
      ones.push(i);
    }
  }
  return Bitmap.fromOnes(bits, ones);
}

describe('PagedBitmap', () => {
  it.each([ true, false ])('scans without WebAssembly, synchronously: %s', async(synchronous) => {
    const expected = randomBitmap(140_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const location = bitmap0Location(bytes.length, expected.bits);
    const webAssembly = globalThis.WebAssembly;
    let scan: typeof PagedBitmap.scan | undefined;
    try {
      (<{ WebAssembly: unknown }> <unknown> globalThis).WebAssembly = undefined;
      jest.isolateModules(() => {
        const isolated = <typeof import('../../lib/structure/PagedBitmap')> require('../../lib/structure/PagedBitmap');
        scan = isolated.PagedBitmap.scan;
      });
      const superRanks = await scan!(source(bytes, synchronous), location.dataOffset, expected.bits);
      expect([ ...superRanks ]).toEqual([ ...expected.superRanks ]);
    } finally {
      globalThis.WebAssembly = webAssembly;
    }
  });

  it('scans asynchronous sources with multiple reads at once', async() => {
    // One bit per byte, so that each superblock of 8,192 bytes has 8,192 ones
    const bytes = new Uint8Array((10 * 1_048_576) + 100).fill(1);
    let reading = 0;
    let maximum = 0;
    const delayed: IByteSource = {
      ...source(bytes, false),
      async read(offset, length) {
        maximum = Math.max(maximum, ++reading);
        await new Promise(resolve => setTimeout(resolve, 1));
        reading--;
        return bytes.subarray(offset, offset + length);
      },
    };
    const superRanks = await PagedBitmap.scan(delayed, 0, bytes.length * 8);
    expect(superRanks).toHaveLength(Math.ceil(bytes.length / 8_192) + 1);
    expect([ ...superRanks ].every((ones, i) => ones === Math.min(i * 8_192, bytes.length))).toBe(true);
    expect(maximum).toBe(8);
  });

  it('rejects scans of which a read fails', async() => {
    const bytes = new Uint8Array(3 * 1_048_576);
    const failing: IByteSource = {
      ...source(bytes, false),
      read: async offset => offset > 0 ? Promise.reject(new Error('failed read')) : bytes.subarray(0, 1_048_576),
    };
    await expect(PagedBitmap.scan(failing, 0, bytes.length * 8)).rejects.toThrow('failed read');
  });

  describe.each([[ 'synchronous', true ], [ 'asynchronous', false ]])('over a %s source', (_name, synchronous) => {
    it.each([
      [ 0, 0.5 ],
      [ 1, 1 ],
      [ 100, 0.5 ],
      [ 70_000, 0.3 ],
      [ 140_000, 0.9 ],
      [ 300_000, 0.0005 ],
      [ 300_000, 0 ],
    ])('behaves like a loaded bitmap of %d bits with density %d', async(bits, density) => {
      const expected = randomBitmap(bits, density);
      const bytes = concatenate(expected.serialize());
      const read = await readBitmap(reader(source(bytes, synchronous), bytes.length), 0, options());
      expect(read.byteLength).toBe(bytes.length);
      const bitmap = await read.bitmap;
      expect(bitmap).toBeInstanceOf(PagedBitmap);
      expect(bitmap.bits).toBe(bits);
      expect(bitmap.ones).toBe(expected.ones);
      expect([ ...bitmap.superRanks ]).toEqual([ ...expected.superRanks ]);
      const step = Math.max(1, Math.floor(bits / 3_000));
      for (let position = 0; position < bits + 40; position += step) {
        const range = (pins: PinSet): Promise<void> | undefined => bitmap.ensureBits(position, position + 1, pins);
        // Positions beyond the bits are not accessed
        await expect(loaded(range, () => position < bits && bitmap.access(position)))
          .resolves.toBe(position < bits && expected.access(position));
        await expect(loaded(range, () => bitmap.rank1(position))).resolves.toBe(expected.rank1(position));
        await expect(loaded(pins => bitmap.ensureNextOne(position, pins), () => bitmap.nextOne(position)))
          .resolves.toBe(expected.nextOne(position));
        // The one after a position, given which one it is
        const k = position === 0 ? 1 : expected.rank1(position - 1) + 1;
        await expect(loaded(pins => bitmap.ensureSelect(k, pins), () => bitmap.nextOneFrom(position, k)))
          .resolves.toBe(expected.nextOneFrom(position));
        const limit = position + (step * 7);
        await expect(loaded(pins => bitmap.ensureBits(position, limit, pins), () =>
          bitmap.nextOneBefore(position, limit))).resolves.toBe(expected.nextOneBefore(position, limit));
      }
      for (let k = 1; k <= expected.ones + 1; k += Math.max(1, Math.floor(expected.ones / 3_000))) {
        await expect(loaded(pins => bitmap.ensureSelect(k, pins), () => bitmap.select1(k)))
          .resolves.toBe(expected.select1(k));
      }
      expect(bitmap.ensureSelect(0)).toBeUndefined();
      expect(concatenate(await bitmap.serialize())).toEqual(bytes);
    });
  });

  it('only loads pages that it needs', async() => {
    const expected = randomBitmap(500_000, 0.5);
    const bytes = concatenate(expected.serialize());
    const byteSource = source(bytes, false);
    const read = jest.spyOn(byteSource, 'read');
    const bitmap = <PagedBitmap> await (await readBitmap(reader(byteSource, bytes.length), 0, options({
      directory: async() => parseRankDirectory(serializeRankDirectory([{
        offset: 0,
        bits: expected.bits,
        crc: await readCrc(byteSource, bitmap0Location(bytes.length, expected.bits)),
        superRanks: expected.superRanks,
      }])),
    }))).bitmap;
    read.mockClear();
    await loaded(pins => bitmap.ensureBits(400_000, 400_001, pins), () => bitmap.rank1(400_000));
    // One page of 8 KiB, with the overlap of the next one
    expect(read.mock.calls).toEqual([[ expect.any(Number), 8_200 ]]);
    // Finding the next one loads the page of the position first
    await expect(loaded(pins => bitmap.ensureNextOne(10, pins), () => bitmap.nextOne(10)))
      .resolves.toBe(expected.nextOne(10));
  });

  it('computes its rank directory from the data, unless a matching directory is given', async() => {
    const expected = randomBitmap(100_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const byteSource = source(bytes, false);
    const crc = await readCrc(byteSource, bitmap0Location(bytes.length, expected.bits));
    const scan = jest.spyOn(PagedBitmap, 'scan');
    const entry = { offset: 0, bits: expected.bits, crc, superRanks: expected.superRanks };
    for (const [ directory, scans ] of <const> [
      [ new Map([[ 0, entry ]]), 0 ],
      [ new Map([[ 0, { ...entry, crc: crc + 1 }]]), 1 ],
      [ new Map([[ 0, { ...entry, bits: entry.bits - 1 }]]), 1 ],
      [ new Map([[ 5, entry ]]), 1 ],
      [ undefined, 1 ],
    ]) {
      scan.mockClear();
      const bitmap = await (await readBitmap(reader(byteSource, bytes.length), 0, options({
        directory: async() => directory,
      }))).bitmap;
      expect(scan).toHaveBeenCalledTimes(scans);
      expect([ ...bitmap.superRanks ]).toEqual([ ...expected.superRanks ]);
    }
    scan.mockRestore();
  });

  it('pages small bitmaps of sources with a read cost if they have a rank directory', async() => {
    const expected = randomBitmap(100_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const costly = { ...source(bytes, false), readCost: 1_024 };
    const crc = await readCrc(costly, bitmap0Location(bytes.length, expected.bits));
    const entry = { offset: 0, bits: expected.bits, crc, superRanks: expected.superRanks };
    const read = async(directory: IReadBitmapOptions['directory']): Promise<unknown> =>
      (await readBitmap(reader(costly, bytes.length), 0, options({ residentSize: bytes.length, directory }))).bitmap;
    await expect(read(async() => new Map([[ 0, entry ]]))).resolves.toBeInstanceOf(PagedBitmap);
    // Without a directory, or with an invalid ranks file, they are loaded completely
    await expect(read(async() => undefined)).resolves.toBeInstanceOf(Bitmap);
    await expect(read(() => Promise.reject(new Error('invalid')))).resolves.toBeInstanceOf(Bitmap);
  });

  it('bounds selects without loading data, and loads ranges of selects', async() => {
    const expected = randomBitmap(500_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const bitmap = <PagedBitmap> await (await readBitmap(reader(source(bytes, false), bytes.length), 0, options()))
      .bitmap;
    const superBits = SUPERBLOCK_WORDS * 32;
    for (const k of [ 1, 77_777, expected.ones ]) {
      const [ start, end ] = bitmap.selectBounds(k);
      expect(start).toBeLessThanOrEqual(expected.select1(k));
      expect(end).toBeGreaterThan(expected.select1(k));
      expect(end - start).toBeLessThanOrEqual(superBits);
    }
    expect(bitmap.selectBounds(0)).toEqual([ -1, 0 ]);
    expect(bitmap.selectBounds(expected.ones + 1)).toEqual([ expected.bits, expected.bits + 1 ]);
    expect(bitmap.selectRangeBytes(1, 1)).toBe(SUPERBLOCK_WORDS * 4);
    expect(bitmap.selectRangeBytes(0, expected.ones + 1))
      .toBe(Math.ceil(expected.bits / superBits) * SUPERBLOCK_WORDS * 4);
    expect(bitmap.ensureSelectRange(5, 4)).toBeUndefined();
    expect(bitmap.ensurePositions([ -10 ], 0, 1, 0)).toBeUndefined();
    expect(bitmap.ensureSelects([ 0 ], 0, 1, 0)).toBeUndefined();
    await loaded(pins => bitmap.ensureSelectRange(50_000, 52_000, pins), () => {
      for (let k = 50_000; k <= 52_000; k += 97) {
        expect(bitmap.select1(k)).toBe(expected.select1(k));
      }
    });
  });

  it('copies itself into a resident bitmap once all its pages are loaded', async() => {
    const expected = randomBitmap(100_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const bitmap = <PagedBitmap> await (await readBitmap(reader(source(bytes, false), bytes.length), 0, options({
      cache: new PageCache(1_000_000),
    }))).bitmap;
    expect(bitmap.residentIfLoaded()).toBeUndefined();
    await bitmap.ensureBits(0, expected.bits);
    const copy = bitmap.residentIfLoaded()!;
    expect(copy).toBeInstanceOf(Bitmap);
    expect(copy.location).toEqual(bitmap.location);
    for (let k = 1; k <= expected.ones; k += 1_009) {
      expect(copy.select1(k)).toBe(expected.select1(k));
    }
    expect(copy.rank1(expected.bits - 1)).toBe(expected.rank1(expected.bits - 1));
  });

  it('loads small bitmaps completely', async() => {
    const expected = randomBitmap(1_000, 0.5);
    const bytes = concatenate(expected.serialize());
    const bitmap = await (await readBitmap(reader(source(bytes, false), bytes.length), 0, options({
      residentSize: bytes.length,
    }))).bitmap;
    expect(bitmap).toBeInstanceOf(Bitmap);
    expect(bitmap.ensureBits(0, 10)).toBeUndefined();
    expect(bitmap.ensureSelect(1)).toBeUndefined();
    expect(bitmap.ensureNextOne(0)).toBeUndefined();
    expect(bitmap.ensurePositions([ 1 ], 0, 1, 0)).toBeUndefined();
    expect(bitmap.ensureSelects([ 1 ], 0, 1, 0)).toBeUndefined();
    // The number of bits takes two bytes of the header
    expect(bitmap.location).toEqual({ offset: 0, dataOffset: 4, dataLength: 125 });
  });

  it('rejects bitmaps that can not be read', async() => {
    const expected = randomBitmap(100_000, 0.4);
    const bytes = concatenate(expected.serialize());
    const byteSource = source(bytes, false);
    const read = await readBitmap(reader(byteSource, bytes.length), 0, options({
      directory: () => Promise.reject(new Error('directory failed')),
    }));
    await expect(read.bitmap).rejects.toThrow('directory failed');
  });

  it('supports positions beyond 2^32 without loading the whole bitmap', async() => {
    // Every word has its first bit set
    const bits = (2 ** 33) + 100;
    const words = Math.ceil(bits / 32);
    const headerBytes = [ 1 ];
    encodeVByte(bits, headerBytes);
    headerBytes.push(crc8(new Uint8Array(headerBytes), 0, headerBytes.length));
    const dataOffset = headerBytes.length;
    const dataLength = Math.ceil(bits / 8);
    const crcBytes = [ 0x78, 0x56, 0x34, 0x12 ];
    const size = dataOffset + dataLength + 4;
    const virtual: IByteSource = {
      getSize: async() => size,
      async read(offset, length) {
        const bytes = new Uint8Array(Math.min(length, size - offset));
        for (let i = 0; i < bytes.length; i++) {
          const position = offset + i;
          if (position < dataOffset) {
            bytes[i] = headerBytes[position];
          } else if (position < dataOffset + dataLength) {
            bytes[i] = (position - dataOffset) % 4 === 0 ? 1 : 0;
          } else {
            bytes[i] = crcBytes[position - dataOffset - dataLength];
          }
        }
        return bytes;
      },
      close: async() => {},
      inMemory: false,
    };
    const superRanks = new Float64Array(Math.ceil(words / SUPERBLOCK_WORDS) + 1);
    for (let i = 0; i < superRanks.length - 1; i++) {
      superRanks[i] = i * SUPERBLOCK_WORDS;
    }
    superRanks[superRanks.length - 1] = words;
    const scan = jest.spyOn(PagedBitmap, 'scan');
    const bitmap = await (await readBitmap(reader(virtual, size), 0, options({
      directory: async() => new Map([[ 0, { offset: 0, bits, crc: 0x12345678, superRanks }]]),
    }))).bitmap;
    expect(scan).not.toHaveBeenCalled();
    scan.mockRestore();
    expect(bitmap.ones).toBe(words);
    for (const position of [ (2 ** 32) - 1, 2 ** 32, (2 ** 32) + 31, (2 ** 32) + 33, (2 ** 33) + 99, bits ]) {
      const range = (pins: PinSet): Promise<void> | undefined => bitmap.ensureBits(position, position + 1, pins);
      await expect(loaded(range, () => position < bits && bitmap.access(position)))
        .resolves.toBe(position < bits && position % 32 === 0);
      await expect(loaded(range, () => bitmap.rank1(position)))
        .resolves.toBe(Math.min(words, Math.floor(position / 32) + 1));
      await expect(loaded(pins => bitmap.ensureNextOne(position, pins), () => bitmap.nextOne(position)))
        .resolves.toBe(Math.min(bits, Math.ceil(position / 32) * 32));
    }
    for (const k of [ 2 ** 27, (2 ** 27) + 2, words ]) {
      await expect(loaded(pins => bitmap.ensureSelect(k, pins), () => bitmap.select1(k))).resolves.toBe((k - 1) * 32);
    }
  });
});

function bitmap0Location(size: number, bits: number): { offset: number; dataOffset: number; dataLength: number } {
  const dataLength = Math.ceil(bits / 8);
  return { offset: 0, dataOffset: size - dataLength - 4, dataLength };
}

describe('rank directories', () => {
  it('round-trip', () => {
    const entries = [
      { offset: 10, bits: 100_000, crc: 7, superRanks: Float64Array.from([ 0, 3, 3, 90 ]) },
      { offset: 2 ** 40, bits: 2 ** 34, crc: 0xFFFFFFFF, superRanks: Float64Array.from([ 0 ]) },
    ];
    expect([ ...parseRankDirectory(serializeRankDirectory(entries)).values() ]).toEqual(entries);
  });

  it('reject invalid and corrupt directories', () => {
    expect(() => parseRankDirectory(new Uint8Array(4))).toThrow('Invalid rank directory');
    const bytes = serializeRankDirectory([]);
    bytes[0] = 0;
    expect(() => parseRankDirectory(bytes)).toThrow('Invalid rank directory');
    const corrupt = serializeRankDirectory([]);
    corrupt[10]++;
    expect(() => parseRankDirectory(corrupt)).toThrow('Corrupt rank directory');
  });
});
