import { fstatSync, mkdtempSync, openSync, writeFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ByteSourceBlob } from '../../lib/io/ByteSourceBlob';
import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import {
  ByteSourceFile,
  closeDescriptor,
  closeHandle,
  fileCacheSize,
  fileExists,
  readFileToBuffer,
} from '../../lib/io/ByteSourceFile';
import { appendToUrlPath, ByteSourceHttp } from '../../lib/io/ByteSourceHttp';
import { createFetch } from '../util';

const DATA = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));

describe('ByteSourceBuffer', () => {
  it('reads from memory', async() => {
    const source = new ByteSourceBuffer(DATA);
    expect(source.inMemory).toBe(true);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await source.close();
  });
});

describe('ByteSourceBlob', () => {
  it('reads slices of a blob', async() => {
    const source = new ByteSourceBlob(new Blob([ DATA ]));
    expect(source.inMemory).toBe(false);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await source.close();
  });
});

describe('ByteSourceFile', () => {
  const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
  const path = join(directory, 'data.bin');
  writeFileSync(path, DATA);

  it('reads a file', async() => {
    const source = new ByteSourceFile(path);
    expect(source.inMemory).toBe(false);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await source.close();
    await source.close();
    await expect(source.read(0, 1)).resolves.toEqual(new Uint8Array([ 0 ]));
    await source.close();
  });

  it('shares a cache of a quarter of the memory of the process', () => {
    const gibibyte = 1_073_741_824;
    expect(new ByteSourceFile(path).sharedCache).toBe(new ByteSourceFile(path, { sync: true }).sharedCache);
    expect(new ByteSourceFile(path).sharedCache.maxBytes).toBe(fileCacheSize());
    expect(fileCacheSize()).toBeGreaterThanOrEqual(gibibyte / 2);
    expect(fileCacheSize(16 * gibibyte, 0)).toBe(4 * gibibyte);
    expect(fileCacheSize(16 * gibibyte, 8 * gibibyte)).toBe(2 * gibibyte);
    expect(fileCacheSize(16 * gibibyte, 64 * gibibyte)).toBe(4 * gibibyte);
    expect(fileCacheSize(gibibyte, 0)).toBe(gibibyte / 2);
  });

  it('reads synchronously', async() => {
    const source = new ByteSourceFile(path, { sync: true });
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    const target = new Uint8Array(3);
    expect(source.readInto!(10, target)).toBe(3);
    expect(target).toEqual(new Uint8Array([ 10, 11, 12 ]));
    await source.close();
    expect(source.readInto!(99, target)).toBe(1);
    await source.close();
    expect(new ByteSourceFile(path).readInto).toBeUndefined();
  });

  it('closes handles once they are opened', async() => {
    const handle = open(path, 'r');
    closeHandle(handle);
    await new Promise(resolve => setImmediate(resolve));
    await expect((await handle).stat()).rejects.toThrow('closed');
    // Handles that could not be opened are ignored
    const missing = open(join(directory, 'missing'), 'r');
    closeHandle(missing);
    await expect(missing).rejects.toThrow('ENOENT');
  });

  it('closes descriptors', () => {
    const descriptor = openSync(path, 'r');
    closeDescriptor(descriptor);
    expect(() => fstatSync(descriptor)).toThrow('EBADF');
  });

  it('reads in multiple steps if needed', async() => {
    const source = new ByteSourceFile(path);
    const handle = await (<any> source).getHandle();
    const read = handle.read.bind(handle);
    jest.spyOn(handle, 'read').mockImplementation((buffer: any, offset: any, length: any, position: any) =>
      read(buffer, offset, Math.min(length, 2), position));
    await expect(source.read(10, 5)).resolves.toEqual(new Uint8Array([ 10, 11, 12, 13, 14 ]));
    await source.close();
  });

  it('checks if files exist', async() => {
    await expect(fileExists(path)).resolves.toBe(true);
    await expect(fileExists(directory)).resolves.toBe(false);
    await expect(fileExists(join(directory, 'missing'))).resolves.toBe(false);
  });

  it('reads files into memory', async() => {
    await expect(readFileToBuffer(path)).resolves.toEqual(DATA);
  });
});

/**
 * A fetch of which responses wait until they are released, which records the started ranges and the concurrency.
 */
function createGatedFetch(
  files: Record<string, Uint8Array<ArrayBuffer>>,
  options: { ranges?: boolean } = {},
): typeof fetch & { started: string[]; peak: number; release: () => Promise<void>; releaseAll: () => Promise<void> } {
  const inner = createFetch(files, options);
  const gates: (() => void)[] = [];
  let active = 0;
  const fetchFunction = async(input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    gated.started.push((<Record<string, string>> init!.headers).range);
    active++;
    gated.peak = Math.max(gated.peak, active);
    await new Promise<void>(resolve => gates.push(resolve));
    active--;
    return inner(input, init);
  };
  const gated = Object.assign(fetchFunction, {
    started: <string[]> [],
    peak: 0,
    async release(): Promise<void> {
      gates.shift()!();
      // Let the response and the start of the next requests through
      for (let i = 0; i < 5; i++) {
        await new Promise(resolve => setImmediate(resolve));
      }
    },
    async releaseAll(): Promise<void> {
      while (gates.length > 0) {
        await gated.release();
      }
    },
  });
  return gated;
}

describe('appendToUrlPath', () => {
  it('appends to URLs without query string or fragment', () => {
    expect(appendToUrlPath('https://example.org/data.hdt', '.ranks')).toBe('https://example.org/data.hdt.ranks');
    expect(appendToUrlPath('/data.hdt', '.ranks')).toBe('/data.hdt.ranks');
  });

  it('appends to the path before the query string and fragment', () => {
    expect(appendToUrlPath('https://example.org/data.hdt?v=1&t=a.b', '.counts'))
      .toBe('https://example.org/data.hdt.counts?v=1&t=a.b');
    expect(appendToUrlPath('https://example.org/data.hdt#x', '.counts')).toBe('https://example.org/data.hdt.counts#x');
    expect(appendToUrlPath('https://example.org/data.hdt?v=1#x?y', '.counts'))
      .toBe('https://example.org/data.hdt.counts?v=1#x?y');
    expect(appendToUrlPath('data.hdt?v=1', '.index.v1-1')).toBe('data.hdt.index.v1-1?v=1');
  });
});

describe('ByteSourceHttp', () => {
  const url = 'http://example.org/data';

  it('reads ranges', async() => {
    const fetch = createFetch({ [url]: DATA });
    const source = new ByteSourceHttp(url, { fetch, headers: { 'x-a': 'b' }});
    expect(source.inMemory).toBe(false);
    expect(source.readCost).toBe(262_144);
    expect(new ByteSourceHttp(url, { readCost: 0 }).readCost).toBe(0);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=10-12' }]);
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await expect(source.read(100, 10)).resolves.toEqual(new Uint8Array([]));
    await expect(source.read(10, 0)).resolves.toEqual(new Uint8Array([]));
    expect(fetch.requests).toHaveLength(2);
    await source.close();
  });

  it('gets the size via the first range request', async() => {
    const fetch = createFetch({ [url]: DATA });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=0-131071' }]);
  });

  it('serves reads beyond the first response', async() => {
    const large = new Uint8Array(200_000);
    large[150_000] = 7;
    const fetch = createFetch({ [url]: large });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(200_000);
    await expect(source.read(150_000, 1)).resolves.toEqual(new Uint8Array([ 7 ]));
    expect(fetch.requests).toHaveLength(2);
  });

  it('gets the size via HEAD if the content range is not exposed', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=0-131071' }, { url, method: 'HEAD' }]);
  });

  it('throws if the size can not be determined', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false, head: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).rejects.toThrow('Could not determine the size of http://example.org/data');
  });

  it('handles responses without content range', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toHaveLength(3);
  });

  it('keeps the full body if ranges are not supported', async() => {
    const fetch = createFetch({ [url]: DATA }, { ranges: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(20, 2)).resolves.toEqual(new Uint8Array([ 20, 21 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toHaveLength(1);
    await source.close();
    await expect(source.read(20, 2)).resolves.toEqual(new Uint8Array([ 20, 21 ]));
    expect(fetch.requests).toHaveLength(2);
  });

  it('returns no data for unsatisfiable ranges', async() => {
    const source = new ByteSourceHttp(url, { fetch: createFetch({ [url]: DATA }) });
    await expect(source.read(200, 3)).resolves.toEqual(new Uint8Array([]));
  });

  it('throws on errors', async() => {
    const source = new ByteSourceHttp(url, { fetch: createFetch({}) });
    await expect(source.read(0, 3)).rejects.toThrow('Could not read http://example.org/data (HTTP status 404)');
    await expect(source.getSize()).rejects.toThrow('HTTP status 404');
  });

  it('uses the global fetch by default', async() => {
    const fetch = createFetch({ [url]: DATA });
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(fetch);
    const source = new ByteSourceHttp(url);
    await expect(source.read(10, 1)).resolves.toEqual(new Uint8Array([ 10 ]));
    expect(fetch.requests).toHaveLength(1);
    spy.mockRestore();
  });

  describe('with a maximum of concurrent requests', () => {
    const large = new Uint8Array(50_000).map((_, i) => i % 251);

    it('makes reads wait, and joins waiting reads that are close', async() => {
      const fetch = createGatedFetch({ [url]: large });
      // Waiting reads less than 1024 / 2 bytes apart are joined
      const source = new ByteSourceHttp(url, { fetch, readCost: 1_024, maxRequests: 2 });
      const ranges = [
        [ 0, 10 ],
        [ 5_000, 10 ],
        [ 20_000, 10 ],
        [ 20_000, 5 ],
        [ 20_100, 10 ],
        [ 20_700, 10 ],
        [ 40_000, 10 ],
      ];
      const reads = ranges.map(([ offset, length ]) => source.read(offset, length));
      expect(fetch.started).toEqual([ 'bytes=0-9', 'bytes=5000-5009' ]);
      await fetch.release();
      expect(fetch.started.slice(2)).toEqual([ 'bytes=20000-20109' ]);
      await fetch.release();
      expect(fetch.started.slice(3)).toEqual([ 'bytes=20700-20709' ]);
      await fetch.releaseAll();
      expect(fetch.started.slice(4)).toEqual([ 'bytes=40000-40009' ]);
      expect(fetch.peak).toBe(2);
      const results = await Promise.all(reads);
      expect(results).toEqual(ranges.map(([ offset, length ]) => large.subarray(offset, offset + length)));
    });

    it('joins waiting reads on both sides of the oldest one', async() => {
      const fetch = createGatedFetch({ [url]: large });
      const source = new ByteSourceHttp(url, { fetch, readCost: 1_024, maxRequests: 1 });
      const ranges = [[ 100, 10 ], [ 5_000, 10 ], [ 4_500, 10 ], [ 5_500, 10 ], [ 1_000, 10 ], [ 30_000, 10 ]];
      const reads = ranges.map(([ offset, length ]) => source.read(offset, length));
      await fetch.releaseAll();
      expect(fetch.started)
        .toEqual([ 'bytes=100-109', 'bytes=4500-5509', 'bytes=1000-1009', 'bytes=30000-30009' ]);
      expect(fetch.peak).toBe(1);
      const results = await Promise.all(reads);
      expect(results).toEqual(ranges.map(([ offset, length ]) => large.subarray(offset, offset + length)));
    });

    it('does not join reads into requests of more than 16 MiB', async() => {
      const huge = new Uint8Array(27_000_000);
      huge[20_000_000] = 3;
      const fetch = createGatedFetch({ [url]: huge });
      const source = new ByteSourceHttp(url, { fetch, maxRequests: 1 });
      const reads = [
        source.read(0, 1),
        source.read(9_001_000, 9_000_000),
        source.read(1_000, 9_000_000),
        source.read(18_001_000, 8_000_000),
      ];
      await fetch.releaseAll();
      expect(fetch.started).toEqual([
        'bytes=0-0',
        'bytes=9001000-18000999',
        'bytes=1000-9000999',
        'bytes=18001000-26000999',
      ]);
      expect((await reads[3])[1_999_000]).toBe(3);
    });

    it('rejects all joined reads of a request that fails', async() => {
      const fetch = createGatedFetch({});
      const source = new ByteSourceHttp(url, { fetch, maxRequests: 1 });
      const errors = [ source.read(0, 1), source.read(10, 1), source.read(12, 1) ]
        .map(read => read.then(() => '', (error: Error) => error.message));
      await fetch.releaseAll();
      expect(fetch.started).toEqual([ 'bytes=0-0', 'bytes=10-12' ]);
      await expect(Promise.all(errors)).resolves
        .toEqual(Array.from({ length: 3 }, () => 'Could not read http://example.org/data (HTTP status 404)'));
    });

    it('serves waiting reads from the full body if ranges are not supported', async() => {
      const fetch = createGatedFetch({ [url]: DATA }, { ranges: false });
      const source = new ByteSourceHttp(url, { fetch, maxRequests: 1 });
      const reads = [ source.read(10, 3), source.read(20, 2) ];
      await fetch.releaseAll();
      expect(fetch.started).toEqual([ 'bytes=10-12' ]);
      await expect(reads[1]).resolves.toEqual(new Uint8Array([ 20, 21 ]));
    });

    it('starts at most 64 requests by default, and joins no reads without a maximum', async() => {
      const fetch = createGatedFetch({ [url]: large });
      const source = new ByteSourceHttp(url, { fetch });
      const reads = Array.from({ length: 70 }, (_, i) => source.read(i * 100, 10));
      expect(fetch.started).toHaveLength(64);
      await fetch.releaseAll();
      // Reads that wait are joined if they are less than 256 KiB / 64 apart
      expect(fetch.started.slice(64)).toEqual([ 'bytes=6400-6909' ]);
      await Promise.all(reads);

      const unlimited = createGatedFetch({ [url]: large });
      const unlimitedSource = new ByteSourceHttp(url, { fetch: unlimited, maxRequests: Number.POSITIVE_INFINITY });
      const adjacent = [ unlimitedSource.read(0, 10), unlimitedSource.read(10, 10), unlimitedSource.read(20, 10) ];
      expect(unlimited.started).toEqual([ 'bytes=0-9', 'bytes=10-19', 'bytes=20-29' ]);
      await unlimited.releaseAll();
      expect(unlimited.peak).toBe(3);
      await Promise.all(adjacent);
    });
  });
});
