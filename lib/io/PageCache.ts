/**
 * A loaded page of a region.
 * Its buffer is padded with zeros to a multiple of 8 bytes, so it can be read as 32-bit words.
 */
export interface IPage {
  readonly bytes: Uint8Array;
  readonly words: Uint32Array;
  /**
   * Number of bytes of the buffer, which count towards the size of the cache.
   */
  readonly size: number;
  pins: number;
  evict: () => void;
  /**
   * Data that a user of the page derived from it, which is dropped along with the page.
   */
  derived?: unknown;
}

/**
 * Pages that must stay loaded until released.
 */
export class PinSet {
  private readonly pages: IPage[] = [];

  public pin(page: IPage): void {
    page.pins++;
    this.pages.push(page);
  }

  public release(): void {
    // Most searches of resident data pin nothing
    if (this.pages.length === 0) {
      return;
    }
    for (const page of this.pages) {
      page.pins--;
    }
    this.pages.length = 0;
  }
}

/**
 * A least-recently-used cache of pages, bounded by a number of bytes.
 * Pinned pages are never evicted.
 */
export class PageCache {
  public readonly maxBytes: number;
  /**
   * Regions of more than this many bytes use pages of at most `largeRegions.pageSize` bytes, if given.
   */
  public readonly largeRegions: { length: number; pageSize: number } | undefined;
  private bytes = 0;
  private readonly pages = new Set<IPage>();

  /**
   * @param maxBytes Maximum number of bytes of pages, which pinned pages can exceed, since they are not evicted.
   * @param largeRegions Regions that are mostly read at random, for which large pages read more than needed.
   * @param largeRegions.length Regions of more than this many bytes are large.
   * @param largeRegions.pageSize Maximum page size of large regions.
   */
  public constructor(maxBytes: number, largeRegions?: { length: number; pageSize: number }) {
    this.maxBytes = maxBytes;
    this.largeRegions = largeRegions;
  }

  /**
   * The page size for a region of the given length that requests the given page size.
   */
  public pageSizeFor(length: number, pageSize: number): number {
    return this.largeRegions && length > this.largeRegions.length ?
      Math.min(pageSize, this.largeRegions.pageSize) :
      pageSize;
  }

  public get size(): number {
    return this.bytes;
  }

  public add(page: IPage): void {
    this.pages.add(page);
    this.bytes += page.size;
  }

  public touch(page: IPage): void {
    if (this.pages.delete(page)) {
      this.pages.add(page);
    }
  }

  /**
   * Evict least-recently-used unpinned pages until the cache fits its budget.
   */
  public evict(): void {
    if (this.bytes <= this.maxBytes) {
      return;
    }
    for (const page of this.pages) {
      if (page.pins === 0) {
        this.pages.delete(page);
        this.bytes -= page.size;
        page.evict();
        if (this.bytes <= this.maxBytes) {
          break;
        }
      }
    }
  }
}
