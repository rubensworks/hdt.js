import type { PageCache } from './PageCache';

/**
 * Random-access source of bytes, such as a buffer, file, blob, or HTTP resource.
 */
export interface IByteSource {
  /**
   * The total number of bytes.
   */
  getSize: () => Promise<number>;
  /**
   * Read the given range. May return fewer bytes only when the end of the source is reached.
   * The returned array may be a view that is only valid until the next call.
   * @param offset Start position.
   * @param length Number of bytes.
   */
  read: (offset: number, length: number) => Promise<Uint8Array>;
  /**
   * Release any underlying resources.
   */
  close: () => Promise<void>;
  /**
   * If all bytes are already in memory.
   * In that case, paging is disabled.
   */
  readonly inMemory: boolean;
  /**
   * The page size that works best for this source, if any.
   */
  readonly preferredPageSize?: number;
  /**
   * A cache that documents of this source share with other sources, which is used if no cache size is given.
   */
  readonly sharedCache?: PageCache;
  /**
   * The fixed cost of a read, as the number of bytes that could be read in the same time,
   * for sources of which reads have a latency, such as HTTP.
   * Parts that are read in many pages are then read completely once their reads cost as much as that.
   */
  readonly readCost?: number;
  /**
   * Optional synchronous variant of `read` into the given array, which avoids asynchronous overhead and copying.
   * Returns the number of bytes that were read, which is only smaller than requested at the end of the source.
   */
  readonly readInto?: (offset: number, target: Uint8Array) => number;
  /**
   * Optionally drop data that was prefetched for opening, once opening is done.
   */
  readonly release?: () => void;
}
