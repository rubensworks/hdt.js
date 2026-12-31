import { createReadStream } from 'node:fs';
import { mkdtemp, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { writeAtomically } from '../dataset/files';
import type { ICommandContext } from './command';
import { CliError } from './errors';
import { findIndexFile, isUrl, openDocument } from './sources';

/**
 * A file to write, as resolved by `outputFile`.
 */
export interface IOutputFile {
  /**
   * The path, which is the target of symbolic links.
   */
  path: string;
  /**
   * If it is a regular file or does not exist yet, which is written via a temporary file,
   * rather than another existing file, such as a device or a named pipe, which a rename would replace.
   */
  regular: boolean;
}

/**
 * Resolve where a file is written.
 */
export async function outputFile(path: string): Promise<IOutputFile> {
  let real: string;
  try {
    real = await realpath(path);
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code !== 'ENOENT') {
      throw error;
    }
    return { path, regular: true };
  }
  return { path: real, regular: (await stat(real)).isFile() };
}

/**
 * Write chunks to a regular file via a temporary file, so that it only exists once it is complete,
 * and directly to other files, such as /dev/null.
 */
async function writeFileOutput(path: string, chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>): Promise<void> {
  const file = await outputFile(path);
  await (file.regular ? writeAtomically(file.path, chunks) : writeFile(file.path, chunks));
}

/**
 * Write chunks to a file, as `writeFileOutput` does, or to standard output for `-`.
 */
export async function writeOutput(
  context: ICommandContext,
  output: string,
  chunks: AsyncIterable<Uint8Array>,
): Promise<void> {
  if (output === '-') {
    for await (const chunk of chunks) {
      await context.stdout.writeBytes(chunk);
    }
    return;
  }
  await writeFileOutput(output, chunks);
}

/**
 * Generate the index of an HDT file or a URL of one, and write it to a file.
 * @param location The HDT file or URL.
 * @param output The index file.
 * @param memoryBudget The approximate maximum number of bytes for sorting.
 * @param countsOutput The counts file, which is counted while writing the index, if it is written.
 */
export async function writeIndex(
  location: string,
  output: string,
  memoryBudget?: number,
  countsOutput?: string,
): Promise<void> {
  const file = await outputFile(output);
  const document = await openDocument(location, { noIndex: true, noCounts: true, scan: true });
  try {
    if (file.regular) {
      await document.generateIndexFile(file.path, { memoryBudget });
    } else {
      // The index is written at positions, so via a temporary file
      const directory = await mkdtemp(join(tmpdir(), 'hdt-js-'));
      try {
        const temporary = join(directory, 'index');
        await document.generateIndexFile(temporary, { memoryBudget });
        await writeFile(file.path, createReadStream(temporary));
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    }
    if (countsOutput !== undefined) {
      await writeFileOutput(countsOutput, [ await document.serializeCounts() ]);
    }
  } finally {
    await document.close();
  }
}

/**
 * Write the counts file of an HDT file or a URL of one, counted from its index.
 * @param location The HDT file or URL.
 * @param output The counts file.
 * @param index The index file, instead of the one next to the HDT file.
 */
export async function writeCounts(location: string, output: string, index?: string): Promise<void> {
  const document = await openDocument(location, { index, noIndexGeneration: true, noCounts: true, scan: true });
  try {
    if (!await document.getIndex()) {
      throw new CliError(`${location} has no index, which can be written with the index command`);
    }
    await writeFileOutput(output, [ await document.serializeCounts() ]);
  } finally {
    await document.close();
  }
}

/**
 * Options for writing rank directories.
 */
export interface IWriteRanksOptions {
  /**
   * The file of the rank directory of the HDT file.
   */
  output?: string;
  /**
   * The file of the rank directory of the index.
   */
  indexOutput?: string;
  /**
   * The index file, instead of the one next to the HDT file.
   */
  index?: string;
  /**
   * Called with a message when an index, ranks file, or counts file is invalid, instead of failing.
   */
  onWarning?: (message: string) => void;
}

/**
 * Write the rank directories of an HDT file or a URL of one and of its index, if it has one.
 * By default, they are written next to local files, and to the current directory for URLs.
 * @return The written files.
 */
export async function writeRanks(location: string, options: IWriteRanksOptions = {}): Promise<string[]> {
  const remote = isUrl(location);
  // Files of URLs are named after the file in the URL
  const base = remote ? basename(new URL(location).pathname) : location;
  let index = options.index;
  if (index === undefined && !remote) {
    index = await findIndexFile(location);
  }
  const indexOutput = options.indexOutput ?? `${index ?? `${base}.index.v1-1`}.ranks`;
  const output = options.output ?? `${base}.ranks`;
  const document = await openDocument(location, {
    index,
    noIndexGeneration: true,
    onWarning: options.onWarning,
    scan: true,
  });
  try {
    await writeFileOutput(output, [ await document.serializeRanks() ]);
    if (!await document.getIndex()) {
      return [ output ];
    }
    await writeFileOutput(indexOutput, [ await document.serializeIndexRanks() ]);
    return [ output, indexOutput ];
  } finally {
    await document.close();
  }
}
