import { dataLengthOf, serializeBitmapHeader } from '../structure/Bitmap';
import { serializeLogArrayHeader } from '../structure/LogArray';
import { BitStream } from './BitStream';
import type { ITemporaryFile } from './ChunkStorage';

/**
 * A serialized part of an HDT file, of which the length is known, and the bytes are read once they are written.
 */
export interface IHdtPart {
  length: number;
  chunks: () => AsyncIterable<Uint8Array> | Iterable<Uint8Array>;
}

/**
 * A part of which the bytes are in memory.
 */
export function memoryPart(chunks: Uint8Array[]): IHdtPart {
  return { length: chunks.reduce((sum, chunk) => sum + chunk.length, 0), chunks: () => chunks };
}

/**
 * A part that consists of a header, the bytes of a temporary file, and a CRC.
 */
function filePart(header: Uint8Array, file: ITemporaryFile, byteLength: number, crc: Uint8Array): IHdtPart {
  return {
    length: header.length + byteLength + crc.length,
    async* chunks() {
      yield header;
      yield* file.read();
      yield crc;
    },
  };
}

/**
 * A log array of which values are appended to a temporary file.
 */
export class LogArrayStream {
  public readonly bits: number;
  public length = 0;
  private readonly file: ITemporaryFile;
  private readonly stream: BitStream;

  public constructor(bits: number, file: ITemporaryFile) {
    this.bits = bits;
    this.file = file;
    this.stream = new BitStream(bytes => file.append(bytes));
  }

  public push(value: number): void {
    this.stream.push(value, this.bits);
    this.length++;
  }

  /**
   * Finish the log array, after which no values can be appended.
   */
  public part(): IHdtPart {
    const byteLength = Math.ceil((this.bits * this.length) / 8);
    const crc = this.stream.finish(byteLength);
    return filePart(serializeLogArrayHeader(this.bits, this.length), this.file, byteLength, crc);
  }

  /**
   * Copy the values into a log array with fewer bits per value, of which values are appended to the given file.
   */
  public async copy(bits: number, file: ITemporaryFile): Promise<LogArrayStream> {
    const copy = new LogArrayStream(bits, file);
    const byteLength = Math.ceil((this.bits * this.length) / 8);
    this.stream.finish(byteLength);
    // The bytes of values that continue in the next chunk
    let carry = new Uint8Array(0);
    let bit = 0;
    for await (const chunk of this.file.read()) {
      const bytes = new Uint8Array(carry.length + chunk.length);
      bytes.set(carry);
      bytes.set(chunk, carry.length);
      const end = bytes.length * 8;
      while (copy.length < this.length && bit + this.bits <= end) {
        copy.push(readBits(bytes, bit, this.bits));
        bit += this.bits;
      }
      const first = Math.floor(bit / 8);
      carry = bytes.slice(first);
      bit -= first * 8;
    }
    return copy;
  }
}

/**
 * Read a little-endian value of the given number of bits at the given bit position.
 */
function readBits(bytes: Uint8Array, bit: number, bits: number): number {
  let value = 0;
  let factor = 1;
  for (let read = 0; read < bits;) {
    const position = bit + read;
    const shift = position % 8;
    const count = Math.min(8 - shift, bits - read);
    value += ((bytes[(position - shift) / 8] >>> shift) & ((1 << count) - 1)) * factor;
    factor *= 2 ** count;
    read += count;
  }
  return value;
}

/**
 * A bitmap of which bits are set in increasing order, and written to a temporary file.
 */
export class BitmapStream {
  private readonly file: ITemporaryFile;
  private readonly stream: BitStream;

  public constructor(file: ITemporaryFile) {
    this.file = file;
    this.stream = new BitStream(bytes => file.append(bytes));
  }

  public set(position: number): void {
    this.stream.setBit(position);
  }

  /**
   * Finish the bitmap with the given number of bits, after which no bits can be set.
   */
  public part(bits: number): IHdtPart {
    const byteLength = dataLengthOf(bits);
    const crc = this.stream.finish(byteLength);
    return filePart(serializeBitmapHeader(bits), this.file, byteLength, crc);
  }
}
