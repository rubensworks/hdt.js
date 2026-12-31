import type { IByteSource } from '../../lib/io/IByteSource';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';

const DATA = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));

/**
 * A source of which reads must be resolved manually.
 */
interface IPendingRead {
  offset: number;
  length: number;
  resolve: () => void;
  reject: (error: Error) => void;
}

function createDeferredSource(): IByteSource & { pending: IPendingRead[] } {
  const pending: any[] = [];
  return {
    inMemory: false,
    pending,
    getSize: async() => DATA.length,
    read: (offset, length) => new Promise((resolve, reject) => pending.push({
      offset,
      length,
      resolve: () => resolve(DATA.subarray(offset, offset + length)),
      reject,
    })),
    close: async() => {},
  };
}

function createSource(): IByteSource & { read: jest.Mock } {
  return {
    inMemory: false,
    getSize: async() => DATA.length,
    read: jest.fn(async(offset: number, length: number) => DATA.subarray(offset, offset + length)),
    close: async() => {},
  };
}

describe('PagedRegion', () => {
  it('creates a resident region from bytes', () => {
    const region = PagedRegion.fromBytes(DATA, new PageCache(Number.POSITIVE_INFINITY));
    expect(region.resident).toBe(true);
    expect(region.ensure(0, 100)).toBeUndefined();
    expect(region.ensureRanges([ 0, 10, 20, 30 ])).toBeUndefined();
    expect(region.bytes(10, 13)).toEqual(new Uint8Array([ 10, 11, 12 ]));
    expect(region.page(0).words[0]).toBe(0x03020100);
  });

  it('loads pages lazily, with overlap', async() => {
    const source = createSource();
    const region = new PagedRegion(source, new PageCache(1_000), 10, 80, 16);
    expect(region.pageSize).toBe(16);
    expect(region.pages).toHaveLength(5);
    await region.ensure(17, 33);
    expect(source.read).toHaveBeenCalledWith(26, 40);
    expect(region.pages.map(Boolean)).toEqual([ false, true, true, false, false ]);
    expect([ ...region.page(1).bytes.subarray(0, 24) ]).toEqual([ ...DATA.subarray(26, 50) ]);
    expect(region.ensure(16, 48)).toBeUndefined();
    await region.ensure(0, 80);
    expect(source.read).toHaveBeenLastCalledWith(58, 32);
    expect(region.resident).toBe(false);
  });

  it('ensures an empty range as its first page', async() => {
    const source = createSource();
    const region = new PagedRegion(source, new PageCache(1_000), 0, 80, 16);
    await region.ensure(20, 20);
    expect(region.pages.map(Boolean)).toEqual([ false, true, false, false, false ]);
  });

  it('tells if ranges are loaded', async() => {
    const region = new PagedRegion(createSource(), new PageCache(1_000), 0, 80, 16);
    await region.ensure(16, 48);
    expect(region.isLoaded(16, 48)).toBe(true);
    expect(region.isLoaded(20, 21)).toBe(true);
    expect(region.isLoaded(10, 20)).toBe(false);
    expect(region.isLoaded(40, 49)).toBe(false);
  });

  it('copies bytes across pages', async() => {
    const region = new PagedRegion(createSource(), new PageCache(1_000), 0, 100, 16);
    await region.ensure(0, 100);
    expect([ ...region.bytes(14, 40) ]).toEqual([ ...DATA.subarray(14, 40) ]);
    expect([ ...region.bytes(14, 30) ]).toEqual([ ...DATA.subarray(14, 30) ]);
  });

  it('gives the page of a range within one page', async() => {
    const region = new PagedRegion(createSource(), new PageCache(1_000), 0, 100, 16);
    await region.ensure(0, 100);
    expect([ ...region.pageBytes(18, 30)!.subarray(2, 14) ]).toEqual([ ...DATA.subarray(18, 30) ]);
    // Pages overlap the next one by 8 bytes
    expect([ ...region.pageBytes(18, 40)!.subarray(2, 24) ]).toEqual([ ...DATA.subarray(18, 40) ]);
    expect(region.pageBytes(18, 41)).toBeUndefined();
  });

  it('pins and evicts pages', async() => {
    const cache = new PageCache(64);
    const region = new PagedRegion(createSource(), cache, 0, 100, 16);
    const pins = new PinSet();
    await region.ensure(0, 16, pins);
    await region.ensure(16, 32);
    await region.ensure(32, 48);
    expect(region.pages.map(Boolean)).toEqual([ true, false, true, false, false, false, false ]);
    // Pages loaded in one call are kept during that call
    await region.ensure(48, 100);
    expect(region.pages.map(Boolean)).toEqual([ true, false, false, true, true, true, true ]);
    expect(region.ensure(0, 16, pins)).toBeUndefined();
    // A set pins each page once
    expect(region.page(0).pins).toBe(1);
    pins.release();
    expect(region.page(0).pins).toBe(0);
  });

  it('shares in-flight loads', async() => {
    const source = createDeferredSource();
    const region = new PagedRegion(source, new PageCache(1_000), 0, 64, 16);
    const first = region.ensure(0, 32)!;
    const second = region.ensure(16, 48)!;
    expect(source.pending.map(read => [ read.offset, read.length ])).toEqual([[ 0, 40 ], [ 32, 24 ]]);
    source.pending[1].resolve();
    source.pending[0].resolve();
    await Promise.all([ first, second ]);
    expect(region.pages.map(Boolean)).toEqual([ true, true, true, false ]);
  });

  it('reloads pages that were evicted while waiting', async() => {
    const source = createDeferredSource();
    const region = new PagedRegion(source, new PageCache(0), 0, 64, 16);
    const first = region.ensure(0, 32)!;
    const second = region.ensure(16, 48)!;
    // Page 2 loads first, and is evicted when pages 0 and 1 are loaded
    source.pending[1].resolve();
    await new Promise(resolve => setImmediate(resolve));
    source.pending[0].resolve();
    await first;
    await new Promise(resolve => setImmediate(resolve));
    expect(source.pending).toHaveLength(3);
    expect([ source.pending[2].offset, source.pending[2].length ]).toEqual([ 32, 24 ]);
    source.pending[2].resolve();
    await second;
  });

  it('reloads pages in ascending order, whatever order they were needed in', async() => {
    const source = createDeferredSource();
    const region = new PagedRegion(source, new PageCache(0), 0, 64, 16);
    // Pages that were evicted while waiting are reloaded in the order of the ranges that needed them
    const loading = (<any> region).loadPages([ 3, 0, 3 ], [ 3, 0, 3 ]);
    expect(source.pending.map(read => [ read.offset, read.length ])).toEqual([[ 0, 64 ]]);
    source.pending[0].resolve();
    await loading;
    expect(region.page(0)).toBeDefined();
  });

  it('propagates read errors and allows retries', async() => {
    const source = createDeferredSource();
    const region = new PagedRegion(source, new PageCache(1_000), 0, 64, 16);
    const loading = region.ensure(0, 16)!;
    source.pending[0].reject(new Error('failure'));
    await expect(loading).rejects.toThrow('failure');
    const retry = region.ensure(0, 16)!;
    source.pending[1].resolve();
    await retry;
    expect(region.page(0)).toBeDefined();
  });

  describe('ensureRanges', () => {
    it('reads nearby pages together', async() => {
      const source = createSource();
      const region = new PagedRegion(source, new PageCache(1_000), 0, 100, 8);
      const pins = new PinSet();
      await region.ensureRanges([ 0, 1, 24, 25, 26, 27 ], pins);
      expect(source.read.mock.calls).toEqual([[ 0, 40 ]]);
      expect(region.bytes(24, 26)).toEqual(new Uint8Array([ 24, 25 ]));
      expect(region.ensureRanges([ 8, 16 ])).toBeUndefined();
      pins.release();
    });

    it('does not read loaded pages again', async() => {
      const source = createSource();
      const region = new PagedRegion(source, new PageCache(1_000), 0, 100, 8);
      await region.ensure(8, 9);
      await region.ensureRanges([ 0, 1, 24, 25 ]);
      expect(source.read.mock.calls).toEqual([[ 8, 16 ], [ 0, 16 ], [ 24, 16 ]]);
    });

    it('waits for pages that are being loaded', async() => {
      const source = createDeferredSource();
      const region = new PagedRegion(source, new PageCache(1_000), 0, 100, 8);
      const first = region.ensure(8, 9)!;
      const second = region.ensureRanges([ 0, 1, 8, 9, 24, 25 ])!;
      expect(source.pending.map(read => [ read.offset, read.length ])).toEqual([[ 8, 16 ], [ 0, 16 ], [ 24, 16 ]]);
      for (const read of source.pending) {
        read.resolve();
      }
      await first;
      await second;
      expect(region.bytes(0, 10)).toEqual(DATA.subarray(0, 10));
      expect(region.bytes(24, 26)).toEqual(DATA.subarray(24, 26));
    });

    it('does not read far pages together', async() => {
      const data = new Uint8Array(65_536);
      const source = { ...createSource(), read: jest.fn(async(offset: number, length: number) =>
        data.subarray(offset, offset + length)) };
      const region = new PagedRegion(source, new PageCache(100_000), 0, data.length, 8);
      await region.ensureRanges([ 0, 1, 40_000, 40_001 ]);
      expect(source.read.mock.calls).toEqual([[ 0, 16 ], [ 40_000, 16 ]]);
    });

    it('reads pages synchronously if possible', () => {
      const source = { ...createSource(), readInto: jest.fn((offset: number, target: Uint8Array) => {
        target.set(DATA.subarray(offset, offset + target.length));
        return target.length;
      }) };
      const region = new PagedRegion(source, new PageCache(1_000), 0, 100, 8);
      expect(region.ensureRanges([ 0, 1, 2, 3, 24, 25 ])).toBeUndefined();
      expect(source.readInto).toHaveBeenCalledTimes(2);
      expect(region.bytes(24, 26)).toEqual(new Uint8Array([ 24, 25 ]));
    });

    it('touches and pins pages that consecutive ranges share once', () => {
      const source = { ...createSource(), readInto: (offset: number, target: Uint8Array) => {
        target.set(DATA.subarray(offset, offset + target.length));
        return target.length;
      } };
      const cache = new PageCache(1_000);
      const touch = jest.spyOn(cache, 'touch');
      const region = new PagedRegion(source, cache, 0, 100, 8);
      const pins = new PinSet();
      expect(region.ensureRanges([ 0, 1, 2, 3, 4, 5, 24, 25 ], pins)).toBeUndefined();
      expect(touch).toHaveBeenCalledTimes(2);
      expect(region.page(0).pins).toBe(1);
      pins.release();
    });
  });

  describe('of a source with a read cost', () => {
    it('reads the rest at once once its reads cost as much, joining runs over loaded pages', async() => {
      const source = { ...createSource(), readCost: 32 };
      const region = new PagedRegion(source, new PageCache(1_000), 10, 80, 16);
      await region.ensure(32, 33);
      const page = region.page(2);
      expect(source.read.mock.calls).toEqual([[ 42, 24 ]]);
      // Two reads of a page cost as much as a read of the four missing pages
      await region.ensure(0, 1);
      expect(source.read.mock.calls).toEqual([[ 42, 24 ], [ 10, 80 ]]);
      expect(region.pages.every(Boolean)).toBe(true);
      expect(region.page(2)).toBe(page);
      expect(region.bytes(0, 80)).toEqual(DATA.subarray(10, 90));
    });

    it('charges the fixed cost of reads that start in the same turn once', async() => {
      const source = { ...createDeferredSource(), readCost: 48 };
      const region = new PagedRegion(source, new PageCache(1_000), 10, 80, 16);
      const first = region.ensure(32, 33)!;
      const second = region.ensure(0, 1)!;
      expect(source.pending.map(read => [ read.offset, read.length ])).toEqual([[ 42, 24 ], [ 10, 24 ]]);
      for (const read of source.pending) {
        read.resolve();
      }
      await first;
      await second;
      expect(region.pages.filter(Boolean)).toHaveLength(2);
    });

    it('does not join runs over pages that are being loaded', async() => {
      const source = { ...createDeferredSource(), readCost: 48 };
      const region = new PagedRegion(source, new PageCache(1_000), 10, 80, 16);
      const first = region.ensure(32, 33)!;
      // A later turn pays the fixed cost again
      await Promise.resolve();
      const second = region.ensure(0, 1)!;
      expect(source.pending.map(read => [ read.offset, read.length ])).toEqual([[ 42, 24 ], [ 10, 40 ], [ 58, 32 ]]);
      for (const read of source.pending) {
        read.resolve();
      }
      await first;
      await second;
      expect(region.pages.every(Boolean)).toBe(true);
    });

    it('does not read the rest of regions that are created not to', async() => {
      const source = { ...createSource(), readCost: 1 };
      const region = new PagedRegion(source, new PageCache(1_000), 10, 80, 16, false);
      for (const offset of [ 0, 16, 32, 48, 64 ]) {
        await region.ensure(offset, offset + 1);
      }
      expect(source.read).toHaveBeenCalledTimes(5);
    });

    it('does not read regions completely of more than 64 MiB', async() => {
      const source = { ...createSource(), readCost: 1 };
      const mib = 1_048_576;
      const region = new PagedRegion(source, new PageCache(1_024 * mib), 0, 80 * mib, 16 * mib);
      for (const offset of [ 0, 16, 32, 48, 64 ]) {
        await region.ensure(offset * mib, (offset * mib) + 1);
      }
      expect(source.read).toHaveBeenCalledTimes(5);
    });

    it('does not read regions completely that take more than half of the cache', async() => {
      const source = { ...createSource(), readCost: 1 };
      const region = new PagedRegion(source, new PageCache(100), 10, 80, 16);
      for (const offset of [ 0, 16, 32, 48, 64 ]) {
        await region.ensure(offset, offset + 1);
      }
      expect(source.read).toHaveBeenCalledTimes(5);
    });
  });
});
