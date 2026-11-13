// This file is excluded from browser builds
/* eslint-disable import/no-nodejs-modules */
import type { FileHandle } from 'node:fs/promises';
import { open, readFile, stat } from 'node:fs/promises';
import type { IByteSource } from './IByteSource';

/* eslint-enable import/no-nodejs-modules */

/**
 * A byte source over a local file in Node.js, using positional reads.
 */
export class ByteSourceFile implements IByteSource {
  public readonly inMemory = false;
  // Larger pages amortize the overhead of reads
  public readonly preferredPageSize = 262_144;
  private readonly path: string;
  private handle: Promise<FileHandle> | undefined;
  private size: number | undefined;

  public constructor(path: string) {
    this.path = path;
  }

  protected getHandle(): Promise<FileHandle> {
    if (!this.handle) {
      this.handle = open(this.path, 'r');
    }
    return this.handle;
  }

  public async getSize(): Promise<number> {
    if (this.size === undefined) {
      this.size = (await (await this.getHandle()).stat()).size;
    }
    return this.size;
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    const buffer = new Uint8Array(length);
    const handle = await this.getHandle();
    let read = 0;
    while (read < length) {
      const { bytesRead } = await handle.read(buffer, read, length - read, offset + read);
      if (bytesRead === 0) {
        break;
      }
      read += bytesRead;
    }
    return read < length ? buffer.subarray(0, read) : buffer;
  }

  public async close(): Promise<void> {
    if (this.handle) {
      const handle = this.handle;
      this.handle = undefined;
      await (await handle).close();
    }
  }
}

/**
 * Check if the given file exists.
 */
export async function fileExists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/**
 * Read a complete file into memory.
 */
export async function readFileToBuffer(path: string): Promise<Uint8Array> {
  return new Uint8Array(await readFile(path));
}
