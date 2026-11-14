import { PFC_TYPE } from '../dictionary/PfcSection';
import { PageCache } from '../io/PageCache';
import { LogArray, serializeLogArrayHeader } from '../structure/LogArray';
import { bitsFor } from '../util/Bits';
import { splitBytes } from '../util/Chunks';
import { Crc32c, crc32cBytes, crc8 } from '../util/Crc';
import { encodeVByte } from '../util/VByte';
import { BitStream } from './BitStream';
import type { ITemporaryFile } from './ChunkStorage';
import type { IHdtPart } from './StreamedParts';
import { memoryPart } from './StreamedParts';

const BLOCK_SIZE = 16;
// Number of bytes of strings, and of block offsets, that are collected before they are appended to temporary files
const FLUSH_SIZE = 1_048_576;

/**
 * Temporary files for the strings and block offsets of a section, so that they are not kept in memory.
 */
export interface IPfcFiles {
  text: ITemporaryFile;
  offsets: ITemporaryFile;
}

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
  private readonly files: IPfcFiles | undefined;
  // The number of bytes of strings and of block offsets that were appended to the files
  private flushedText = 0;
  private flushedBlocks = 0;
  private readonly textCrc = new Crc32c();
  private readonly flushSize: number;

  /**
   * @param files Temporary files for the strings and block offsets, or undefined to keep them in memory.
   * @param flushSize The number of bytes of strings and of block offsets that are collected before appending them.
   */
  public constructor(files?: IPfcFiles, flushSize = FLUSH_SIZE) {
    this.files = files;
    this.flushSize = flushSize;
  }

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
      if (block - this.flushedBlocks === this.offsets.length) {
        const offsets = new Float64Array(this.offsets.length * 2);
        offsets.set(this.offsets);
        this.offsets = offsets;
      }
      if (this.files && block - this.flushedBlocks === this.flushSize / 8) {
        this.flushOffsets(block);
      }
      this.offsets[block - this.flushedBlocks] = this.flushedText + this.length;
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
    if (this.files && this.length >= this.flushSize) {
      this.flushText();
    }
  }

  private flushText(): void {
    const text = this.text.subarray(0, this.length);
    this.textCrc.update(text);
    this.files!.text.append(text);
    this.flushedText += this.length;
    this.length = 0;
  }

  private flushOffsets(block: number): void {
    const offsets = this.offsets.subarray(0, block - this.flushedBlocks);
    this.files!.offsets.append(new Uint8Array(offsets.buffer, offsets.byteOffset, offsets.byteLength));
    this.flushedBlocks = block;
  }

  /**
   * Serialize the section.
   */
  public async serialize(): Promise<IHdtPart> {
    if (this.files) {
      return this.serializeFiles(this.files);
    }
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
    return memoryPart([ new Uint8Array(header), ...await blocks.serialize(), ...splitBytes(text), crc32cBytes(text) ]);
  }

  /**
   * Serialize the section of which strings and block offsets were appended to files.
   */
  private serializeFiles(files: IPfcFiles): IHdtPart {
    this.flushText();
    const numBlocks = Math.ceil(this.numStrings / BLOCK_SIZE);
    const length = this.flushedText;
    const remaining = this.offsets.slice(0, numBlocks - this.flushedBlocks);
    const header = [ PFC_TYPE ];
    encodeVByte(this.numStrings, header);
    encodeVByte(length, header);
    encodeVByte(BLOCK_SIZE, header);
    header.push(crc8(new Uint8Array(header), 0, header.length));
    const bits = bitsFor(length);
    const blocksHeader = serializeLogArrayHeader(bits, numBlocks + 1);
    const blocksLength = Math.ceil((bits * (numBlocks + 1)) / 8);
    const textCrc = this.textCrc.bytes();
    return {
      length: header.length + blocksHeader.length + blocksLength + 4 + length + 4,
      async* chunks() {
        yield new Uint8Array(header);
        yield blocksHeader;
        // Block offsets are packed into the bits of the length of all strings
        let packed: Uint8Array[] = [];
        const stream = new BitStream(bytes => packed.push(new Uint8Array(bytes)));
        for await (const chunk of files.offsets.read()) {
          for (const offset of new Float64Array(chunk.buffer, chunk.byteOffset, chunk.byteLength / 8)) {
            stream.push(offset, bits);
          }
          yield* packed;
          packed = [];
        }
        for (const offset of remaining) {
          stream.push(offset, bits);
        }
        stream.push(length, bits);
        const crc = stream.finish(blocksLength);
        yield* packed;
        yield crc;
        yield* files.text.read();
        yield textCrc;
      },
    };
  }
}
