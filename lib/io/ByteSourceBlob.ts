import type { IByteSource } from './IByteSource';

/**
 * A byte source over a Blob, such as a File picked in a browser.
 * Only the requested slices are read.
 */
export class ByteSourceBlob implements IByteSource {
  public readonly inMemory = false;
  public readonly preferredPageSize = 262_144;
  private readonly blob: Blob;

  public constructor(blob: Blob) {
    this.blob = blob;
  }

  public async getSize(): Promise<number> {
    return this.blob.size;
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    return new Uint8Array(await this.blob.slice(offset, offset + length).arrayBuffer());
  }

  public async close(): Promise<void> {
    // Nothing to release
  }
}
