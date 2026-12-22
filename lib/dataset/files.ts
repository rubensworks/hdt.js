// This file is excluded from browser builds
// eslint-disable-next-line import/no-nodejs-modules
import { randomBytes } from 'node:crypto';

// eslint-disable-next-line import/no-nodejs-modules
import { closeSync, fsyncSync, openSync, writeSync } from 'node:fs';

// eslint-disable-next-line import/no-nodejs-modules
import { open, rename, rm } from 'node:fs/promises';

// eslint-disable-next-line import/no-nodejs-modules
import { totalmem } from 'node:os';
import type { PositionalWrite } from '../triples/IndexWriter';

/**
 * Write a new file, and synchronize it to disk.
 */
export async function writeDurably(
  path: string,
  chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
): Promise<void> {
  const handle = await open(path, 'wx');
  try {
    for await (const chunk of chunks) {
      for (let written = 0; written < chunk.length;) {
        written += (await handle.write(chunk, written)).bytesWritten;
      }
    }
    await handle.sync();
  } catch (error: unknown) {
    await handle.close();
    await rm(path, { force: true });
    throw error;
  }
  await handle.close();
}

/**
 * Write a file via a temporary file, so that it only exists once it is complete.
 */
export async function writeAtomically(
  path: string,
  chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
): Promise<void> {
  const temporary = `${path}.tmp-${randomBytes(6).toString('hex')}`;
  await writeDurably(temporary, chunks);
  try {
    await rename(temporary, path);
  } catch (error: unknown) {
    await rm(temporary, { force: true });
    throw error;
  }
}

/**
 * Write a new file at given positions, and synchronize it to disk, removing it if writing fails.
 * @param path The path of the file, which may not exist.
 * @param run Writes the file with the given function, which writes bytes at a position.
 */
export async function writeDurablyAt(path: string, run: (write: PositionalWrite) => Promise<void>): Promise<void> {
  const descriptor = openSync(path, 'wx');
  try {
    await run((bytes, position) => {
      for (let written = 0; written < bytes.length;) {
        written += writeSync(descriptor, bytes, written, bytes.length - written, position + written);
      }
    });
    fsyncSync(descriptor);
  } catch (error: unknown) {
    closeSync(descriptor);
    await rm(path, { force: true });
    throw error;
  }
  closeSync(descriptor);
}

/**
 * Write a new file at given positions, via a temporary file, so that it only exists once it is complete.
 * @param path The path of the file.
 * @param run Writes the file with the given function, which writes bytes at a position.
 */
export async function writeAtomicallyAt(path: string, run: (write: PositionalWrite) => Promise<void>): Promise<void> {
  const temporary = `${path}.tmp-${randomBytes(6).toString('hex')}`;
  await writeDurablyAt(temporary, run);
  try {
    await rename(temporary, path);
  } catch (error: unknown) {
    await rm(temporary, { force: true });
    throw error;
  }
}

/**
 * The number of bytes of memory available to the process,
 * which is less than that of the system if the process is limited, as in containers.
 */
export function totalMemory(): number {
  const system = totalmem();
  // 0 without a limit, and more than the system for some unlimited cgroups
  const constrained = process.constrainedMemory();
  return constrained > 0 ? Math.min(system, constrained) : system;
}
