/* eslint-disable import/no-nodejs-modules */
import { closeSync, openSync, readSync, writeSync } from 'node:fs';
import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getHeapStatistics } from 'node:v8';
import { HdtDocument } from '../HdtDocument';
import type { IChunkStorage, IStoredChunk, ITemporaryFile } from './ChunkStorage';

// Number of bytes that are read at once from temporary files
const READ_SIZE = 1_048_576;

/* eslint-enable import/no-nodejs-modules */

/**
 * Stores HDT files as temporary files, in Node.js.
 */
export class ChunkStorageFile implements IChunkStorage {
  private readonly parent: string;
  private directory: Promise<string> | undefined;
  private count = 0;

  /**
   * @param parent The directory in which a temporary directory is created. Defaults to the one of the system.
   */
  public constructor(parent = tmpdir()) {
    this.parent = parent;
  }

  public async store(bytes: AsyncIterable<Uint8Array>): Promise<IStoredChunk> {
    this.directory ??= mkdtemp(join(this.parent, 'hdt-js-'));
    const path = join(await this.directory, `${this.count++}.hdt`);
    const file = await open(path, 'w');
    try {
      for await (const part of bytes) {
        await file.write(part);
      }
    } finally {
      await file.close();
    }
    return {
      open: options => HdtDocument.fromFile(path, options),
      remove: () => rm(path, { force: true }),
    };
  }

  public async createFile(): Promise<ITemporaryFile> {
    this.directory ??= mkdtemp(join(this.parent, 'hdt-js-'));
    const path = join(await this.directory, `${this.count++}.part`);
    const descriptor = openSync(path, 'w+');
    let size = 0;
    return {
      append(bytes) {
        for (let written = 0; written < bytes.length;) {
          written += writeSync(descriptor, bytes, written, bytes.length - written, size + written);
        }
        size += bytes.length;
      },
      * read() {
        for (let position = 0; position < size;) {
          const chunk = new Uint8Array(Math.min(READ_SIZE, size - position));
          for (let read = 0; read < chunk.length;) {
            read += readSync(descriptor, chunk, read, chunk.length - read, position + read);
          }
          position += chunk.length;
          yield chunk;
        }
      },
      async remove() {
        closeSync(descriptor);
        await rm(path, { force: true });
      },
    };
  }

  public async close(): Promise<void> {
    if (this.directory) {
      await rm(await this.directory, { recursive: true, force: true });
      this.directory = undefined;
    }
  }
}

/**
 * The maximum size of the JavaScript heap in bytes.
 */
export function heapSizeLimit(): number {
  return getHeapStatistics().heap_size_limit;
}
