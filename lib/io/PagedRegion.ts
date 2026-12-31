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
 * Maximum number of bytes of unneeded pages in between needed pages that are read along with them,
 * since one read is cheaper than two for sources such as HTTP.
 */
export const MAX_READ_GAP = 16_384;

/**
 * Maximum length of regions that are read completely once their reads cost as much,
 * since larger ones, such as the arrays and literals of large files, are mostly read at random.
 */
export const MAX_COMPLETE_READ = 67_108_864;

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
  // Loads of pages in progress, which are only asynchronous
  private readonly loading = new Map<number, Promise<void>>();
  // Number of loaded pages
  private present = 0;
  // Cost of the reads so far, in bytes, for sources with a read cost
  private spent = 0;
  // If the fixed cost of a read is spent in this turn
  private charged = false;
  private readonly readsRest: boolean;

  /**
   * @param source The byte source.
   * @param cache The page cache.
   * @param start Start offset in the source.
   * @param length Number of bytes.
   * @param pageSize Page size in bytes (a multiple of 8). If not smaller than length, the region is one page.
   * @param readsRest If the rest is read at once once reading in pages costs as much, which pays off
   * only if most of the region is read eventually, unlike a file of which opening reads the headers.
   */
  public constructor(
    source: IByteSource,
    cache: PageCache,
    start: number,
    length: number,
    pageSize: number,
    readsRest = true,
  ) {
    this.source = source;
    this.readsRest = readsRest;
    this.cache = cache;
    this.start = start;
    this.length = length;
    const size = cache.pageSizeFor(length, pageSize);
    this.pageSize = size >= length ? Math.max(8, Math.ceil(length / 8) * 8) : size;
    const count = Math.max(1, Math.ceil(length / this.pageSize));
    // Much faster than pushing for large files, of which regions can have hundreds of thousands of pages
    // eslint-disable-next-line unicorn/no-new-array, unicorn/no-useless-undefined
    this.pages = new Array<IPage | undefined>(count).fill(undefined);
  }

  /**
   * If all pages are loaded.
   */
  public get complete(): boolean {
    return this.present === this.pages.length;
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
   * Create a region of zeroed bytes in memory, which can be written via its page.
   * @param length The number of bytes.
   * @param cache The page cache, which should not evict.
   */
  public static zeroed(length: number, cache: PageCache): PagedRegion {
    const bytes = PagedRegion.allocatePage(length);
    const region = new PagedRegion(
      new ByteSourceBuffer(bytes.subarray(0, length)),
      cache,
      0,
      length,
      Number.POSITIVE_INFINITY,
    );
    region.addPage(0, bytes);
    return region;
  }

  /**
   * If all pages covering the given byte range (relative to the region) are loaded.
   * @param from Start byte (inclusive).
   * @param to End byte (exclusive), after the start byte.
   */
  public isLoaded(from: number, to: number): boolean {
    const last = Math.floor((to - 1) / this.pageSize);
    for (let i = Math.floor(from / this.pageSize); i <= last; i++) {
      if (!this.pages[i]) {
        return false;
      }
    }
    return true;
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
    let missing: number[] | undefined;
    for (let i = first; i <= last; i++) {
      const page = this.pages[i];
      if (page) {
        if (pins) {
          pins.pin(page);
        }
      } else {
        (missing ??= []).push(i);
      }
    }
    if (!missing) {
      return undefined;
    }
    const needed: number[] = [];
    for (let i = first; i <= last; i++) {
      needed.push(i);
    }
    return this.loadMissing(missing, needed, pins);
  }

  /**
   * Make sure that all pages covering the given byte ranges are loaded,
   * where nearby pages are read together.
   * Returns undefined if no loading was needed.
   * @param ranges Start (inclusive) and end (exclusive) bytes, as consecutive pairs.
   * @param pins Optional pin set to keep the pages loaded until released.
   */
  public ensureRanges(ranges: number[], pins?: PinSet): Promise<void> | undefined {
    if (this.resident) {
      return undefined;
    }
    const missing: number[] = [];
    const needed: number[] = [];
    let previous = -1;
    for (let r = 0; r < ranges.length; r += 2) {
      const first = Math.floor(ranges[r] / this.pageSize);
      const last = Math.min(this.pages.length - 1, Math.floor((ranges[r + 1] - 1) / this.pageSize));
      for (let i = first; i <= last; i++) {
        // Consecutive ranges mostly share pages, which are only needed once
        if (i === previous) {
          continue;
        }
        previous = i;
        needed.push(i);
        const page = this.pages[i];
        if (page) {
          if (pins) {
            pins.pin(page);
          }
        } else {
          missing.push(i);
        }
      }
    }
    if (missing.length === 0) {
      return undefined;
    }
    // Ranges can share pages
    return this.loadMissing([ ...new Set(missing) ].sort((a, b) => a - b), needed, pins);
  }

  /**
   * Load the given missing pages.
   * @param missing Missing pages in ascending order.
   * @param needed All pages that must be loaded afterwards.
   * @param pins Optional pin set.
   */
  private loadMissing(missing: number[], needed: number[], pins?: PinSet): Promise<void> | undefined {
    if (this.source.readInto) {
      for (const i of missing) {
        // Read directly into the page buffer
        const offset = i * this.pageSize;
        const length = Math.min(this.length, offset + this.pageSize + PAGE_OVERLAP) - offset;
        const bytes = PagedRegion.allocatePage(length);
        this.source.readInto(this.start + offset, bytes.subarray(0, length));
        this.addPage(i, bytes);
      }
      this.finishLoadPages(needed, pins);
      return undefined;
    }
    return this.loadPages(missing, needed, pins);
  }

  private async loadPages(pages: number[], needed: number[], pins?: PinSet): Promise<void> {
    // Runs of pages are formed in ascending order, while pages that are reloaded come in the order they were needed
    const missing = [ ...new Set(pages) ].sort((left, right) => left - right);
    const waits: Promise<void>[] = [];
    const maxGapPages = Math.floor(MAX_READ_GAP / this.pageSize);
    const runs: [number, number][] = [];
    for (const i of missing) {
      const loading = this.loading.get(i);
      const run = runs.at(-1);
      if (loading) {
        waits.push(loading);
      } else if (run && i - run[1] - 1 <= maxGapPages && this.canReadGap(run[1] + 1, i)) {
        run[1] = i;
      } else {
        runs.push([ i, i ]);
      }
    }
    for (const [ first, last ] of this.shouldReadAll(runs) ? this.remainingRuns() : runs) {
      waits.push(this.loadRun(first, last));
    }
    await Promise.all(waits);
    const evicted = needed.filter(i => !this.pages[i]);
    if (evicted.length > 0) {
      // Evicted while waiting, which can only happen with very small caches
      return this.loadPages(evicted, needed, pins);
    }
    this.finishLoadPages(needed, pins);
  }

  /**
   * If the remaining pages should be read at once instead of the given runs,
   * which is the case once the reads of the region have cost as much as reading the rest of it,
   * so that reading it in pages costs at most about twice as much as reading it completely upfront.
   */
  private shouldReadAll(runs: [number, number][]): boolean {
    const cost = this.source.readCost;
    if (!cost || !this.readsRest || this.length > Math.min(this.cache.maxBytes / 2, MAX_COMPLETE_READ)) {
      return false;
    }
    if (runs.length === 0) {
      return false;
    }
    // Reads that start in the same turn are parallel, and pay the fixed cost once
    if (!this.charged) {
      this.charged = true;
      this.spent += cost;
      queueMicrotask(() => {
        this.charged = false;
      });
    }
    for (const [ first, last ] of runs) {
      this.spent += (last - first + 1) * this.pageSize;
    }
    if (this.spent < cost + ((this.pages.length - this.present) * this.pageSize)) {
      return false;
    }
    // Pages that are evicted later are paid for again
    this.spent = 0;
    return true;
  }

  /**
   * Runs of all pages that are not loaded or loading, where runs are joined over loaded pages
   * if reading those again costs less than another read.
   */
  private remainingRuns(): [number, number][] {
    const maxGapPages = Math.floor(this.source.readCost! / this.pageSize);
    const runs: [number, number][] = [];
    for (let i = 0; i < this.pages.length; i++) {
      if (!this.pages[i] && !this.loading.has(i)) {
        const run = runs.at(-1);
        if (run && i - run[1] - 1 <= maxGapPages && !this.isLoading(run[1] + 1, i)) {
          run[1] = i;
        } else {
          runs.push([ i, i ]);
        }
      }
    }
    return runs;
  }

  private isLoading(from: number, to: number): boolean {
    for (let i = from; i < to; i++) {
      if (this.loading.has(i)) {
        return true;
      }
    }
    return false;
  }

  /**
   * If the given pages in between needed pages can be read along, which is only useful if they are not loaded yet.
   */
  private canReadGap(from: number, to: number): boolean {
    for (let i = from; i < to; i++) {
      if (this.pages[i] ?? this.loading.get(i)) {
        return false;
      }
    }
    return true;
  }

  private finishLoadPages(indexes: number[], pins?: PinSet): void {
    // All loaded pages must survive the eviction below, even if the caller does not pin them
    const localPins = pins ?? new PinSet();
    for (const i of indexes) {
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
      // Runs can include loaded pages, which are kept
      if (!this.pages[i]) {
        this.setPage(i, data.subarray(pageOffset, pageEnd));
      }
    }
  }

  private loadRun(first: number, last: number): Promise<void> {
    const offset = first * this.pageSize;
    const end = Math.min(this.length, (last + 1) * this.pageSize + PAGE_OVERLAP);
    const promise = this.source.read(this.start + offset, end - offset).then((data) => {
      this.setPages(first, last, data);
      for (let i = first; i <= last; i++) {
        this.loading.delete(i);
      }
    }, (error: Error) => {
      for (let i = first; i <= last; i++) {
        this.loading.delete(i);
      }
      throw error;
    });
    for (let i = first; i <= last; i++) {
      this.loading.set(i, promise);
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
      pinnedBy: undefined,
      evict: () => {
        this.pages[index] = undefined;
        this.present--;
      },
    };
    this.pages[index] = page;
    this.present++;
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
   * Get the bytes of the page that holds a loaded range, if the range is within one page.
   * The page starts at the multiple of `pageSize` at or before `from`.
   * @param from Start byte (inclusive).
   * @param to End byte (exclusive).
   */
  public pageBytes(from: number, to: number): Uint8Array | undefined {
    const pageIndex = Math.floor(from / this.pageSize);
    return to - (pageIndex * this.pageSize) <= this.pageSize + PAGE_OVERLAP ? this.pages[pageIndex]!.bytes : undefined;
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
