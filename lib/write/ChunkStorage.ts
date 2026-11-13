import type { IHdtDocumentOptions } from '../HdtDocument';
import { HdtDocument } from '../HdtDocument';

/**
 * Stores HDT files that are written in parts, until they are merged.
 */
export interface IChunkStorage {
  /**
   * Store the bytes of an HDT file.
   */
  store: (bytes: AsyncIterable<Uint8Array>) => Promise<IStoredChunk>;
  /**
   * Release all resources, after which no chunks remain.
   */
  close: () => Promise<void>;
}

/**
 * A stored HDT file.
 */
export interface IStoredChunk {
  /**
   * Open the HDT file.
   */
  open: (options: IHdtDocumentOptions) => Promise<HdtDocument>;
  /**
   * Remove the HDT file.
   */
  remove: () => Promise<void>;
}

/**
 * Stores HDT files in memory, as Blobs.
 */
export class ChunkStorageMemory implements IChunkStorage {
  public async store(bytes: AsyncIterable<Uint8Array>): Promise<IStoredChunk> {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for await (const part of bytes) {
      // Copies, since parts may refer to memory that is reused
      parts.push(new Uint8Array(part));
    }
    let blob: Blob | undefined = new Blob(parts);
    return {
      open: options => HdtDocument.fromBlob(blob!, options),
      remove: async() => {
        blob = undefined;
      },
    };
  }

  public async close(): Promise<void> {
    // Blobs are released once they are no longer referenced
  }
}
