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
  /**
   * The pin set that pinned the page last, if it still pins it, so that sets pin each page once.
   */
  pinnedBy?: PinSet;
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
    // Pages that are pinned again by the same set, such as for many values per page, are only pinned once
    if (page.pinnedBy === this) {
      return;
    }
    page.pins++;
    page.pinnedBy = this;
    this.pages.push(page);
  }

  public release(): void {
    // Most searches of resident data pin nothing
    if (this.pages.length === 0) {
      return;
    }
    for (const page of this.pages) {
      page.pins--;
      if (page.pinnedBy === this) {
        page.pinnedBy = undefined;
      }
    }
    this.pages.length = 0;
  }
}

/**
 * The pages of caches that share them, with the cache that added each page, in order of use.
 */
export interface ISharedPages {
  bytes: number;
  readonly pages: Map<IPage, PageCache>;
}

/**
 * A least-recently-used cache of pages, bounded by a number of bytes.
 * Pinned pages are never evicted.
 * Caches can share their pages and budget, such as the caches of documents of local files.
 */
export class PageCache {
  public readonly maxBytes: number;
  /**
   * Regions of more than this many bytes use pages of at most `largeRegions.pageSize` bytes, if given.
   */
  public readonly largeRegions: { length: number; pageSize: number } | undefined;
  private readonly shared: ISharedPages;

  /**
   * @param maxBytes Maximum number of bytes of pages, which pinned pages can exceed, since they are not evicted.
   * @param largeRegions Regions that are mostly read at random, for which large pages read more than needed.
   * @param largeRegions.length Regions of more than this many bytes are large.
   * @param largeRegions.pageSize Maximum page size of large regions.
   * @param shared The pages that this cache shares with others.
   */
  public constructor(maxBytes: number, largeRegions?: { length: number; pageSize: number }, shared?: ISharedPages) {
    this.maxBytes = maxBytes;
    this.largeRegions = largeRegions;
    this.shared = shared ?? { bytes: 0, pages: new Map() };
  }

  /**
   * A cache that shares the pages and budget of this cache, of which the pages can be cleared separately.
   * @param largeRegions Regions that are mostly read at random, for which large pages read more than needed.
   * @param largeRegions.length Regions of more than this many bytes are large.
   * @param largeRegions.pageSize Maximum page size of large regions.
   */
  public share(largeRegions?: { length: number; pageSize: number }): PageCache {
    return new PageCache(this.maxBytes, largeRegions, this.shared);
  }

  /**
   * The page size for a region of the given length that requests the given page size.
   */
  public pageSizeFor(length: number, pageSize: number): number {
    return this.largeRegions && length > this.largeRegions.length ?
      Math.min(pageSize, this.largeRegions.pageSize) :
      pageSize;
  }

  /**
   * The number of bytes of pages, including those of caches that share them.
   */
  public get size(): number {
    return this.shared.bytes;
  }

  public add(page: IPage): void {
    this.shared.pages.set(page, this);
    this.shared.bytes += page.size;
  }

  public touch(page: IPage): void {
    // Pages are only touched through the cache that added them
    if (this.shared.pages.delete(page)) {
      this.shared.pages.set(page, this);
    }
  }

  /**
   * Evict least-recently-used unpinned pages, of any cache that shares them, until the pages fit the budget.
   */
  public evict(): void {
    if (this.shared.bytes <= this.maxBytes) {
      return;
    }
    for (const page of this.shared.pages.keys()) {
      if (page.pins === 0) {
        this.remove(page);
        if (this.shared.bytes <= this.maxBytes) {
          break;
        }
      }
    }
  }

  /**
   * Evict the unpinned pages that were added to this cache, and not those of caches that share them.
   */
  public clear(): void {
    for (const [ page, cache ] of this.shared.pages) {
      if (cache === this && page.pins === 0) {
        this.remove(page);
      }
    }
  }

  private remove(page: IPage): void {
    this.shared.pages.delete(page);
    this.shared.bytes -= page.size;
    page.evict();
  }
}

/**
 * Clear a cache, such as that of a document that is garbage collected.
 * @param cache The cache.
 */
export function clearCache(cache: PageCache): void {
  cache.clear();
}
