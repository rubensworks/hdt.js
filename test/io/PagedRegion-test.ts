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

  it('copies bytes across pages', async() => {
    const region = new PagedRegion(createSource(), new PageCache(1_000), 0, 100, 16);
    await region.ensure(0, 100);
    expect([ ...region.bytes(14, 40) ]).toEqual([ ...DATA.subarray(14, 40) ]);
    expect([ ...region.bytes(14, 30) ]).toEqual([ ...DATA.subarray(14, 30) ]);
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
    expect(region.page(0).pins).toBe(2);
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
});
