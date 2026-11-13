import type { PageCache } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { popcount32, selectInWord32 } from '../util/Bits';
import { crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { decodeVByte } from '../util/VByte';

// Rank directory: absolute counts per superblock, relative counts per block
const WORDS_PER_BLOCK = 8;
const BLOCKS_PER_SUPER = 256;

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
  private readonly superRanks: Float64Array;
  private readonly blockRanks: Uint16Array;

  public constructor(bits: number, words: Uint32Array) {
    this.bits = bits;
    this.words = words;
    const numWords = Math.ceil(bits / 32);
    const numBlocks = Math.ceil(numWords / WORDS_PER_BLOCK);
    this.superRanks = new Float64Array(Math.ceil(numBlocks / BLOCKS_PER_SUPER) + 1);
    this.blockRanks = new Uint16Array(numBlocks + 1);
    let total = 0;
    let relative = 0;
    for (let block = 0; block < numBlocks; block++) {
      if (block % BLOCKS_PER_SUPER === 0) {
        this.superRanks[block / BLOCKS_PER_SUPER] = total;
        relative = 0;
      }
      this.blockRanks[block] = relative;
      const end = Math.min(numWords, (block + 1) * WORDS_PER_BLOCK);
      for (let w = block * WORDS_PER_BLOCK; w < end; w++) {
        const count = popcount32(words[w]);
        relative += count;
        total += count;
      }
    }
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
    const block = (word - (word & 7)) / WORDS_PER_BLOCK;
    let rank = this.superRanks[(block - (block & 255)) / BLOCKS_PER_SUPER] + this.blockRanks[block];
    for (let w = block * WORDS_PER_BLOCK; w < word; w++) {
      rank += popcount32(this.words[w]);
    }
    return rank + popcount32(this.words[word] << (31 - bit));
  }

  /**
   * Position of the k-th (1-based) one-bit, or the number of bits if there are fewer ones.
   */
  public select1(k: number): number {
    if (k > this.ones) {
      return this.bits;
    }

    // Last superblock with fewer than k ones before it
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
    let remaining = k - this.superRanks[low];

    // Last block within the superblock with fewer than k ones before it
    let blockLow = low * BLOCKS_PER_SUPER;
    let blockHigh = Math.min(this.blockRanks.length - 2, blockLow + BLOCKS_PER_SUPER - 1);
    while (blockLow < blockHigh) {
      const mid = Math.ceil((blockLow + blockHigh) / 2);
      if (this.blockRanks[mid] < remaining) {
        blockLow = mid;
      } else {
        blockHigh = mid - 1;
      }
    }
    remaining -= this.blockRanks[blockLow];

    // Word within the block
    let word = blockLow * WORDS_PER_BLOCK;
    for (;;) {
      const count = popcount32(this.words[word]);
      if (count >= remaining) {
        break;
      }
      remaining -= count;
      word++;
    }
    return (word * 32) + selectInWord32(this.words[word], remaining);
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
    const numWords = Math.ceil(this.bits / 32);
    while (value === 0) {
      if (++word >= numWords) {
        return this.bits;
      }
      value = this.words[word];
    }
    return Math.min(this.bits, (word * 32) + 31 - Math.clz32(value & -value));
  }
}
