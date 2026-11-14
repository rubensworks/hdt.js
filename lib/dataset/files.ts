// This file is excluded from browser builds
// eslint-disable-next-line import/no-nodejs-modules
import { open, rm } from 'node:fs/promises';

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
