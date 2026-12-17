import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import type { IByteSource } from '../../lib/io/IByteSource';
import { PrefetchingByteSource, RecordingByteSource } from '../../lib/io/PrefetchingByteSource';

const DATA = new Uint8Array(Array.from({ length: 200_000 }, (value, i) => i % 251));

function tracked(data = DATA): IByteSource & { reads: [number, number][]; closed: boolean } {
  const buffer = new ByteSourceBuffer(data);
  const source = {
    inMemory: false,
    preferredPageSize: 1_024,
    readCost: 4_096,
    reads: <[number, number][]> [],
    closed: false,
    getSize: () => buffer.getSize(),
    read: async(offset: number, length: number) => {
      source.reads.push([ offset, length ]);
      return buffer.read(offset, length);
    },
    close: async() => {
      source.closed = true;
    },
  };
  return source;
}

describe('PrefetchingByteSource', () => {
  it('fetches the ranges at once when first used, merging nearby ones', async() => {
    const source = tracked();
    const prefetching = new PrefetchingByteSource(source, Promise.resolve([ 100, 200, 210, 300, 100_000, 100_010 ]));
    expect(prefetching.preferredPageSize).toBe(1_024);
    expect(prefetching.readCost).toBe(4_096);
    expect(prefetching.inMemory).toBe(false);
    expect(source.reads).toEqual([]);
    await expect(prefetching.getSize()).resolves.toBe(DATA.length);
    expect(source.reads).toEqual([[ 100, 200 ], [ 100_000, 10 ]]);
    await expect(prefetching.read(210, 50)).resolves.toEqual(DATA.subarray(210, 260));
    await expect(prefetching.read(100_002, 8)).resolves.toEqual(DATA.subarray(100_002, 100_010));
    expect(source.reads).toHaveLength(2);
    // Reads that are not completely within a prefetched range go to the source
    await expect(prefetching.read(250, 100)).resolves.toEqual(DATA.subarray(250, 350));
    expect(source.reads).toEqual([[ 100, 200 ], [ 100_000, 10 ], [ 250, 100 ]]);
  });

  it('does not merge ranges that are far apart or too long together', async() => {
    const source = tracked(new Uint8Array(20_000_000));
    const ranges = [ 0, 10, 40_000, 40_010, 50_000, 8_430_000 ];
    const prefetching = new PrefetchingByteSource(source, Promise.resolve(ranges));
    await prefetching.read(0, 10);
    expect(source.reads).toEqual([[ 0, 10 ], [ 40_000, 10 ], [ 50_000, 8_380_000 ]]);
  });

  it('reads the start of the source directly, without waiting for the ranges', async() => {
    const source = tracked();
    const prefetching = new PrefetchingByteSource(source, new Promise(() => {}), 1_000);
    await expect(prefetching.read(10, 990)).resolves.toEqual(DATA.subarray(10, 1_000));
    expect(source.reads).toEqual([[ 10, 990 ]]);
  });

  it('skips ranges that end before the given offset', async() => {
    const source = tracked();
    const prefetching = new PrefetchingByteSource(source, Promise.resolve([ 0, 500, 2_000, 3_000 ]), 1_000);
    await prefetching.read(2_000, 100);
    expect(source.reads).toEqual([[ 2_000, 1_000 ]]);
  });

  it('prefetches nothing without ranges, or if they can not be determined', async() => {
    for (const ranges of [ Promise.resolve(undefined), Promise.reject(new Error('missing')) ]) {
      const source = tracked();
      const prefetching = new PrefetchingByteSource(source, ranges);
      await expect(prefetching.read(5, 5)).resolves.toEqual(DATA.subarray(5, 10));
      expect(source.reads).toEqual([[ 5, 5 ]]);
    }
  });

  it('passes on errors of prefetched data when it is read', async() => {
    const source = tracked();
    source.read = async() => {
      throw new Error('unavailable');
    };
    const prefetching = new PrefetchingByteSource(source, Promise.resolve([ 0, 10 ]));
    await expect(prefetching.getSize()).resolves.toBe(DATA.length);
    await expect(prefetching.read(0, 10)).rejects.toThrow('unavailable');
  });

  it('reads from the source once released or closed', async() => {
    const source = tracked();
    const prefetching = new PrefetchingByteSource(source, Promise.resolve([ 0, 10 ]));
    await prefetching.read(0, 10);
    prefetching.release();
    await prefetching.read(0, 10);
    expect(source.reads).toEqual([[ 0, 10 ], [ 0, 10 ]]);
    await prefetching.close();
    expect(source.closed).toBe(true);
  });
});

describe('RecordingByteSource', () => {
  it('records reads, and returns copies', async() => {
    const source = tracked();
    const recording = new RecordingByteSource(source);
    expect(recording.inMemory).toBe(false);
    await expect(recording.getSize()).resolves.toBe(DATA.length);
    const bytes = await recording.read(10, 5);
    expect(bytes).toEqual(DATA.subarray(10, 15));
    expect(bytes.buffer).not.toBe(DATA.buffer);
    await recording.read(20, 1);
    expect(recording.ranges).toEqual([ 10, 15, 20, 21 ]);
    await recording.close();
    expect(source.closed).toBe(false);
  });
});
