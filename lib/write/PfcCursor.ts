import type { PfcSection } from '../dictionary/PfcSection';
import { PinSet } from '../io/PageCache';

// Number of blocks that are loaded at once
const BLOCKS_PER_LOAD = 256;

/**
 * Reads the strings of a dictionary section one after the other, as UTF-8 bytes.
 */
export class PfcCursor {
  /**
   * The 1-based id of the current string, or 0 before the first one.
   */
  public id = 0;
  /**
   * The current string, which is overwritten by the next one.
   */
  public bytes: Uint8Array = new Uint8Array(0);
  private readonly section: PfcSection;
  private buffer = new Uint8Array(256);
  private data: Uint8Array = new Uint8Array(0);
  private position = 0;
  private loadedEnd = 0;
  private pins = new PinSet();

  public constructor(section: PfcSection) {
    this.section = section;
  }

  /**
   * Move to the next string.
   * @return If there is one, or a promise for that if data must be loaded first.
   */
  public next(): boolean | Promise<boolean> {
    const section = this.section;
    if (this.id >= section.numStrings) {
      this.close();
      return false;
    }
    const index = this.id % section.blockSize;
    if (index === 0) {
      const block = this.id / section.blockSize;
      if (block >= this.loadedEnd) {
        const loading = this.load(block);
        if (loading) {
          return loading.then(() => this.next());
        }
      }
      this.data = section.text.bytes(section.blocks.get(block), section.blocks.get(block + 1));
      this.position = 0;
      this.append(0);
    } else {
      // Inline VByte decoding of the shared prefix length
      const data = this.data;
      let length = 0;
      let multiplier = 1;
      for (;;) {
        const byte = data[this.position++];
        length += (byte & 0x7F) * multiplier;
        if (byte & 0x80) {
          break;
        }
        multiplier *= 128;
      }
      this.append(length);
    }
    this.id++;
    return true;
  }

  /**
   * Release loaded data.
   */
  public close(): void {
    this.pins.release();
  }

  /**
   * Load blocks from the given one onwards.
   */
  protected load(block: number): Promise<void> | undefined {
    this.pins.release();
    this.pins = new PinSet();
    const end = Math.min(this.section.numBlocks, block + BLOCKS_PER_LOAD);
    this.loadedEnd = end;
    const blocks: number[] = [];
    for (let i = block; i < end; i++) {
      blocks.push(i);
    }
    return this.section.ensureBlocks(blocks, this.pins);
  }

  /**
   * Append the null-terminated suffix at the position to the shared prefix of the given length.
   */
  protected append(prefix: number): void {
    const data = this.data;
    const end = data.indexOf(0, this.position);
    if (end < 0) {
      throw new Error(`Invalid dictionary block ${Math.floor((this.id - 1) / this.section.blockSize) + 1}`);
    }
    const length = prefix + end - this.position;
    if (length > this.buffer.length) {
      const buffer = new Uint8Array(length * 2);
      buffer.set(this.buffer.subarray(0, prefix));
      this.buffer = buffer;
    }
    this.buffer.set(data.subarray(this.position, end), prefix);
    this.bytes = this.buffer.subarray(0, length);
    this.position = end + 1;
  }
}

/**
 * Compare two byte strings.
 * @return Negative, zero, or positive.
 */
export function compareBytes(left: Uint8Array, right: Uint8Array): number {
  const length = Math.min(left.length, right.length);
  for (let i = 0; i < length; i++) {
    if (left[i] !== right[i]) {
      return left[i] - right[i];
    }
  }
  return left.length - right.length;
}
