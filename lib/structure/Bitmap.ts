import type { PageCache, PinSet } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { popcount32, selectInWord32 } from '../util/Bits';
import { crc32cBytes, crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { decodeVByte, encodeVByte } from '../util/VByte';

// Rank directory: absolute counts per superblock, and counts per word relative to their superblock.
// Not exported itself, since imported constants are property loads in compiled code, which are slower in hot loops.
const WORDS_PER_SUPER = 2_048;
/**
 * The number of 32-bit words per superblock of rank directories.
 */
export const SUPERBLOCK_WORDS = WORDS_PER_SUPER;
// Select directory: the word of every n-th one
const ONES_PER_SAMPLE = 512;

/**
 * Header of a serialized bitmap.
 */
export interface IBitmapHeader {
  bits: number;
  headerLength: number;
  dataLength: number;
}

/**
 * Parse the header of a serialized bitmap.
 */
export function parseBitmapHeader(data: Uint8Array): IBitmapHeader {
  if (data.length < 2) {
    throw new EndOfWindowError();
  }
  if (data[0] !== 1) {
    throw new Error(`Unsupported HDT bitmap type ${data[0]}`);
  }
  const { value: bits, position } = decodeVByte(data, 1, { value: 0, position: 0 });
  if (data.length <= position) {
    throw new EndOfWindowError();
  }
  if (crc8(data, 0, position) !== data[position]) {
    throw new Error('Invalid HDT bitmap: header CRC mismatch');
  }
  return { bits, headerLength: position + 1, dataLength: dataLengthOf(bits) };
}

/**
 * Number of data bytes of a serialized bitmap with the given number of bits.
 */
export function dataLengthOf(bits: number): number {
  return bits === 0 ? 1 : Math.floor((bits - 1) / 8) + 1;
}

/**
 * Serialize a bitmap in the format of HDT.
 * @param bits The number of bits.
 * @param data The data bytes.
 * @return Chunks of bytes, of which the data is the given data.
 */
export function serializeBitmap(bits: number, data: Uint8Array): Uint8Array[] {
  const header = [ 1 ];
  encodeVByte(bits, header);
  header.push(crc8(new Uint8Array(header), 0, header.length));
  return [ new Uint8Array(header), data, crc32cBytes(data) ];
}

/**
 * Where a bitmap was read from in its file.
 */
export interface IBitmapLocation {
  /**
   * Offset of its header.
   */
  offset: number;
  /**
   * Offset of its data.
   */
  dataOffset: number;
  dataLength: number;
}

/**
 * A bitmap with rank and select support.
 * Its operations are synchronous, so the data that they need must be loaded first,
 * via the `ensure` methods, which return undefined if nothing had to be loaded.
 */
export interface IBitmap {
  readonly bits: number;
  readonly ones: number;
  /**
   * Ones before each superblock of `SUPERBLOCK_WORDS` words, followed by the total number of ones.
   */
  readonly superRanks: Float64Array;
  /**
   * Get the bit at the given position, which must be loaded.
   */
  access: (position: number) => boolean;
  /**
   * Number of one-bits up to and including the given position, which must be loaded.
   */
  rank1: (position: number) => number;
  /**
   * Position of the k-th (1-based) one-bit, or the number of bits if there are fewer ones.
   * Its data must be loaded via `ensureSelect`.
   */
  select1: (k: number) => number;
  /**
   * Position of the first one-bit at or after the given position, or the number of bits if none.
   * Its data must be loaded via `ensureNextOne`.
   */
  nextOne: (position: number) => number;
  /**
   * Position of the first one-bit at or after the given position, which is known to be the k-th one.
   * Only the data for selecting the k-th one must be loaded, via `ensureSelect`.
   */
  nextOneFrom: (position: number, k: number) => number;
  /**
   * Position of the first one-bit at or after the given position and before the given limit, or the limit if none.
   * The bits in between must be loaded.
   */
  nextOneBefore: (position: number, limit: number) => number;
  /**
   * Make sure that the bits in the given range are loaded.
   * @param from First position (inclusive).
   * @param to Last position (exclusive).
   * @param pins Optional pin set to keep them loaded until released.
   */
  ensureBits: (from: number, to: number, pins?: PinSet) => Promise<void> | undefined;
  /**
   * Make sure that the data for selecting the k-th one is loaded.
   */
  ensureSelect: (k: number, pins?: PinSet) => Promise<void> | undefined;
  /**
   * Make sure that the data for finding the next one at or after the given position is loaded.
   */
  ensureNextOne: (position: number, pins?: PinSet) => Promise<void> | undefined;
  /**
   * Make sure that the bits at the given positions, plus a delta, are loaded, skipping negative positions.
   * @param positions The positions.
   * @param from First index in the positions (inclusive).
   * @param to Last index in the positions (exclusive).
   * @param delta The delta.
   * @param pins Optional pin set to keep them loaded until released.
   */
  ensurePositions: (
    positions: ArrayLike<number>,
    from: number,
    to: number,
    delta: number,
    pins?: PinSet,
  ) => Promise<void> | undefined;
  /**
   * Make sure that the data for selecting the given ones, plus a delta, is loaded.
   * @param ks The 1-based indexes of the ones.
   * @param from First index in the ones (inclusive).
   * @param to Last index in the ones (exclusive).
   * @param delta The delta.
   * @param pins Optional pin set to keep them loaded until released.
   */
  ensureSelects: (
    ks: ArrayLike<number>,
    from: number,
    to: number,
    delta: number,
    pins?: PinSet,
  ) => Promise<void> | undefined;
  /**
   * Serialize this bitmap in the format of HDT.
   */
  serialize: () => Uint8Array[] | Promise<Uint8Array[]>;
  /**
   * Where the bitmap was read from, unless it was created in memory.
   */
  readonly location?: IBitmapLocation;
}

/**
 * A fully loaded bitmap with rank and select support.
 */
export class Bitmap implements IBitmap {
  public readonly bits: number;
  public readonly words: Uint32Array;
  public readonly ones: number;
  public readonly superRanks: Float64Array;
  public readonly location?: IBitmapLocation;
  private readonly numWords: number;
  private readonly wordRanks: Uint16Array;
  private readonly selectSamples: Float64Array;

  public constructor(bits: number, words: Uint32Array, location?: IBitmapLocation) {
    this.bits = bits;
    this.words = words;
    this.location = location;
    this.numWords = Math.ceil(bits / 32);
    this.superRanks = new Float64Array(Math.ceil(this.numWords / WORDS_PER_SUPER) + 1);
    this.wordRanks = new Uint16Array(this.numWords + 1);
    const { numWords, superRanks, wordRanks } = this;
    // At most one sample per ONES_PER_SAMPLE bits
    const samples = new Float64Array(Math.floor(bits / ONES_PER_SAMPLE) + 1);
    let numSamples = 0;
    let nextSample = 1;
    let total = 0;
    for (let first = 0; first < numWords; first += WORDS_PER_SUPER) {
      superRanks[first / WORDS_PER_SUPER] = total;
      const end = Math.min(numWords, first + WORDS_PER_SUPER);
      let relative = 0;
      for (let word = first; word < end; word++) {
        wordRanks[word] = relative;
        relative += popcount32(words[word]);
      }
      // The word of each sampled one is the last of which the rank is smaller, and samples only increase
      let word = first;
      while (nextSample <= total + relative) {
        const target = nextSample - total;
        while (word + 1 < end && wordRanks[word + 1] < target) {
          word++;
        }
        samples[numSamples++] = word;
        nextSample += ONES_PER_SAMPLE;
      }
      total += relative;
    }
    this.selectSamples = samples.slice(0, numSamples);
    this.superRanks[this.superRanks.length - 1] = total;
    this.ones = total;
  }

  /**
   * Read the header of a bitmap at the given offset, and start loading its data.
   * @param reader Reader for the whole source.
   * @param offset Offset of the bitmap.
   * @param cache A non-evicting page cache.
   * @return The loading bitmap and the total number of serialized bytes.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    cache: PageCache,
  ): Promise<{ bitmap: Promise<Bitmap>; byteLength: number }> {
    const header = await reader.parse(offset, parseBitmapHeader, 64);
    const region = new PagedRegion(
      reader.region.source,
      cache,
      offset + header.headerLength,
      header.dataLength,
      Number.POSITIVE_INFINITY,
    );
    const location = { offset, dataOffset: offset + header.headerLength, dataLength: header.dataLength };
    const bitmap = Promise.resolve(region.ensure(0, header.dataLength))
      .then(() => new Bitmap(header.bits, region.page(0).words, location));
    // Errors are handled by whoever awaits the bitmap
    bitmap.catch(() => {});
    return { bitmap, byteLength: header.headerLength + header.dataLength + 4 };
  }

  /**
   * Serialize this bitmap in the format of HDT.
   * @return Chunks of bytes, of which the data refers to the words of this bitmap.
   */
  public serialize(): Uint8Array[] {
    const data = new Uint8Array(this.words.buffer, this.words.byteOffset, dataLengthOf(this.bits));
    return serializeBitmap(this.bits, data);
  }

  /**
   * Create a bitmap from the positions of its one-bits.
   */
  public static fromOnes(bits: number, ones: Iterable<number>): Bitmap {
    const words = new Uint32Array(Math.ceil(bits / 32) + 2);
    for (const one of ones) {
      const bit = one & 31;
      words[(one - bit) / 32] |= 1 << bit;
    }
    return new Bitmap(bits, words);
  }

  /**
   * Get the bit at the given position.
   */
  public access(position: number): boolean {
    const bit = position & 31;
    return ((this.words[(position - bit) / 32] >>> bit) & 1) === 1;
  }

  /**
   * Number of one-bits up to and including the given position.
   */
  public rank1(position: number): number {
    if (position >= this.bits) {
      return this.ones;
    }
    // Exact for all safe integers, and int32 arithmetic for small ones
    const bit = position & 31;
    const word = (position - bit) / 32;
    return this.superRanks[(word - (word & (WORDS_PER_SUPER - 1))) / WORDS_PER_SUPER] +
      this.wordRanks[word] +
      popcount32(this.words[word] << (31 - bit));
  }

  /**
   * Position of the k-th (1-based) one-bit, or the number of bits if there are fewer ones.
   */
  public select1(k: number): number {
    if (k > this.ones) {
      return this.bits;
    }

    // The word of the k-th one lies in between the words of the surrounding samples
    const sample = Math.floor((k - 1) / ONES_PER_SAMPLE);
    let low = this.selectSamples[sample];
    let high = sample + 1 < this.selectSamples.length ? this.selectSamples[sample + 1] : this.numWords - 1;

    // Last word with fewer than k ones before it
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (this.rankBeforeWord(mid) < k) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    return (low * 32) + selectInWord32(this.words[low], k - this.rankBeforeWord(low));
  }

  /**
   * Number of one-bits before the given word.
   */
  private rankBeforeWord(word: number): number {
    return this.superRanks[(word - (word & (WORDS_PER_SUPER - 1))) / WORDS_PER_SUPER] + this.wordRanks[word];
  }

  public ensureBits(): undefined {
    return undefined;
  }

  public ensureSelect(): undefined {
    return undefined;
  }

  public ensureNextOne(): undefined {
    return undefined;
  }

  public ensurePositions(): undefined {
    return undefined;
  }

  public ensureSelects(): undefined {
    return undefined;
  }

  public nextOneBefore(position: number, limit: number): number {
    return Math.min(this.nextOne(position), limit);
  }

  public nextOneFrom(position: number): number {
    return this.nextOne(position);
  }

  /**
   * Position of the first one-bit at or after the given position, or the number of bits if none.
   */
  public nextOne(position: number): number {
    if (position >= this.bits) {
      return this.bits;
    }
    const bit = position & 31;
    let word = (position - bit) / 32;
    let value = (this.words[word] >>> bit) << bit;
    while (value === 0) {
      if (++word >= this.numWords) {
        return this.bits;
      }
      value = this.words[word];
    }
    return Math.min(this.bits, (word * 32) + 31 - Math.clz32(value & -value));
  }
}
