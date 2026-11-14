// This file is excluded from browser builds
/* eslint-disable import/no-nodejs-modules */
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { open, readFile, stat } from 'node:fs/promises';
import type { IByteSource } from './IByteSource';

/* eslint-enable import/no-nodejs-modules */

/**
 * Options for a file byte source.
 */
export interface IByteSourceFileOptions {
  /**
   * If reads should be synchronous, which is faster, but blocks the event loop while reading.
   */
  sync?: boolean;
  /**
   * An open descriptor of the file for synchronous reads, which is closed along with the source.
   */
  descriptor?: number;
}

/**
 * Close a file descriptor.
 */
export function closeDescriptor(descriptor: number): void {
  closeSync(descriptor);
}

/**
 * Close a file handle once it is opened, ignoring failures to open it.
 */
export function closeHandle(handle: Promise<FileHandle>): void {
  handle.then(opened => opened.close()).catch(() => {});
}

// Descriptors and handles of sources that are garbage collected without being closed, such as replaced files.
// Node.js only closes handles itself with a warning, since that will become an error.
const descriptors = new FinalizationRegistry<number>(closeDescriptor);
const handles = new FinalizationRegistry<Promise<FileHandle>>(closeHandle);

/**
 * A byte source over a local file in Node.js, using positional reads.
 */
export class ByteSourceFile implements IByteSource {
  public readonly inMemory = false;
  // Larger pages amortize the overhead of reads
  public readonly preferredPageSize = 262_144;
  public readonly readInto?: (offset: number, target: Uint8Array) => number;
  private readonly path: string;
  private handle: Promise<FileHandle> | undefined;
  private descriptor: number | undefined;
  private size: number | undefined;

  public constructor(path: string, options: IByteSourceFileOptions = {}) {
    this.path = path;
    if (options.sync) {
      this.readInto = (offset, target) => this.readFromDescriptor(offset, target);
    }
    if (options.descriptor !== undefined) {
      this.descriptor = options.descriptor;
      descriptors.register(this, this.descriptor, this);
    }
  }

  protected readFromDescriptor(offset: number, target: Uint8Array): number {
    if (this.descriptor === undefined) {
      this.descriptor = openSync(this.path, 'r');
      descriptors.register(this, this.descriptor, this);
    }
    let read = 0;
    while (read < target.length) {
      const bytesRead = readSync(this.descriptor, target, read, target.length - read, offset + read);
      if (bytesRead === 0) {
        break;
      }
      read += bytesRead;
    }
    return read;
  }

  protected getHandle(): Promise<FileHandle> {
    if (!this.handle) {
      this.handle = open(this.path, 'r');
      handles.register(this, this.handle, this);
    }
    return this.handle;
  }

  public async getSize(): Promise<number> {
    if (this.size === undefined) {
      if (this.readInto) {
        this.readInto(0, new Uint8Array(0));
        this.size = fstatSync(this.descriptor!).size;
      } else {
        this.size = (await (await this.getHandle()).stat()).size;
      }
    }
    return this.size;
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    if (this.readInto) {
      const buffer = new Uint8Array(length);
      return buffer.subarray(0, this.readInto(offset, buffer));
    }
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
    if (this.descriptor !== undefined) {
      descriptors.unregister(this);
      closeDescriptor(this.descriptor);
      this.descriptor = undefined;
    }
    if (this.handle) {
      handles.unregister(this);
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
