import { basename } from 'node:path';
import { writeAtomically } from '../dataset/files';
import type { ICommandContext } from './command';
import { findIndexFile, isUrl, openDocument } from './sources';

/**
 * Write chunks to a file via a temporary file, so that it only exists once it is complete,
 * or to standard output for `-`.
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
  await writeAtomically(output, chunks);
}

/**
 * Generate the index of an HDT file or a URL of one, and write it to a file.
 * @param location The HDT file or URL.
 * @param output The index file.
 * @param memoryBudget The approximate maximum number of bytes for sorting.
 */
export async function writeIndex(location: string, output: string, memoryBudget?: number): Promise<void> {
  const document = await openDocument(location, { noIndex: true });
  try {
    await document.generateIndexFile(output, { memoryBudget });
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
  const document = await openDocument(location, { index, noIndexGeneration: true });
  try {
    await writeAtomically(output, [ await document.serializeRanks() ]);
    if (!await document.getIndex()) {
      return [ output ];
    }
    await writeAtomically(indexOutput, [ await document.serializeIndexRanks() ]);
    return [ output, indexOutput ];
  } finally {
    await document.close();
  }
}
