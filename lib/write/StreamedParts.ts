import { dataLengthOf, serializeBitmapHeader } from '../structure/Bitmap';
import { serializeLogArrayHeader } from '../structure/LogArray';
import { BitStream } from './BitStream';
import type { ITemporaryFile } from './ChunkStorage';

/**
 * A serialized part of an HDT file, of which the length is known, and the bytes are read once they are written.
 */
export interface IHdtPart {
  length: number;
  /**
   * The bytes of the part, which are read at most once, since parts in temporary files are removed once read.
   */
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
