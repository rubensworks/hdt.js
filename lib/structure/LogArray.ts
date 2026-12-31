import type { PageCache } from '../io/PageCache';
import { PinSet } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { splitBytes } from '../util/Chunks';
import { crc32cBytes, crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { HdtFormatError } from '../util/HdtFormatError';
import type { Steps } from '../util/Steps';
import { loadedSynchronously, runSteps } from '../util/Steps';
import { decodeVByte, encodeVByte } from '../util/VByte';

// Number of values that are compared at once when a search must wait for data
const PARALLEL_PROBES = 7;

const TWO_POW_32 = 4_294_967_296;

/**
 * Header of a serialized log array.
 */
export interface ILogArrayHeader {
  bits: number;
  length: number;
  /**
   * Byte length of the header.
   */
  headerLength: number;
  /**
   * Byte length of the packed data.
   */
  dataLength: number;
}

/**
 * Parse the header of a serialized log array.
 */
export function parseLogArrayHeader(data: Uint8Array): ILogArrayHeader {
  if (data.length < 3) {
    throw new EndOfWindowError();
  }
  if (data[0] !== 1) {
    throw new HdtFormatError(`Unsupported HDT sequence type ${data[0]}`);
  }
  const bits = data[1];
  if (bits > 53) {
    throw new HdtFormatError(`Unsupported HDT sequence with ${bits} bits per entry`);
  }
  const { value: length, position } = decodeVByte(data, 2, { value: 0, position: 0 });
  if (data.length <= position) {
    throw new EndOfWindowError();
  }
  if (crc8(data, 0, position) !== data[position]) {
    throw new HdtFormatError('Invalid HDT sequence: header CRC mismatch');
  }
  return { bits, length, headerLength: position + 1, dataLength: Math.ceil((bits * length) / 8) };
}

/**
 * A sequence of unsigned integers of a fixed number of bits each, packed in little-endian words.
 * Values must be loaded via `ensure` before reading them with `get`.
 */
export class LogArray {
  public readonly bits: number;
  public readonly length: number;
  public readonly region: PagedRegion;
  private readonly mask: number;
  private readonly highMask: number;
  private readonly wordsPerPage: number;
  // The inverse of the words per page if that is a power of two, of which products are exact, or else 0
  private readonly pagesPerWord: number;
  // Likewise, the inverse of the bits per page, or 0
  private readonly pagesPerBit: number;

  public constructor(bits: number, length: number, region: PagedRegion) {
    this.bits = bits;
    this.length = length;
    this.region = region;
    this.mask = bits >= 32 ? 0xFFFFFFFF : (2 ** bits) - 1;
    this.highMask = bits > 32 ? (2 ** (bits - 32)) - 1 : 0;
    this.wordsPerPage = region.pageSize / 4;
    this.pagesPerWord = Number.isInteger(Math.log2(this.wordsPerPage)) ? 1 / this.wordsPerPage : 0;
    this.pagesPerBit = this.pagesPerWord / 32;
  }

  /**
   * Read a log array at the given offset.
   * @param reader Reader for the whole source.
   * @param offset Offset of the log array.
   * @param cache The page cache.
   * @param pageSize Page size.
   * @return The array and the total number of serialized bytes.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    cache: PageCache,
    pageSize: number,
  ): Promise<{ array: LogArray; byteLength: number }> {
    const header = await reader.parse(offset, parseLogArrayHeader, 64);
    const region = new PagedRegion(
      reader.region.source,
      cache,
      offset + header.headerLength,
      header.dataLength,
      pageSize,
    );
    return {
      array: new LogArray(header.bits, header.length, region),
      byteLength: header.headerLength + header.dataLength + 4,
    };
  }

  /**
   * Serialize this log array in the format of HDT, loading its values if needed.
   * @return Chunks of bytes.
   */
  public async serialize(): Promise<Uint8Array[]> {
    const header = serializeLogArrayHeader(this.bits, this.length);
    const dataLength = Math.ceil((this.bits * this.length) / 8);
    const pins = new PinSet();
    try {
      await this.region.ensure(0, dataLength, pins);
      const bytes = this.region.bytes(0, dataLength);
      // Views of pages are copied if the pages can be evicted afterwards
      const data = !this.region.resident && bytes.buffer === this.region.pages[0]?.bytes.buffer ?
        new Uint8Array(bytes) :
        bytes;
      return [ header, ...splitBytes(data), crc32cBytes(data) ];
    } finally {
      pins.release();
    }
  }

  /**
   * Create a log array of zeroes in memory, of which values can be set via `set`.
   * @param length The number of values.
   * @param bits The number of bits per value.
   * @param cache A non-evicting page cache.
   */
  public static allocate(length: number, bits: number, cache: PageCache): LogArray {
    return new LogArray(bits, length, PagedRegion.zeroed(Math.ceil((length * bits) / 8), cache));
  }

  /**
   * Set the value at the given index of a log array in memory, such as one of `allocate`.
   */
  public set(index: number, value: number): void {
    const words = this.region.pages[0]!.words;
    const bit = index * this.bits;
    if (this.bits <= 32) {
      writeBits(words, bit, this.mask, value);
    } else {
      const low = value % TWO_POW_32;
      writeBits(words, bit, 0xFFFFFFFF, low);
      writeBits(words, bit + 32, this.highMask, (value - low) / TWO_POW_32);
    }
  }

  /**
   * Create an in-memory log array from the given values.
   */
  public static fromValues(values: number[] | Uint32Array | Float64Array, bits: number, cache: PageCache): LogArray {
    const words = new Uint32Array(Math.ceil((values.length * bits) / 32) + 2);
    for (const [ i, value ] of values.entries()) {
      const bit = i * bits;
      const word = Math.floor(bit / 32);
      const shift = bit - (word * 32);
      const low = value % TWO_POW_32;
      words[word] |= low << shift;
      if (shift > 0 && shift + bits > 32) {
        words[word + 1] |= low >>> (32 - shift);
      }
      if (bits > 32) {
        const high = Math.floor(value / TWO_POW_32);
        words[word + 1] |= high << shift;
        if (shift > 0 && shift + bits > 64) {
          words[word + 2] |= high >>> (32 - shift);
        }
      }
    }
    const bytes = new Uint8Array(words.buffer, 0, Math.ceil((values.length * bits) / 8));
    return new LogArray(bits, values.length, PagedRegion.fromBytes(bytes, cache));
  }

  /**
   * Make sure that the values in the given index range are loaded.
   * Returns undefined if nothing had to be loaded.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @param pins Optional pin set.
   */
  /**
   * If the value at the given index can be read with `get`.
   */
  public isLoaded(index: number): boolean {
    if (this.region.resident) {
      return true;
    }
    const bit = index * this.bits;
    return this.region.pages[Math.floor((bit - (bit & 31)) / 32 / this.wordsPerPage)] !== undefined;
  }

  public ensure(from: number, to: number, pins?: PinSet): Promise<void> | undefined {
    if (to <= from) {
      return undefined;
    }
    return this.region.ensure(Math.floor((from * this.bits) / 8), Math.floor(((to - 1) * this.bits) / 8) + 1, pins);
  }

  /**
   * Make sure that the values at the given indexes are loaded.
   * Returns undefined if nothing had to be loaded.
   * @param indexes Array of indexes.
   * @param from First position in the array of indexes (inclusive).
   * @param to Last position in the array of indexes (exclusive).
   * @param pins Optional pin set.
   */
  public ensureIndexes(
    indexes: ArrayLike<number>,
    from: number,
    to: number,
    pins?: PinSet,
  ): Promise<void> | undefined {
    const { region, bits, pagesPerBit } = this;
    if (region.resident) {
      return undefined;
    }
    // Pages that are loaded are pinned directly, which is much faster than collecting ranges
    if (pagesPerBit > 0) {
      const { pages } = region;
      let previous = -1;
      let i = from;
      for (; i < to; i++) {
        const index = Math.floor(indexes[i] * bits * pagesPerBit);
        if (index !== previous) {
          const page = pages[index];
          if (!page) {
            break;
          }
          pins?.pin(page);
          previous = index;
        }
      }
      if (i === to) {
        return undefined;
      }
    }
    const ranges: number[] = [];
    for (let i = from; i < to; i++) {
      ranges.push(indexes[i], indexes[i] + 1);
    }
    return this.ensureRanges(ranges, pins);
  }

  /**
   * Make sure that the values in the given ranges are loaded, where nearby values are read together.
   * Returns undefined if nothing had to be loaded.
   * @param ranges Start (inclusive) and end (exclusive) indexes, as consecutive pairs.
   * @param pins Optional pin set to keep the values loaded until released.
   */
  public ensureRanges(ranges: number[], pins?: PinSet): Promise<void> | undefined {
    if (this.region.resident) {
      return undefined;
    }
    // Pages that are loaded are pinned directly, which is much faster than collecting ranges of bytes
    if (this.pagesPerBit > 0 && this.pinLoadedRanges(ranges, pins)) {
      return undefined;
    }
    const bytes: number[] = [];
    for (let r = 0; r < ranges.length; r += 2) {
      bytes.push(Math.floor((ranges[r] * this.bits) / 8), Math.floor(((ranges[r + 1] - 1) * this.bits) / 8) + 1);
    }
    return this.region.ensureRanges(bytes, pins);
  }

  /**
   * Pin the pages of the given ranges if they are all loaded, for pages of a power of two.
   * @return If all were loaded, or else, some of them may be pinned.
   */
  private pinLoadedRanges(ranges: number[], pins?: PinSet): boolean {
    const { bits, pagesPerBit } = this;
    const { pages } = this.region;
    let previous = -1;
    for (let r = 0; r < ranges.length; r += 2) {
      if (ranges[r + 1] > ranges[r]) {
        const last = Math.floor((ranges[r + 1] - 1) * bits * pagesPerBit);
        for (let index = Math.floor(ranges[r] * bits * pagesPerBit); index <= last; index++) {
          // Consecutive ranges mostly share pages, which are only needed once
          if (index !== previous) {
            const page = pages[index];
            if (!page) {
              return false;
            }
            pins?.pin(page);
            previous = index;
          }
        }
      }
    }
    return true;
  }

  /**
   * Get the value at the given index, which must be loaded.
   */
  public get(index: number): number {
    const bit = index * this.bits;
    // Exact for all safe integers, and int32 arithmetic for small ones
    const shift = bit & 31;
    let word = (bit - shift) / 32;
    let words: Uint32Array;
    if (this.region.resident) {
      words = this.region.pages[0]!.words;
    } else {
      // Multiplying is much faster than dividing, and exact for powers of two
      const pageIndex = Math.floor(this.pagesPerWord === 0 ? word / this.wordsPerPage : word * this.pagesPerWord);
      words = this.region.pages[pageIndex]!.words;
      word -= pageIndex * this.wordsPerPage;
    }
    if (this.bits <= 32) {
      if (shift + this.bits <= 32) {
        return ((words[word] >>> shift) & this.mask) >>> 0;
      }
      return (((words[word] >>> shift) | (words[word + 1] << (32 - shift))) & this.mask) >>> 0;
    }
    const low = shift === 0 ? words[word] : ((words[word] >>> shift) | (words[word + 1] << (32 - shift))) >>> 0;
    const high = shift === 0 ?
      words[word + 1] & this.highMask :
        ((words[word + 1] >>> shift) | (words[word + 2] << (32 - shift))) & this.highMask;
    return (high * TWO_POW_32) + low;
  }

  /**
   * Decode a range of values, which must be loaded, into the given array.
   * This is faster than calling `get` for each value.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @param out Target array.
   * @param outOffset Position in the target array.
   */
  public decode(from: number, to: number, out: Float64Array, outOffset: number): void {
    const bits = this.bits;
    if (bits > 32) {
      for (let i = from; i < to; i++) {
        out[outOffset++] = this.get(i);
      }
      return;
    }
    const mask = this.mask;
    const pageBits = this.wordsPerPage * 32;
    let i = from;
    while (i < to) {
      // Values that start in a page can be read completely from that page, due to the page overlap
      let words: Uint32Array;
      let bit: number;
      let end: number;
      if (this.region.resident) {
        words = this.region.pages[0]!.words;
        bit = i * bits;
        end = to;
      } else {
        const pageIndex = Math.floor((i * bits) / pageBits);
        words = this.region.pages[pageIndex]!.words;
        bit = (i * bits) - (pageIndex * pageBits);
        end = Math.min(to, Math.floor((((pageIndex + 1) * pageBits) - 1) / bits) + 1);
      }
      for (; i < end; i++) {
        const shift = bit & 31;
        const word = (bit - shift) / 32;
        let value = words[word] >>> shift;
        if (shift + bits > 32) {
          value |= words[word + 1] << (32 - shift);
        }
        out[outOffset++] = (value & mask) >>> 0;
        bit += bits;
      }
    }
  }

  /**
   * Binary search for a value in a sorted range, loading values as needed.
   * @param value The value to find.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @param pins Optional pin set.
   * @return The index, or -1 if not found.
   */
  public async binarySearch(value: number, from: number, to: number, pins?: PinSet): Promise<number> {
    const localPins = pins ?? new PinSet();
    try {
      return await runSteps(this.binarySearchSteps(value, from, to, localPins));
    } finally {
      if (!pins) {
        localPins.release();
      }
    }
  }

  /**
   * Binary search without steps, which is faster for the short ranges that joins look up,
   * if the data is resident, or if the values of the range are loaded, which then need no pins.
   * @param value The value to find.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @return The index, -1 if not found, or undefined if values of the range are not loaded.
   */
  public binarySearchResident(value: number, from: number, to: number): number | undefined {
    if (!this.region.resident && to > from &&
      !this.region.isLoaded(Math.floor((from * this.bits) / 8), Math.floor(((to - 1) * this.bits) / 8) + 1)) {
      return undefined;
    }
    let low = from;
    let high = to - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const current = this.get(mid);
      if (current < value) {
        low = mid + 1;
      } else if (current > value) {
        high = mid - 1;
      } else {
        return mid;
      }
    }
    return -1;
  }

  /**
   * Binary search without steps, of data that loads synchronously.
   * Values are not pinned, since each one is read right after it is loaded.
   * @param value The value to find.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @return The index, or -1 if not found.
   */
  public binarySearchSynchronously(value: number, from: number, to: number): number {
    const resident = this.binarySearchResident(value, from, to);
    if (resident !== undefined) {
      return resident;
    }
    let low = from;
    let high = to - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      loadedSynchronously(this.ensure(mid, mid + 1));
      const current = this.get(mid);
      if (current < value) {
        low = mid + 1;
      } else if (current > value) {
        high = mid - 1;
      } else {
        return mid;
      }
    }
    return -1;
  }

  /**
   * Binary search as steps, which only yield if values must be loaded.
   * @param value The value to find.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @param pins Pin set for loaded values.
   * @return The index, or -1 if not found.
   */
  public* binarySearchSteps(value: number, from: number, to: number, pins: PinSet): Steps<number> {
    let low = from;
    let high = to - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const loading = this.ensure(mid, mid + 1, pins);
      if (loading) {
        yield loading;
      }
      const current = this.get(mid);
      if (current < value) {
        low = mid + 1;
      } else if (current > value) {
        high = mid - 1;
      } else {
        return mid;
      }
    }
    return -1;
  }

  /**
   * Find the first index of which the value is not smaller than the given value, in a sorted range,
   * as steps which only yield if values must be loaded.
   * @param value The value.
   * @param from First index (inclusive).
   * @param to Last index (exclusive).
   * @param pins Pin set for loaded values.
   * @return The index, or `to` if all values are smaller.
   */
  public* lowerBoundSteps(value: number, from: number, to: number, pins: PinSet): Steps<number> {
    let low = from;
    let high = to;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const loading = this.ensure(mid, mid + 1, pins);
      if (loading) {
        // Errors are passed on when loading the probes, which include this value
        loading.catch(() => {});
        // Since this must wait for data anyway, more values are compared at once to need fewer reads
        const probes: number[] = [];
        for (let i = 1; i <= PARALLEL_PROBES; i++) {
          probes.push(low + Math.floor(((high - low) * i) / (PARALLEL_PROBES + 1)));
        }
        yield this.ensureIndexes(probes, 0, probes.length, pins)!;
        for (const probe of probes) {
          if (this.get(probe) < value) {
            low = probe + 1;
          } else {
            high = probe;
            break;
          }
        }
        continue;
      }
      if (this.get(mid) < value) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return low;
  }
}

/**
 * Serialize the header of a log array in the format of HDT, which precedes its data.
 * @param bits The number of bits per value.
 * @param length The number of values.
 */
export function serializeLogArrayHeader(bits: number, length: number): Uint8Array {
  const header = [ 1, bits ];
  encodeVByte(length, header);
  header.push(crc8(new Uint8Array(header), 0, header.length));
  return new Uint8Array(header);
}

/**
 * Write a value of the bits of the given mask, of at most 32 bits, at the given bit position.
 */
function writeBits(words: Uint32Array, bit: number, mask: number, value: number): void {
  // Exact for all safe integers
  const shift = bit & 31;
  const word = (bit - shift) / 32;
  words[word] = (words[word] & ~(mask << shift)) | (value << shift);
  if (shift > 0 && (mask >>> (32 - shift)) !== 0) {
    words[word + 1] = (words[word + 1] & ~(mask >>> (32 - shift))) | (value >>> (32 - shift));
  }
}
