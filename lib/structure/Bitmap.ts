import type { PageCache } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { popcount32, selectInWord32 } from '../util/Bits';
import { crc32cBytes, crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { decodeVByte, encodeVByte } from '../util/VByte';

// Rank directory: absolute counts per superblock, and counts per word relative to their superblock
const WORDS_PER_SUPER = 2_048;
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
  return { bits, headerLength: position + 1, dataLength: bits === 0 ? 1 : Math.floor((bits - 1) / 8) + 1 };
}

/**
 * A fully loaded bitmap with rank and select support.
 */
export class Bitmap {
  public readonly bits: number;
  public readonly words: Uint32Array;
  public readonly ones: number;
  private readonly numWords: number;
  private readonly superRanks: Float64Array;
  private readonly wordRanks: Uint16Array;
  private readonly selectSamples: Float64Array;

  public constructor(bits: number, words: Uint32Array) {
    this.bits = bits;
    this.words = words;
    this.numWords = Math.ceil(bits / 32);
    this.superRanks = new Float64Array(Math.ceil(this.numWords / WORDS_PER_SUPER) + 1);
    this.wordRanks = new Uint16Array(this.numWords + 1);
    const samples: number[] = [];
    let nextSample = 1;
    let total = 0;
    let relative = 0;
    for (let word = 0; word < this.numWords; word++) {
      if (word % WORDS_PER_SUPER === 0) {
        this.superRanks[word / WORDS_PER_SUPER] = total;
        relative = 0;
      }
      this.wordRanks[word] = relative;
      const count = popcount32(words[word]);
      relative += count;
      total += count;
      while (nextSample <= total) {
        samples.push(word);
        nextSample += ONES_PER_SAMPLE;
      }
    }
    this.selectSamples = Float64Array.from(samples);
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
    const bitmap = Promise.resolve(region.ensure(0, header.dataLength))
      .then(() => new Bitmap(header.bits, region.page(0).words));
    // Errors are handled by whoever awaits the bitmap
    bitmap.catch(() => {});
    return { bitmap, byteLength: header.headerLength + header.dataLength + 4 };
  }

  /**
   * Serialize this bitmap in the format of HDT.
   * @return Chunks of bytes, of which the data refers to the words of this bitmap.
   */
  public serialize(): Uint8Array[] {
    const header = [ 1 ];
    encodeVByte(this.bits, header);
    header.push(crc8(new Uint8Array(header), 0, header.length));
    const dataLength = this.bits === 0 ? 1 : Math.floor((this.bits - 1) / 8) + 1;
    const data = new Uint8Array(this.words.buffer, this.words.byteOffset, dataLength);
    return [ new Uint8Array(header), data, crc32cBytes(data) ];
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
