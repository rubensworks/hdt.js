import { popcount32, selectInWord32 } from '../util/Bits';

// Numbers per sample of the position of the high part of a number
const SAMPLE_NUMBERS = 64;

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
  }

  /**
   * Append a number that is at least the last one.
   */
  public push(value: number): void {
    const index = this.length++;
    const high = Math.floor(value / this.lowFactor);
    const position = high + index;
    const bit = position & 31;
    this.highs[(position - bit) / 32] |= 1 << bit;
    if (index % SAMPLE_NUMBERS === 0) {
      this.samples[index / SAMPLE_NUMBERS] = position;
    }
    if (this.lowBits > 0) {
      const low = value - (high * this.lowFactor);
      const offset = index * this.lowBits;
      const shift = offset & 31;
      const word = (offset - shift) / 32;
      this.lows[word] |= low << shift;
      if (shift + this.lowBits > 32) {
        this.lows[word + 1] |= low >>> (32 - shift);
      }
    }
  }

  /**
   * The number at the given 0-based index.
   */
  public get(index: number): number {
    const { highs } = this;
    // The high part of a number is the position of its one after the sampled one, minus its index
    const skip = index % SAMPLE_NUMBERS;
    const sampled = this.samples[(index - skip) / SAMPLE_NUMBERS];
    const bit = sampled & 31;
    let word = (sampled - bit) / 32;
    let bits = highs[word] >>> bit;
    let base = bit;
    let rank = skip + 1;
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
