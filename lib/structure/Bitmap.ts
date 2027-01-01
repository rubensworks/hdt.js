import type { PageCache, PinSet } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { countOnes, popcount32, selectInWord32 } from '../util/Bits';
import { splitBytes } from '../util/Chunks';
import { crc32cBytes, crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { HdtFormatError } from '../util/HdtFormatError';
import { onesCounter } from '../util/OnesCounter';
import { decodeVByte, encodeVByte } from '../util/VByte';

// Rank directory: absolute counts per superblock, and counts per word relative to their superblock.
// Not exported itself, since imported constants are property loads in compiled code, which are slower in hot loops.
const WORDS_PER_SUPER = 2_048;
/**
 * The number of 32-bit words per superblock of rank directories.
 */
export const SUPERBLOCK_WORDS = WORDS_PER_SUPER;
// Blocks of words of which bitmaps store the ranks, of which a cache line holds the words
const BLOCK_SHIFT = 3;
const BLOCK_WORDS = 2 ** BLOCK_SHIFT;
const BLOCKS_PER_SUPER_SHIFT = 8;
const BLOCKS_PER_SUPER = 2 ** BLOCKS_PER_SUPER_SHIFT;
// Select directory: the block of every n-th one
const ONES_PER_SAMPLE_SHIFT = 9;
const ONES_PER_SAMPLE = 2 ** ONES_PER_SAMPLE_SHIFT;
// Bitmaps of more words than this compute their ranks lazily, so that loading them does not count every word
const LARGE_BITMAP_WORDS = 16_777_216;
const PAIRS_PER_SUPER = WORDS_PER_SUPER / 2;
// Ones per sample of the superblock of a one, in large bitmaps
const ONES_PER_SUPER_SAMPLE = 8_192;
const CHUNK_BYTES = 1_048_576;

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
    throw new HdtFormatError(`Unsupported HDT bitmap type ${data[0]}`);
  }
  const { value: bits, position } = decodeVByte(data, 1, { value: 0, position: 0 });
  if (data.length <= position) {
    throw new EndOfWindowError();
  }
  if (crc8(data, 0, position) !== data[position]) {
    throw new HdtFormatError('Invalid HDT bitmap: header CRC mismatch');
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
  return [ serializeBitmapHeader(bits), ...splitBytes(data), crc32cBytes(data) ];
}

/**
 * Serialize the header of a bitmap in the format of HDT, which precedes its data.
 * @param bits The number of bits.
 */
export function serializeBitmapHeader(bits: number): Uint8Array {
  const header = [ 1 ];
  encodeVByte(bits, header);
  header.push(crc8(new Uint8Array(header), 0, header.length));
  return new Uint8Array(header);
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
  protected readonly numWords: number;
  // Ones before each block of BLOCK_WORDS words, followed by the total, which fit 32 bits for bitmaps of this class
  private readonly blockRanks: Uint32Array;
  // Ones before each word within its block
  private readonly wordRanks: Uint8Array;
  // Block of every ONES_PER_SAMPLE-th one
  private readonly selectSamples: Uint32Array;

  /**
   * @param bits The number of bits.
   * @param words The words of the bits.
   * @param location The location of the bitmap in its source, if read from one.
   * @param knownSuperRanks The ones before each superblock, followed by the total number of ones, if known,
   * in which case the ranks of words are not computed, for subclasses that compute them differently.
   */
  public constructor(bits: number, words: Uint32Array, location?: IBitmapLocation, knownSuperRanks?: Float64Array) {
    this.bits = bits;
    this.words = words;
    this.location = location;
    this.numWords = Math.ceil(bits / 32);
    if (knownSuperRanks) {
      this.superRanks = knownSuperRanks;
      this.ones = knownSuperRanks.at(-1)!;
      this.blockRanks = new Uint32Array(0);
      this.wordRanks = new Uint8Array(0);
      this.selectSamples = new Uint32Array(0);
      return;
    }
    const { numWords } = this;
    const numBlocks = Math.ceil(numWords / BLOCK_WORDS);
    const superRanks = new Float64Array(Math.ceil(numWords / WORDS_PER_SUPER) + 1);
    const blockRanks = new Uint32Array(numBlocks + 1);
    const wordRanks = new Uint8Array(numWords + 1);
    // At most one sample per ONES_PER_SAMPLE bits
    const samples = new Uint32Array(Math.floor(bits / ONES_PER_SAMPLE) + 1);
    let numSamples = 0;
    let nextSample = 1;
    let total = 0;
    const fullBlocks = Math.floor(numWords / BLOCK_WORDS);
    for (let block = 0; block < numBlocks; block++) {
      const first = block << BLOCK_SHIFT;
      if ((block & (BLOCKS_PER_SUPER - 1)) === 0) {
        superRanks[block >>> BLOCKS_PER_SUPER_SHIFT] = total;
      }
      blockRanks[block] = total;
      const end = block < fullBlocks ? first + BLOCK_WORDS : numWords;
      let relative = 0;
      for (let word = first; word < end; word++) {
        wordRanks[word] = relative;
        relative += popcount32(words[word]);
      }
      total += relative;
      // The block of each sampled one
      while (nextSample <= total) {
        samples[numSamples++] = block;
        nextSample += ONES_PER_SAMPLE;
      }
    }
    blockRanks[numBlocks] = total;
    superRanks[superRanks.length - 1] = total;
    this.superRanks = superRanks;
    this.blockRanks = blockRanks;
    this.wordRanks = wordRanks;
    this.selectSamples = samples.slice(0, numSamples);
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
      .then(() => Bitmap.create(header.bits, region.page(0).words, location));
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
   * Create a bitmap of the given words, of which the ranks are computed lazily if it is large.
   */
  public static create(bits: number, words: Uint32Array, location?: IBitmapLocation): Bitmap {
    return Math.ceil(bits / 32) > LARGE_BITMAP_WORDS ?
      new LargeBitmap(bits, words, location) :
      new Bitmap(bits, words, location);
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
    return Bitmap.create(bits, words);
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
    // Exact for the sizes of bitmaps of this class, which are below 2^32 bits
    const bit = position & 31;
    const word = (position - bit) / 32;
    return this.blockRanks[word >>> BLOCK_SHIFT] + this.wordRanks[word] + popcount32(this.words[word] << (31 - bit));
  }

  /**
   * Position of the k-th (1-based) one-bit, or the number of bits if there are fewer ones.
   */
  public select1(k: number): number {
    if (k > this.ones) {
      return this.bits;
    }

    // The block of the k-th one lies in between the blocks of the surrounding samples
    const { blockRanks, wordRanks, selectSamples } = this;
    const sample = (k - 1) >>> ONES_PER_SAMPLE_SHIFT;
    let low = selectSamples[sample];
    let high = sample + 1 < selectSamples.length ? selectSamples[sample + 1] : blockRanks.length - 2;

    // Last block with fewer than k ones before it
    while (low < high) {
      const mid = (low + high + 1) >>> 1;
      if (blockRanks[mid] < k) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    // Last word of the block with fewer than k ones before it
    const target = k - blockRanks[low];
    let word = low << BLOCK_SHIFT;
    const end = Math.min(this.numWords, word + BLOCK_WORDS);
    while (word + 1 < end && wordRanks[word + 1] < target) {
      word++;
    }
    return (word * 32) + selectInWord32(this.words[word], target - wordRanks[word]);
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

  /**
   * Position of the k-th (1-based) one-bit at or after the given position,
   * or -1 if it is not in the given number of words from that position.
   * Scanning a few words is faster than `select1` for ones that are near.
   */
  public nextOnes(position: number, k: number, maxWords: number): number {
    const bit = position & 31;
    let word = (position - bit) / 32;
    const end = Math.min(this.numWords, word + maxWords);
    let value = (this.words[word] >>> bit) << bit;
    let count = popcount32(value);
    while (count < k) {
      k -= count;
      if (++word >= end) {
        return -1;
      }
      value = this.words[word];
      count = popcount32(value);
    }
    return (word * 32) + selectInWord32(value, k);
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

/**
 * A large, fully loaded bitmap, of which only the ones per superblock are counted when it is created,
 * and the ranks of pairs of words and the samples for select are computed per superblock when it is first used,
 * which makes creating it several times faster, and takes half the memory for ranks of `Bitmap`.
 */
export class LargeBitmap extends Bitmap {
  // Superblock of every ONES_PER_SUPER_SAMPLE-th one
  private readonly superSamples: Uint32Array;
  // Ones before each pair of words within its superblock, computed per superblock when it is first used
  private readonly pairRanks: Uint16Array;
  // Pair of words of every ONES_PER_SAMPLE-th one, computed along with the ranks of its superblock
  private readonly pairSamples: Uint32Array;
  private readonly computed: Uint8Array;

  public constructor(bits: number, words: Uint32Array, location?: IBitmapLocation) {
    const numWords = Math.ceil(bits / 32);
    const numSupers = Math.ceil(numWords / WORDS_PER_SUPER);
    super(bits, words, location, countSuperblocks(words, numWords, numSupers));
    const total = this.ones;
    const superSamples = new Uint32Array(Math.floor(total / ONES_PER_SUPER_SAMPLE) + 2);
    let sample = 0;
    for (let superblock = 0; superblock < numSupers; superblock++) {
      while ((sample * ONES_PER_SUPER_SAMPLE) + 1 <= this.superRanks[superblock + 1]) {
        superSamples[sample++] = superblock;
      }
    }
    superSamples[sample] = numSupers - 1;
    this.superSamples = superSamples;
    this.pairRanks = new Uint16Array(numSupers * PAIRS_PER_SUPER);
    this.pairSamples = new Uint32Array(Math.floor(total / ONES_PER_SAMPLE) + 2);
    this.computed = new Uint8Array(numSupers);
  }

  /**
   * Compute the ranks of the pairs of words of a superblock, and the samples of its ones.
   */
  private computeSuperblock(superblock: number): void {
    const { words, pairRanks, pairSamples } = this;
    const first = superblock * WORDS_PER_SUPER;
    const end = Math.min(this.numWords, first + WORDS_PER_SUPER);
    const base = this.superRanks[superblock];
    let relative = 0;
    let nextSample = Math.ceil(base / ONES_PER_SAMPLE);
    for (let word = first, pair = superblock * PAIRS_PER_SUPER; word < end; word += 2, pair++) {
      pairRanks[pair] = relative;
      relative += popcount32(words[word]) + (word + 1 < end ? popcount32(words[word + 1]) : 0);
      while ((nextSample * ONES_PER_SAMPLE) + 1 <= base + relative) {
        pairSamples[nextSample++] = pair;
      }
    }
    this.computed[superblock] = 1;
  }

  public override rank1(position: number): number {
    if (position >= this.bits) {
      return this.ones;
    }
    // Exact for all safe integers, and int32 arithmetic for small ones
    const bit = position & 31;
    const word = (position - bit) / 32;
    const superblock = (word - (word & (WORDS_PER_SUPER - 1))) / WORDS_PER_SUPER;
    if (this.computed[superblock] === 0) {
      this.computeSuperblock(superblock);
    }
    const rank = this.superRanks[superblock] + this.pairRanks[(word - (word & 1)) / 2] +
      popcount32(this.words[word] << (31 - bit));
    return (word & 1) === 1 ? rank + popcount32(this.words[word - 1]) : rank;
  }

  /**
   * Position of the k-th (1-based) one-bit, or the number of bits if there are fewer ones.
   */
  public override select1(k: number): number {
    if (k > this.ones) {
      return this.bits;
    }

    const { superRanks } = this;
    // Last superblock with fewer than k ones before it, in between the superblocks of the surrounding samples
    const superSample = Math.floor((k - 1) / ONES_PER_SUPER_SAMPLE);
    let low = this.superSamples[superSample];
    let high = this.superSamples[superSample + 1];
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (superRanks[mid] < k) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    if (this.computed[low] === 0) {
      this.computeSuperblock(low);
    }
    return this.selectInSuperblock(k, low);
  }

  /**
   * Position of the k-th one, which is in the given superblock of which the ranks are computed.
   * Separate from `select1`, so that both stay small enough to be inlined.
   */
  private selectInSuperblock(k: number, superblock: number): number {
    const { superRanks } = this;
    // Last pair of words with fewer ones before it, in between the pairs of the surrounding samples in the superblock
    const { pairRanks, pairSamples } = this;
    const base = superRanks[superblock];
    const target = k - base;
    const sample = Math.floor((k - 1) / ONES_PER_SAMPLE);
    let lowPair = (sample * ONES_PER_SAMPLE) + 1 > base ? pairSamples[sample] : superblock * PAIRS_PER_SUPER;
    let highPair = ((sample + 1) * ONES_PER_SAMPLE) + 1 <= superRanks[superblock + 1] ?
      pairSamples[sample + 1] :
      Math.min((superblock + 1) * PAIRS_PER_SUPER, Math.ceil(this.numWords / 2)) - 1;
    while (lowPair < highPair) {
      const mid = Math.ceil((lowPair + highPair) / 2);
      if (pairRanks[mid] < target) {
        lowPair = mid;
      } else {
        highPair = mid - 1;
      }
    }
    let remaining = target - pairRanks[lowPair];
    let word = lowPair * 2;
    const count = popcount32(this.words[word]);
    if (count < remaining) {
      remaining -= count;
      word++;
    }
    return (word * 32) + selectInWord32(this.words[word], remaining);
  }
}

/**
 * Ones before each superblock of the given words, followed by the total number of ones,
 * counted with WebAssembly if available, in chunks that are copied into its memory.
 */
function countSuperblocks(words: Uint32Array, numWords: number, numSupers: number): Float64Array {
  const superRanks = new Float64Array(numSupers + 1);
  const counter = onesCounter();
  let total = 0;
  if (counter) {
    const bytes = new Uint8Array(words.buffer, words.byteOffset, numWords * 4);
    let superblock = 0;
    for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
      const size = Math.min(CHUNK_BYTES, bytes.length - offset);
      counter.bytes.set(bytes.subarray(offset, offset + size));
      counter.bytes.fill(0, size, size + 8);
      for (let first = 0; first < size; first += WORDS_PER_SUPER * 4) {
        superRanks[superblock++] = total;
        total += counter.count(first, Math.ceil((Math.min(size, first + (WORDS_PER_SUPER * 4)) - first) / 8));
      }
    }
  } else {
    for (let superblock = 0; superblock < numSupers; superblock++) {
      superRanks[superblock] = total;
      const first = superblock * WORDS_PER_SUPER;
      total += countOnes(words, first, Math.min(numWords, first + WORDS_PER_SUPER));
    }
  }
  superRanks[numSupers] = total;
  return superRanks;
}
