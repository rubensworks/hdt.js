import { Crc32c } from '../util/Crc';

// Number of words that are collected before they are passed on
const BUFFER_WORDS = 262_144;
const TWO_POW_32 = 4_294_967_296;

/**
 * Collects the bits of a bitmap or log array in words, and passes on the bytes of complete words in order,
 * with their offset, while computing their CRC-32C.
 */
export class BitStream {
  /**
   * The position of the next bit that is pushed.
   */
  public bit = 0;
  private readonly output: (bytes: Uint8Array, offset: number) => void;
  private readonly words = new Uint32Array(BUFFER_WORDS + 2);
  private readonly bytes = new Uint8Array(this.words.buffer);
  private readonly crc = new Crc32c();
  // The index of the word at the start of the buffer
  private word = 0;

  /**
   * @param output Receives bytes and their offset, which may be reused afterwards.
   */
  public constructor(output: (bytes: Uint8Array, offset: number) => void) {
    this.output = output;
  }

  /**
   * Append a value of the given number of bits, of at most 53.
   */
  public push(value: number, bits: number): void {
    if (bits <= 32) {
      this.or(this.bit, value, bits);
    } else {
      const low = value % TWO_POW_32;
      this.or(this.bit, low, 32);
      this.or(this.bit + 32, (value - low) / TWO_POW_32, bits - 32);
    }
    this.bit += bits;
  }

  /**
   * Set the bit at the given position, which must not be before bits that were set before.
   */
  public setBit(bit: number): void {
    this.or(bit, 1, 1);
  }

  /**
   * Pass on the remaining bytes, up to the given number of bytes in total.
   * @return The CRC-32C of all bytes, in little-endian order.
   */
  public finish(byteLength: number): Uint8Array {
    this.flush(Math.ceil(byteLength / 4) - this.word, byteLength);
    return this.crc.bytes();
  }

  private or(bit: number, value: number, bits: number): void {
    // Exact for all safe integers
    const shift = bit & 31;
    const word = (bit - shift) / 32;
    if (word - this.word >= BUFFER_WORDS) {
      this.flush(word - this.word, Number.POSITIVE_INFINITY);
    }
    const local = word - this.word;
    this.words[local] |= value << shift;
    if (shift + bits > 32) {
      this.words[local + 1] |= value >>> (32 - shift);
    }
  }

  /**
   * Pass on the given number of words from the start of the buffer, up to the given number of bytes in total,
   * and move the remaining words to its start. Words beyond the buffer are zero.
   */
  private flush(count: number, byteLength: number): void {
    for (let written = 0; written < count;) {
      const words = Math.min(count - written, BUFFER_WORDS + 2);
      const start = (this.word + written) * 4;
      // Only words within the data are flushed
      const bytes = this.bytes.subarray(0, Math.min(start + (words * 4), byteLength) - start);
      this.crc.update(bytes);
      this.output(bytes, start);
      written += words;
      if (written < count) {
        this.words.fill(0);
      }
    }
    // The buffer was passed on completely if more words were flushed than it holds
    const kept = Math.max(0, BUFFER_WORDS + 2 - count);
    this.words.copyWithin(0, BUFFER_WORDS + 2 - kept);
    this.words.fill(0, kept);
    this.word += count;
  }
}
