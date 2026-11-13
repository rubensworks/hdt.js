import { ByteSourceBuffer } from './ByteSourceBuffer';
import type { IByteSource } from './IByteSource';
import type { IPage, PageCache } from './PageCache';
import { PinSet } from './PageCache';

/**
 * Number of extra bytes each page contains of its next page,
 * so that values of up to 64 bits never have to be read across pages.
 */
export const PAGE_OVERLAP = 8;

/**
 * A contiguous byte range of a source, loaded lazily in pages.
 * Page boundaries are relative to the region start, so pages are word-aligned to the region.
 */
export class PagedRegion {
  public readonly source: IByteSource;
  public readonly cache: PageCache;
  public readonly start: number;
  public readonly length: number;
  public readonly pageSize: number;
  public readonly pages: (IPage | undefined)[];
  /**
   * If all data is loaded and can not be evicted.
   */
  public resident = false;
  private readonly loading: (Promise<void> | undefined)[];

  /**
   * @param source The byte source.
   * @param cache The page cache.
   * @param start Start offset in the source.
   * @param length Number of bytes.
   * @param pageSize Page size in bytes (a multiple of 8). If not smaller than length, the region is one page.
   */
  public constructor(source: IByteSource, cache: PageCache, start: number, length: number, pageSize: number) {
    this.source = source;
    this.cache = cache;
    this.start = start;
    this.length = length;
    this.pageSize = pageSize >= length ? Math.max(8, Math.ceil(length / 8) * 8) : pageSize;
    const count = Math.max(1, Math.ceil(length / this.pageSize));
    this.pages = [];
    this.loading = [];
    for (let i = 0; i < count; i++) {
      this.pages.push(undefined);
      this.loading.push(undefined);
    }
  }

  /**
   * Create a region that is fully loaded from the given bytes.
   * @param bytes The bytes.
   * @param cache The page cache, which should not evict.
   */
  public static fromBytes(bytes: Uint8Array, cache: PageCache): PagedRegion {
    const region = new PagedRegion(
      new ByteSourceBuffer(bytes),
      cache,
      0,
      bytes.length,
      Number.POSITIVE_INFINITY,
    );
    region.setPage(0, bytes);
    return region;
  }

  /**
   * Make sure that all pages covering the given byte range (relative to the region) are loaded.
   * Returns undefined if no loading was needed.
   * @param from Start byte (inclusive).
   * @param to End byte (exclusive).
   * @param pins Optional pin set to keep the pages loaded until released.
   */
  public ensure(from: number, to: number, pins?: PinSet): Promise<void> | undefined {
    if (this.resident) {
      return undefined;
    }
    const first = Math.floor(from / this.pageSize);
    const last = to > from ? Math.min(this.pages.length - 1, Math.floor((to - 1) / this.pageSize)) : first;
    let missing = false;
    for (let i = first; i <= last; i++) {
      const page = this.pages[i];
      if (page) {
        if (pins) {
          pins.pin(page);
        }
      } else {
        missing = true;
      }
    }
    if (!missing) {
      return undefined;
    }
    if (this.source.readInto) {
      this.loadImmediately(first, last, pins);
      return undefined;
    }
    return this.load(first, last, pins);
  }

  private loadImmediately(first: number, last: number, pins?: PinSet): void {
    for (let i = first; i <= last; i++) {
      if (!this.pages[i]) {
        // Read directly into the page buffer
        const offset = i * this.pageSize;
        const length = Math.min(this.length, offset + this.pageSize + PAGE_OVERLAP) - offset;
        const bytes = PagedRegion.allocatePage(length);
        this.source.readInto!(this.start + offset, bytes.subarray(0, length));
        this.addPage(i, bytes);
      }
    }
    this.finishLoad(first, last, pins);
  }

  private async load(first: number, last: number, pins?: PinSet): Promise<void> {
    const waits: Promise<void>[] = [];
    let runStart = -1;
    for (let i = first; i <= last + 1; i++) {
      const needed = i <= last && !this.pages[i];
      if (needed && this.loading[i]) {
        waits.push(this.loading[i]!);
      }
      const startsRun = needed && !this.loading[i];
      if (startsRun && runStart < 0) {
        runStart = i;
      } else if (!startsRun && runStart >= 0) {
        waits.push(this.loadRun(runStart, i - 1));
        runStart = -1;
      }
    }
    await Promise.all(waits);
    for (let i = first; i <= last; i++) {
      if (!this.pages[i]) {
        // Evicted while waiting, which can only happen with very small caches
        return this.load(first, last, pins);
      }
    }
    this.finishLoad(first, last, pins);
  }

  private finishLoad(first: number, last: number, pins?: PinSet): void {
    // Pages of this range must survive the eviction below, even if the caller does not pin them
    const localPins = pins ?? new PinSet();
    for (let i = first; i <= last; i++) {
      const page = this.pages[i]!;
      this.cache.touch(page);
      localPins.pin(page);
    }
    this.cache.evict();
    if (!pins) {
      localPins.release();
    }
  }

  private setPages(first: number, last: number, data: Uint8Array): void {
    for (let i = first; i <= last; i++) {
      const pageOffset = (i - first) * this.pageSize;
      const pageEnd = Math.min(data.length, pageOffset + this.pageSize + PAGE_OVERLAP);
      this.setPage(i, data.subarray(pageOffset, pageEnd));
    }
  }

  private loadRun(first: number, last: number): Promise<void> {
    const offset = first * this.pageSize;
    const end = Math.min(this.length, (last + 1) * this.pageSize + PAGE_OVERLAP);
    const promise = this.source.read(this.start + offset, end - offset).then((data) => {
      this.setPages(first, last, data);
      for (let i = first; i <= last; i++) {
        this.loading[i] = undefined;
      }
    }, (error: Error) => {
      for (let i = first; i <= last; i++) {
        this.loading[i] = undefined;
      }
      throw error;
    });
    for (let i = first; i <= last; i++) {
      this.loading[i] = promise;
    }
    return promise;
  }

  /**
   * Allocate page bytes, padded with zeros to a multiple of 8 bytes, and with additional overlap.
   */
  private static allocatePage(length: number): Uint8Array {
    return new Uint8Array(new ArrayBuffer((Math.ceil(length / 8) * 8) + PAGE_OVERLAP));
  }

  private setPage(index: number, data: Uint8Array): void {
    const bytes = PagedRegion.allocatePage(data.length);
    bytes.set(data);
    this.addPage(index, bytes);
  }

  private addPage(index: number, bytes: Uint8Array): void {
    const page: IPage = {
      bytes,
      words: new Uint32Array(bytes.buffer),
      size: bytes.buffer.byteLength,
      pins: 0,
      evict: () => {
        this.pages[index] = undefined;
      },
    };
    this.pages[index] = page;
    this.cache.add(page);
    if (this.pages.length === 1 && this.cache.maxBytes === Number.POSITIVE_INFINITY) {
      this.resident = true;
    }
  }

  /**
   * Get the page containing the given byte, which must be loaded.
   */
  public page(index: number): IPage {
    return this.pages[index]!;
  }

  /**
   * Get bytes of a loaded range. Returns a view if the range is within one page, or a copy otherwise.
   * @param from Start byte (inclusive).
   * @param to End byte (exclusive).
   */
  public bytes(from: number, to: number): Uint8Array {
    const pageIndex = Math.floor(from / this.pageSize);
    const pageStart = pageIndex * this.pageSize;
    if (to - pageStart <= this.pageSize + PAGE_OVERLAP) {
      return this.pages[pageIndex]!.bytes.subarray(from - pageStart, to - pageStart);
    }
    const result = new Uint8Array(to - from);
    let position = from;
    while (position < to) {
      const index = Math.floor(position / this.pageSize);
      const offset = position - (index * this.pageSize);
      const chunk = Math.min(to - position, this.pageSize - offset);
      result.set(this.pages[index]!.bytes.subarray(offset, offset + chunk), position - from);
      position += chunk;
    }
    return result;
  }
}
