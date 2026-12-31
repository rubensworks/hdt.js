// This file is excluded from browser builds
// eslint-disable-next-line import/no-nodejs-modules
import { stat } from 'node:fs/promises';

// eslint-disable-next-line import/no-nodejs-modules
import { join } from 'node:path';
import { DEFAULT_CACHE_SIZE, HdtDocument } from '../HdtDocument';
import { writeIndexSteps } from '../triples/IndexWriter';
import { TripleDeletions } from '../triples/TripleDeletions';
import { TriplesIndex } from '../triples/TriplesIndex';
import { runSteps } from '../util/Steps';
import { catHdt } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { writeDurably, writeDurablyAt } from './files';
import type { IDatasetSegment } from './HdtDataset';

/**
 * Segments of a dataset to merge into a new segment.
 */
export interface IMergeTask {
  directory: string;
  inputs: { file: string; deletions: Float64Array }[];
  /**
   * The name of the merged file.
   */
  output: string;
  /**
   * The number of live triples of the inputs, which are different triples.
   */
  triples: number;
  /**
   * Merged segments of at least this many triples get an index file.
   */
  indexThreshold: number;
  /**
   * Merged segments and indexes that would take more bytes of memory are built via temporary files and on disk.
   */
  memoryLimit: number;
  /**
   * The directory of temporary files.
   */
  temporaryDirectory: string;
}

/**
 * Merge segments of a dataset into a new HDT file without their deleted triples,
 * with an index if it is large enough, which are synchronized to disk.
 * This runs in a worker thread, so it only uses files and the given positions of deleted triples.
 * @return The merged segment.
 */
export async function mergeSegmentFiles(task: IMergeTask): Promise<IDatasetSegment> {
  const documents: HdtDocument[] = [];
  let storage: ChunkStorageFile | undefined;
  try {
    const views: HdtDocument[] = [];
    for (const input of task.inputs) {
      // Inputs are read once, and merges have a memory limit
      const document = await HdtDocument.fromFile(join(task.directory, input.file), {
        index: false,
        cacheSize: DEFAULT_CACHE_SIZE,
      });
      documents.push(document);
      views.push(document.withDeletions(await TripleDeletions.create(document.triples, input.deletions)));
    }
    if (await mergeExceeds(task.directory, task.inputs.map(input => input.file), task.memoryLimit)) {
      storage = new ChunkStorageFile(task.temporaryDirectory);
    }
    const path = join(task.directory, task.output);
    await writeDurably(path, catHdt(views, { storage }));
    const segment: IDatasetSegment = { file: task.output, triples: task.triples, deletions: [], deleted: 0 };
    if (task.triples >= task.indexThreshold) {
      const merged = await HdtDocument.fromFile(path, { index: false, cacheSize: DEFAULT_CACHE_SIZE });
      documents.push(merged);
      segment.index = `${task.output}.index.v1-1`;
      await writeSegmentIndex(merged, join(task.directory, segment.index), task.memoryLimit);
    }
    return segment;
  } finally {
    await Promise.all(documents.map(document => document.close()));
    await storage?.close();
  }
}

/**
 * If merging segment files in memory would take more than the given number of bytes,
 * for which their sizes are an upper bound of the size of the merged file.
 * @param directory The directory of the files.
 * @param files The names of the files.
 * @param memoryLimit The maximum number of bytes of memory.
 */
export async function mergeExceeds(directory: string, files: string[], memoryLimit: number): Promise<boolean> {
  let bytes = 0;
  for (const file of files) {
    bytes += (await stat(join(directory, file))).size;
  }
  return bytes > memoryLimit;
}

/**
 * Write the index file of a segment, which is generated on disk if generating it in memory would take too much.
 * @param document The document of the segment.
 * @param path The path of the index file, which may not exist.
 * @param memoryLimit The maximum number of bytes of memory for generating it in memory.
 */
export async function writeSegmentIndex(document: HdtDocument, path: string, memoryLimit: number): Promise<void> {
  if (TriplesIndex.estimateGenerationBytes(document.triples, document.dictionary.numObjects) > memoryLimit) {
    await writeDurablyAt(path, async(write) => {
      await runSteps(writeIndexSteps(document.triples, write));
    });
  } else {
    await writeDurably(path, document.serializeIndex());
  }
}
