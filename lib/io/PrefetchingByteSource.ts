import type { IByteSource } from './IByteSource';

// Ranges closer than this are fetched in one request
const MAX_PREFETCH_GAP = 32_768;
const MAX_PREFETCH_LENGTH = 8_388_608;

interface IPrefetch {
  start: number;
  end: number;
  bytes: Promise<Uint8Array>;
}

/**
 * A byte source that fetches known ranges in parallel once it is first used,
 * such as the ranges that opening a file reads, which otherwise are read one after another.
 * Reads within a prefetched range are served from it, until the prefetched data is released.
 */
export class PrefetchingByteSource implements IByteSource {
  public readonly inMemory = false;
  public readonly preferredPageSize?: number;
  public readonly readCost?: number;
  private readonly source: IByteSource;
  private readonly ranges: Promise<number[] | undefined>;
  private readonly skipBelow: number;
  private prefetches: Promise<IPrefetch[]> | undefined;

  /**
   * @param source The underlying source.
   * @param ranges Promise of the ranges to prefetch, as flat start and end pairs.
   * @param skipBelow Ranges that end before this offset are not prefetched, such as a prefix the source reads anyway.
   */
  public constructor(source: IByteSource, ranges: Promise<number[] | undefined>, skipBelow = 0) {
    this.source = source;
    // Without valid ranges, nothing is prefetched
    this.ranges = ranges.then(value => value, () => []);
    this.skipBelow = skipBelow;
    this.preferredPageSize = source.preferredPageSize;
    this.readCost = source.readCost;
  }

  private start(): Promise<IPrefetch[]> {
    return this.prefetches ??= this.ranges.then((ranges) => {
      const prefetches: IPrefetch[] = [];
      if (!ranges) {
        return prefetches;
      }
      const pairs: [number, number][] = [];
      for (let i = 0; i + 1 < ranges.length; i += 2) {
        if (ranges[i + 1] > this.skipBelow) {
          pairs.push([ ranges[i], ranges[i + 1] ]);
        }
      }
      pairs.sort((a, b) => a[0] - b[0]);
      let current: [number, number] | undefined;
      const flush = (): void => {
        if (current) {
          const [ start, end ] = current;
          const bytes = this.source.read(start, end - start);
          // Errors surface when the data is read
          bytes.catch(() => {});
          prefetches.push({ start, end, bytes });
        }
      };
      for (const [ start, end ] of pairs) {
        if (current && start <= current[1] + MAX_PREFETCH_GAP && end - current[0] <= MAX_PREFETCH_LENGTH) {
          current[1] = Math.max(current[1], end);
        } else {
          flush();
          current = [ start, end ];
        }
      }
      flush();
      return prefetches;
    });
  }

  public getSize(): Promise<number> {
    this.prefetches ??= this.start();
    return this.source.getSize();
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    if (offset + length <= this.skipBelow) {
      return this.source.read(offset, length);
    }
    const prefetches = await this.start();
    for (const prefetch of prefetches) {
      if (offset >= prefetch.start && offset + length <= prefetch.end) {
        const bytes = await prefetch.bytes;
        return bytes.subarray(offset - prefetch.start, offset - prefetch.start + length);
      }
    }
    return this.source.read(offset, length);
  }

  /**
   * Drop the prefetched data, after which all reads go to the underlying source.
   */
  public release(): void {
    this.prefetches = Promise.resolve([]);
  }

  public close(): Promise<void> {
    this.release();
    return this.source.close();
  }
}

/**
 * A byte source that records the ranges that are read, and behaves like a remote source,
 * so that the reads of opening a file remotely can be recorded locally.
 */
export class RecordingByteSource implements IByteSource {
  public readonly inMemory = false;
  public readonly ranges: number[] = [];
  private readonly source: IByteSource;

  public constructor(source: IByteSource) {
    this.source = source;
  }

  public getSize(): Promise<number> {
    return this.source.getSize();
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    this.ranges.push(offset, offset + length);
    // Copied, since the underlying source may reuse its buffer
    return new Uint8Array(await this.source.read(offset, length));
  }

  public async close(): Promise<void> {
    // The underlying source is not owned
  }
}
