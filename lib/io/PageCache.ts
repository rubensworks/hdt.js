/**
 * A loaded page of a region.
 * Its buffer is padded with zeros to a multiple of 8 bytes, so it can be read as 32-bit words.
 */
export interface IPage {
  readonly bytes: Uint8Array;
  readonly words: Uint32Array;
  /**
   * Number of pages loaded into the buffer, relevant for eviction accounting.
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
  private bytes = 0;
  private readonly pages = new Set<IPage>();

  public constructor(maxBytes: number) {
    this.maxBytes = maxBytes;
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
