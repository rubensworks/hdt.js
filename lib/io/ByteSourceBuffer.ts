import type { IByteSource } from './IByteSource';

/**
 * A byte source over an in-memory buffer.
 */
export class ByteSourceBuffer implements IByteSource {
  public readonly inMemory = true;
  private readonly buffer: Uint8Array;

  public constructor(buffer: Uint8Array) {
    this.buffer = buffer;
  }

  public async getSize(): Promise<number> {
    return this.buffer.length;
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    return this.buffer.subarray(offset, offset + length);
  }

  public async close(): Promise<void> {
    // Nothing to release
  }
}
