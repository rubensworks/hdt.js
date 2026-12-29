import type { IByteSource } from '../io/IByteSource';
import type { PageCache, PinSet } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { countOnes, popcount32, selectInWord32, wordOf } from '../util/Bits';
import { onesCounter } from '../util/OnesCounter';
import type { IBitmap, IBitmapLocation } from './Bitmap';
import { Bitmap, parseBitmapHeader, serializeBitmap } from './Bitmap';
import type { IRankDirectoryEntry } from './RankDirectory';

// Equal to SUPERBLOCK_WORDS of Bitmap, as a literal, since imported constants are slower in hot loops
const WORDS_PER_SUPER = 2_048;
const SUPER_BYTES = WORDS_PER_SUPER * 4;
// Bytes read at once when computing a rank directory
const SCAN_BYTES = SUPER_BYTES * 128;
// Chunks that are read at once from asynchronous sources, such as over HTTP, so that latency does not add up
const SCAN_AHEAD = 8;
// Words that are scanned for the next one before it is selected via the rank directory instead
const SCAN_WORDS = 16;

/**
 * A bitmap of which the data is loaded in pages, as needed.
 * Only its rank directory, of the number of ones per superblock, is always in memory,
 * along with the ranks of the words of loaded pages.
 */
export class PagedBitmap implements IBitmap {
  public readonly bits: number;
  public readonly ones: number;
  public readonly superRanks: Float64Array;
  public readonly region: PagedRegion;
  public readonly location: IBitmapLocation;
  private readonly numWords: number;
  private readonly wordsPerPage: number;
  // The superblock of the previous selection, since selections are often near each other
  private lastSuperblock = 0;

  /**
   * @param bits The number of bits.
   * @param region The region of the data, of which the pages contain whole superblocks.
   * @param superRanks Ones before each superblock, followed by the total number of ones.
   * @param location Where the bitmap is in its file.
   */
  public constructor(bits: number, region: PagedRegion, superRanks: Float64Array, location: IBitmapLocation) {
    this.bits = bits;
    this.region = region;
    this.superRanks = superRanks;
    this.location = location;
    this.ones = superRanks.at(-1)!;
    this.numWords = Math.ceil(bits / 32);
    this.wordsPerPage = region.pageSize / 4;
  }

  /**
   * Load all data, as a bitmap that is fully loaded.
   */
  public async toResident(): Promise<Bitmap> {
    const data = await this.region.source.read(this.region.start, this.region.length);
    // Padded like pages, so that words can be read beyond the data
    const words = new Uint32Array(Math.ceil(data.length / 8) * 2 + 2);
    new Uint8Array(words.buffer).set(data);
    return Bitmap.create(this.bits, words, this.location);
  }

  /**
   * A fully loaded copy of this bitmap, if all its pages are loaded, which is faster to use.
   */
  public residentIfLoaded(): Bitmap | undefined {
    const { region } = this;
    if (!region.complete) {
      return undefined;
    }
    // Padded like pages, so that words can be read beyond the data
    const words = new Uint32Array(Math.ceil(region.length / 8) * 2 + 2);
    const bytes = new Uint8Array(words.buffer);
    for (const [ i, page ] of region.pages.entries()) {
      const start = i * region.pageSize;
      bytes.set(page!.bytes.subarray(0, Math.min(region.pageSize, region.length - start)), start);
    }
    return Bitmap.create(this.bits, words, this.location);
  }

  /**
   * Compute the rank directory of bitmap data by reading it once.
   * @param source The byte source.
   * @param start Offset of the data.
   * @param bits The number of bits.
   * @return Ones before each superblock, followed by the total number of ones.
   */
  public static async scan(source: IByteSource, start: number, bits: number): Promise<Float64Array> {
    const numWords = Math.ceil(bits / 32);
    const length = Math.ceil(bits / 8);
    const superRanks = new Float64Array(Math.ceil(numWords / WORDS_PER_SUPER) + 1);
    // Chunks are read into the memory of the WebAssembly counter if available,
    // and parallel scans can share it, since they never wait between reading and counting a chunk
    const counter = onesCounter();
    const buffer = counter?.bytes ?? new Uint8Array(SCAN_BYTES + 8);
    const words = new Uint32Array(buffer.buffer, buffer.byteOffset, (SCAN_BYTES + 8) / 4);
    let total = 0;
    let superblock = 0;
    const reads: Promise<Uint8Array>[] = [];
    let next = 0;
    for (let offset = 0; offset < length; offset += SCAN_BYTES) {
      const size = Math.min(SCAN_BYTES, length - offset);
      if (source.readInto) {
        source.readInto(start + offset, buffer.subarray(0, size));
      } else {
        for (; next < length && reads.length < SCAN_AHEAD; next += SCAN_BYTES) {
          const read = source.read(start + next, Math.min(SCAN_BYTES, length - next));
          // A failed read is thrown once it is awaited
          read.catch(() => {});
          reads.push(read);
        }
        buffer.set(await reads.shift()!);
      }
      // Bytes after the data belong to its CRC
      buffer.fill(0, size, size + 8);
      // Chunks start at superblocks
      for (let first = 0; first < size; first += SUPER_BYTES) {
        superRanks[superblock++] = total;
        const end = Math.min(size, first + SUPER_BYTES);
        total += counter ?
          counter.count(first, Math.ceil((end - first) / 8)) :
          countOnes(words, first / 4, Math.ceil(end / 4));
      }
    }
    superRanks[superRanks.length - 1] = total;
    return superRanks;
  }

  public access(position: number): boolean {
    const bit = position & 31;
    const word = (position - bit) / 32;
    const page = Math.floor(word / this.wordsPerPage);
    return ((this.region.pages[page]!.words[word - (page * this.wordsPerPage)] >>> bit) & 1) === 1;
  }

  public rank1(position: number): number {
    if (position >= this.bits) {
      return this.ones;
    }
    const bit = position & 31;
    const word = (position - bit) / 32;
    const page = Math.floor(word / this.wordsPerPage);
    const local = word - (page * this.wordsPerPage);
    return this.superRanks[Math.floor(word / WORDS_PER_SUPER)] +
      this.wordRanks(page)[local] +
      popcount32(this.region.pages[page]!.words[local] << (31 - bit));
  }

  public select1(k: number): number {
    if (k > this.ones) {
      return this.bits;
    }
    const superblock = this.superblockOf(k);
    const firstWord = superblock * WORDS_PER_SUPER;
    const page = Math.floor(firstWord / this.wordsPerPage);
    const pageWord = page * this.wordsPerPage;
    const ranks = this.wordRanks(page);
    const remaining = k - this.superRanks[superblock];
    // Last word of the superblock with fewer than the remaining ones before it
    let low = firstWord - pageWord;
    let high = Math.min(firstWord + WORDS_PER_SUPER, this.numWords) - pageWord - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (ranks[mid] < remaining) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    return ((pageWord + low) * 32) + selectInWord32(this.region.pages[page]!.words[low], remaining - ranks[low]);
  }

  public nextOne(position: number): number {
    if (position >= this.bits) {
      return this.bits;
    }
    const found = this.scanForOne(position);
    if (found >= 0) {
      return Math.min(this.bits, found);
    }
    // The next one is the one after those up to the scanned bits
    return this.select1(this.rank1(this.scanEnd(position) - 1) + 1);
  }

  public nextOneFrom(position: number, k: number): number {
    // Scanning is faster than selecting, if the data of the position is loaded
    if (position < this.bits && this.region.pages[Math.floor(wordOf(position) / this.wordsPerPage)]) {
      const found = this.scanForOne(position);
      if (found >= 0) {
        return Math.min(this.bits, found);
      }
    }
    return this.select1(k);
  }

  public nextOneBefore(position: number, limit: number): number {
    const end = Math.min(limit, this.bits);
    if (position >= end) {
      return end;
    }
    let bit = position & 31;
    let word = (position - bit) / 32;
    const lastWord = wordOf(end - 1);
    let page = Math.floor(word / this.wordsPerPage);
    let pageWord = page * this.wordsPerPage;
    let { words } = this.region.pages[page]!;
    let value = (words[word - pageWord] >>> bit) << bit;
    while (value === 0) {
      if (++word > lastWord) {
        return end;
      }
      if (word - pageWord === this.wordsPerPage) {
        page++;
        pageWord += this.wordsPerPage;
        words = this.region.pages[page]!.words;
      }
      value = words[word - pageWord];
    }
    bit = 31 - Math.clz32(value & -value);
    return Math.min(end, (word * 32) + bit);
  }

  public ensureBits(from: number, to: number, pins?: PinSet): Promise<void> | undefined {
    const end = Math.min(to, this.bits);
    if (end <= from) {
      return undefined;
    }
    return this.region.ensure(wordOf(from) * 4, (wordOf(end - 1) + 1) * 4, pins);
  }

  public ensureSelect(k: number, pins?: PinSet): Promise<void> | undefined {
    if (k < 1 || k > this.ones) {
      return undefined;
    }
    const start = this.superblockOf(k) * SUPER_BYTES;
    return this.region.ensure(start, Math.min(this.region.length, start + SUPER_BYTES), pins);
  }

  /**
   * Bounds of the position of the k-th one, which are known without loading data.
   * @return Start (inclusive) and end (exclusive) positions.
   */
  public selectBounds(k: number): [number, number] {
    if (k < 1) {
      return [ -1, 0 ];
    }
    if (k > this.ones) {
      return [ this.bits, this.bits + 1 ];
    }
    const start = this.superblockOf(k) * WORDS_PER_SUPER * 32;
    return [ start, Math.min(this.bits, start + (WORDS_PER_SUPER * 32)) ];
  }

  /**
   * The number of bytes that `ensureSelectRange` loads at most.
   */
  public selectRangeBytes(fromK: number, toK: number): number {
    const first = this.superblockOf(Math.max(1, Math.min(this.ones, fromK)));
    const last = this.superblockOf(Math.max(1, Math.min(this.ones, toK)));
    return (last - first + 1) * SUPER_BYTES;
  }

  /**
   * Make sure that the k-th ones for all k in the given range can be selected.
   * @param fromK First k (inclusive).
   * @param toK Last k (inclusive).
   * @param pins Optional pin set.
   */
  public ensureSelectRange(fromK: number, toK: number, pins?: PinSet): Promise<void> | undefined {
    const from = Math.max(1, fromK);
    const to = Math.min(this.ones, toK);
    if (to < from) {
      return undefined;
    }
    const start = this.superblockOf(from) * SUPER_BYTES;
    const end = Math.min(this.region.length, (this.superblockOf(to) + 1) * SUPER_BYTES);
    return this.region.ensure(start, end, pins);
  }

  public ensureNextOne(position: number, pins?: PinSet): Promise<void> | undefined {
    if (position >= this.bits) {
      return undefined;
    }
    const loading = this.ensureBits(position, this.scanEnd(position), pins);
    if (loading) {
      return loading.then(() => this.ensureNextOne(position, pins));
    }
    if (this.scanForOne(position) >= 0) {
      return undefined;
    }
    return this.ensureSelect(this.rank1(this.scanEnd(position) - 1) + 1, pins);
  }

  public ensurePositions(
    positions: ArrayLike<number>,
    from: number,
    to: number,
    delta: number,
    pins?: PinSet,
  ): Promise<void> | undefined {
    const ranges: number[] = [];
    let previous = -1;
    for (let i = from; i < to; i++) {
      const position = positions[i] + delta;
      if (position >= 0 && position < this.bits) {
        // Positions are often sorted, of which those in the same superblock need one range
        const start = Math.floor(position / (WORDS_PER_SUPER * 32)) * SUPER_BYTES;
        if (start !== previous) {
          ranges.push(start, Math.min(this.region.length, start + SUPER_BYTES));
          previous = start;
        }
      }
    }
    return ranges.length > 0 ? this.region.ensureRanges(ranges, pins) : undefined;
  }

  public ensureSelects(
    ks: ArrayLike<number>,
    from: number,
    to: number,
    delta: number,
    pins?: PinSet,
  ): Promise<void> | undefined {
    const ranges: number[] = [];
    let previous = -1;
    for (let i = from; i < to; i++) {
      const k = ks[i] + delta;
      if (k >= 1 && k <= this.ones) {
        // Ones are often sorted, of which those in the same superblock need one range
        const start = this.superblockOf(k) * SUPER_BYTES;
        if (start !== previous) {
          ranges.push(start, Math.min(this.region.length, start + SUPER_BYTES));
          previous = start;
        }
      }
    }
    return ranges.length > 0 ? this.region.ensureRanges(ranges, pins) : undefined;
  }

  public async serialize(): Promise<Uint8Array[]> {
    // Read at once, instead of through the cache, of which it would evict other pages
    const data = await this.region.source.read(this.region.start, this.region.length);
    // Reads can return views that later reads change
    return serializeBitmap(this.bits, new Uint8Array(data));
  }

  /**
   * End (exclusive) of the bits that are scanned for the next one at or after a position, within its page.
   */
  private scanEnd(position: number): number {
    const word = wordOf(position);
    const pageEnd = (Math.floor(word / this.wordsPerPage) + 1) * this.wordsPerPage;
    return Math.min(this.bits, Math.min(pageEnd, word + SCAN_WORDS) * 32);
  }

  /**
   * Scan the loaded words after a position for a one.
   * @return Its position, which can be beyond the number of bits, or -1 if none was found.
   */
  private scanForOne(position: number): number {
    const bit = position & 31;
    let word = (position - bit) / 32;
    const end = wordOf(this.scanEnd(position) - 1);
    const page = Math.floor(word / this.wordsPerPage);
    const pageWord = page * this.wordsPerPage;
    const { words } = this.region.pages[page]!;
    let value = (words[word - pageWord] >>> bit) << bit;
    while (value === 0) {
      if (++word > end) {
        return -1;
      }
      value = words[word - pageWord];
    }
    return (word * 32) + 31 - Math.clz32(value & -value);
  }

  /**
   * The last superblock with fewer than k ones before it.
   */
  private superblockOf(k: number): number {
    const last = this.lastSuperblock;
    if (this.superRanks[last] < k && k <= this.superRanks[last + 1]) {
      return last;
    }
    let low = 0;
    let high = this.superRanks.length - 2;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (this.superRanks[mid] < k) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    this.lastSuperblock = low;
    return low;
  }

  /**
   * The ones before each word of a loaded page, relative to their superblock, which are computed once per load.
   */
  private wordRanks(index: number): Uint16Array {
    const page = this.region.pages[index]!;
    let ranks = <Uint16Array | undefined> page.derived;
    if (!ranks) {
      const { words } = page;
      const first = index * this.wordsPerPage;
      const count = Math.min(this.wordsPerPage, this.numWords - first);
      ranks = new Uint16Array(count);
      let relative = 0;
      for (let word = 0; word < count; word++) {
        if ((first + word) % WORDS_PER_SUPER === 0) {
          relative = 0;
        }
        ranks[word] = relative;
        relative += popcount32(words[word]);
      }
      page.derived = ranks;
    }
    return ranks;
  }
}

/**
 * Options for reading bitmaps.
 */
export interface IReadBitmapOptions {
  /**
   * A non-evicting page cache, for bitmaps that are loaded completely.
   */
  residentCache: PageCache;
  /**
   * The page cache, for bitmaps that are loaded in pages.
   */
  cache: PageCache;
  /**
   * Page size in bytes, which is rounded down to whole superblocks of 8 KiB for bitmaps.
   */
  pageSize: number;
  /**
   * Bitmaps with at most this many bytes of data are loaded completely.
   */
  residentSize: number;
  /**
   * Rank directories of the bitmaps of the file, if they are available.
   */
  directory?: () => Promise<Map<number, IRankDirectoryEntry> | undefined>;
}

/**
 * Read the header of a bitmap at the given offset, and start loading it,
 * completely if it is small enough, and otherwise in pages, as they are needed.
 * @param reader Reader for the whole source.
 * @param offset Offset of the bitmap.
 * @param options Options.
 * @return The loading bitmap and the total number of serialized bytes.
 */
export async function readBitmap(
  reader: WindowReader,
  offset: number,
  options: IReadBitmapOptions,
): Promise<{ bitmap: Promise<IBitmap>; byteLength: number }> {
  const header = await reader.parse(offset, parseBitmapHeader, 64);
  const source = reader.region.source;
  // Over sources with a read cost, bitmaps with a rank directory are read in pages, which makes opening faster.
  // Pages of a bitmap that is used much are read completely at once.
  // A ranks file that can not be read only fails opening if the directory is needed to scan the bitmap
  const directory = source.readCost ? await options.directory?.().catch((): undefined => void 0) : undefined;
  if (header.dataLength <= options.residentSize && !directory?.has(offset)) {
    return Bitmap.read(reader, offset, options.residentCache);
  }
  const location = { offset, dataOffset: offset + header.headerLength, dataLength: header.dataLength };
  const bitmap = (async() => {
    const pageSize = Math.max(SUPER_BYTES, options.pageSize - (options.pageSize % SUPER_BYTES));
    const region = new PagedRegion(source, options.cache, location.dataOffset, header.dataLength, pageSize);
    const entry = (directory ?? await options.directory?.())?.get(offset);
    let superRanks: Float64Array | undefined;
    // A directory of another file, such as an older version, is ignored
    if (entry?.bits === header.bits && entry.crc === await readCrc(source, location)) {
      superRanks = entry.superRanks;
    }
    superRanks ??= await PagedBitmap.scan(source, location.dataOffset, header.bits);
    return new PagedBitmap(header.bits, region, superRanks, location);
  })();
  // Errors are handled by whoever awaits the bitmap
  bitmap.catch(() => {});
  return { bitmap, byteLength: header.headerLength + header.dataLength + 4 };
}

/**
 * Read the CRC-32C of the data of a bitmap, as stored after it.
 */
export async function readCrc(source: IByteSource, location: IBitmapLocation): Promise<number> {
  const bytes = await source.read(location.dataOffset + location.dataLength, 4);
  return new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
}
