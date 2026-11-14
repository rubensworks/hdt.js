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
   * Optional synchronous variant of `read` into the given array, which avoids asynchronous overhead and copying.
   * Returns the number of bytes that were read, which is only smaller than requested at the end of the source.
   */
  readonly readInto?: (offset: number, target: Uint8Array) => number;
  /**
   * Optional view of the given range without copying, such as of a memory-mapped file,
   * which stays valid as long as it is referenced.
   * Ranges may extend up to 16 bytes beyond the end of the source, of which the bytes are zero.
   */
  readonly view?: (offset: number, length: number) => Uint8Array;
  /**
   * Optional advice for a range of a source with views:
   * 'random' if it is mostly read at random, or 'load' to read it into memory now.
   */
  readonly advise?: (offset: number, length: number, advice: 'random' | 'load') => void;
}
