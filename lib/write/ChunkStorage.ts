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
   * Create a temporary file for parts of HDT files, if supported.
   */
  createFile?: () => Promise<ITemporaryFile>;
  /**
   * Release all resources, after which no chunks remain.
   */
  close: () => Promise<void>;
}

/**
 * A temporary file to which bytes are appended, and which is read once it is complete.
 */
export interface ITemporaryFile {
  /**
   * Append bytes, which may be reused afterwards.
   */
  append: (bytes: Uint8Array) => void;
  /**
   * Read the appended bytes, in chunks that are not reused.
   */
  read: () => AsyncIterable<Uint8Array> | Iterable<Uint8Array>;
  /**
   * Remove the file.
   */
  remove: () => Promise<void>;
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

  public async createFile(): Promise<ITemporaryFile> {
    let parts: Uint8Array[] = [];
    return {
      append: bytes => parts.push(new Uint8Array(bytes)),
      read: () => parts,
      remove: async() => {
        parts = [];
      },
    };
  }

  public async close(): Promise<void> {
    // Blobs are released once they are no longer referenced
  }
}
