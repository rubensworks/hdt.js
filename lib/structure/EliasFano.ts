import { popcount32, selectInWord32 } from '../util/Bits';

// Numbers per sample of the position of the high part of a number
const SAMPLE_NUMBERS = 64;
// Words of high parts per count of the ones before them, by which numbers after a gap are found without scanning it
const BLOCK_WORDS = 16;
const BLOCK_BITS = BLOCK_WORDS * 32;

/**
 * Non-decreasing numbers in the Elias-Fano encoding, which takes about 3 + log2(universe / length) bits per number,
 * and which are appended in order, and read by index.
 */
export class EliasFano {
  public length = 0;
  private readonly lowBits: number;
  private readonly lowFactor: number;
  private readonly lowMask: number;
  private readonly lows: Uint32Array;
  // Bits at the high part of each number plus its index
  private readonly highs: Uint32Array;
  private readonly samples: Float64Array;
  private readonly blockRanks: Float64Array;
  private blocks = 0;
  private last = 0;

  /**
   * @param capacity The maximum number of numbers.
   * @param universe A number larger than all numbers.
   */
  public constructor(capacity: number, universe: number) {
    // Low parts that fit in a word are read with at most two words
    this.lowBits = Math.min(31, Math.max(0, Math.floor(Math.log2(universe / Math.max(1, capacity)))));
    this.lowFactor = 2 ** this.lowBits;
    this.lowMask = this.lowFactor - 1;
    this.lows = new Uint32Array(Math.ceil((capacity * this.lowBits) / 32) + 1);
    this.highs = new Uint32Array(Math.ceil((capacity + Math.floor(universe / this.lowFactor) + 1) / 32) + 1);
    this.samples = new Float64Array(Math.ceil(capacity / SAMPLE_NUMBERS));
    this.blockRanks = new Float64Array(Math.ceil(this.highs.length / BLOCK_WORDS));
  }

  /**
   * Append a number that is at least the last one.
   */
  public push(value: number): void {
    const index = this.length++;
    const high = Math.floor(value / this.lowFactor);
    const position = high + index;
    const bit = position & 31;
    const word = (position - bit) / 32;
    this.highs[word] |= 1 << bit;
    // Blocks without ones before this one start after as many ones as the numbers before it
    for (const block = Math.floor(word / BLOCK_WORDS); this.blocks <= block;) {
      this.blockRanks[this.blocks++] = index;
    }
    this.last = position;
    if (index % SAMPLE_NUMBERS === 0) {
      this.samples[index / SAMPLE_NUMBERS] = position;
    }
    if (this.lowBits > 0) {
      const low = value - (high * this.lowFactor);
      const offset = index * this.lowBits;
      const shift = offset & 31;
      const lowWord = (offset - shift) / 32;
      this.lows[lowWord] |= low << shift;
      if (shift + this.lowBits > 32) {
        this.lows[lowWord + 1] |= low >>> (32 - shift);
      }
    }
  }

  /**
   * The number at the given 0-based index.
   */
  public get(index: number): number {
    const { highs, blockRanks } = this;
    // The high part of a number is the position of its one, minus its index
    const sample = Math.floor(index / SAMPLE_NUMBERS);
    const first = sample * SAMPLE_NUMBERS;
    const sampled = this.samples[sample];
    const next = first + SAMPLE_NUMBERS < this.length ? this.samples[sample + 1] : this.last;
    let word: number;
    let bits: number;
    let base: number;
    let rank: number;
    if (next - sampled < BLOCK_BITS) {
      const bit = sampled & 31;
      word = (sampled - bit) / 32;
      bits = highs[word] >>> bit;
      base = bit;
      rank = index - first + 1;
    } else {
      // Ones across a gap are found in the last block that starts with at most as many ones before it as the index
      let from = Math.floor(sampled / BLOCK_BITS);
      let to = Math.floor(next / BLOCK_BITS);
      while (from < to) {
        const middle = Math.floor((from + to + 1) / 2);
        if (blockRanks[middle] <= index) {
          from = middle;
        } else {
          to = middle - 1;
        }
      }
      word = from * BLOCK_WORDS;
      bits = highs[word];
      base = 0;
      rank = index - blockRanks[from] + 1;
    }
    let count = popcount32(bits);
    while (count < rank) {
      rank -= count;
      bits = highs[++word];
      base = 0;
      count = popcount32(bits);
    }
    const high = (word * 32) + base + selectInWord32(bits, rank) - index;
    if (this.lowBits === 0) {
      return high;
    }
    const offset = index * this.lowBits;
    const shift = offset & 31;
    const lowWord = (offset - shift) / 32;
    let low = this.lows[lowWord] >>> shift;
    if (shift + this.lowBits > 32) {
      low |= this.lows[lowWord + 1] << (32 - shift);
    }
    return (high * this.lowFactor) + (low & this.lowMask);
  }
}
