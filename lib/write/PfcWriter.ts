import { PFC_TYPE } from '../dictionary/PfcSection';
import { PageCache } from '../io/PageCache';
import { LogArray } from '../structure/LogArray';
import { bitsFor } from '../util/Bits';
import { splitBytes } from '../util/Chunks';
import { crc32cBytes, crc8 } from '../util/Crc';
import { encodeVByte } from '../util/VByte';

const BLOCK_SIZE = 16;

/**
 * Writes a dictionary section with Plain Front Coding from strings as UTF-8 bytes, which must be added in order.
 */
export class PfcWriter {
  public numStrings = 0;
  /**
   * The number of bytes of all strings.
   */
  public sizeStrings = 0;
  private text = new Uint8Array(1_024);
  private length = 0;
  private offsets = new Float64Array(64);
  private previous = new Uint8Array(256);
  private previousLength = 0;
  private readonly prefix: number[] = [];

  /**
   * Add the next string, which may be modified afterwards.
   */
  public add(bytes: Uint8Array): void {
    const index = this.numStrings++;
    this.sizeStrings += bytes.length;
    // At most 8 bytes for the VByte of the shared prefix length, and a null terminator
    if (this.length + bytes.length + 9 > this.text.length) {
      const grown = new Uint8Array((this.length + bytes.length + 9) * 2);
      grown.set(this.text.subarray(0, this.length));
      this.text = grown;
    }
    const text = this.text;
    if (index % BLOCK_SIZE === 0) {
      const block = index / BLOCK_SIZE;
      if (block === this.offsets.length) {
        const offsets = new Float64Array(block * 2);
        offsets.set(this.offsets);
        this.offsets = offsets;
      }
      this.offsets[block] = this.length;
      text.set(bytes, this.length);
      this.length += bytes.length;
    } else {
      const previous = this.previous;
      let shared = 0;
      const max = Math.min(this.previousLength, bytes.length);
      while (shared < max && previous[shared] === bytes[shared]) {
        shared++;
      }
      this.prefix.length = 0;
      encodeVByte(shared, this.prefix);
      for (const byte of this.prefix) {
        text[this.length++] = byte;
      }
      text.set(bytes.subarray(shared), this.length);
      this.length += bytes.length - shared;
    }
    text[this.length++] = 0;
    if (bytes.length > this.previous.length) {
      this.previous = new Uint8Array(bytes.length * 2);
    }
    this.previous.set(bytes);
    this.previousLength = bytes.length;
  }

  /**
   * Serialize the section.
   */
  public async serialize(): Promise<Uint8Array[]> {
    const numBlocks = Math.ceil(this.numStrings / BLOCK_SIZE);
    const offsets = new Float64Array(numBlocks + 1);
    offsets.set(this.offsets.subarray(0, numBlocks));
    offsets[numBlocks] = this.length;
    const text = this.text.subarray(0, this.length);
    const header = [ PFC_TYPE ];
    encodeVByte(this.numStrings, header);
    encodeVByte(this.length, header);
    encodeVByte(BLOCK_SIZE, header);
    header.push(crc8(new Uint8Array(header), 0, header.length));
    const blocks = LogArray.fromValues(offsets, bitsFor(this.length), new PageCache(Number.POSITIVE_INFINITY));
    return [ new Uint8Array(header), ...await blocks.serialize(), ...splitBytes(text), crc32cBytes(text) ];
  }
}
