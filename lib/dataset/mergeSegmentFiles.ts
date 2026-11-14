// This file is excluded from browser builds
// eslint-disable-next-line import/no-nodejs-modules
import { join } from 'node:path';
import { HdtDocument } from '../HdtDocument';
import { TripleDeletions } from '../triples/TripleDeletions';
import { catHdt } from '../write/catHdt';
import { writeDurably } from './files';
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
}

/**
 * Merge segments of a dataset into a new HDT file without their deleted triples,
 * with an index if it is large enough, which are synchronized to disk.
 * This runs in a worker thread, so it only uses files and the given positions of deleted triples.
 * @return The merged segment.
 */
export async function mergeSegmentFiles(task: IMergeTask): Promise<IDatasetSegment> {
  const documents: HdtDocument[] = [];
  try {
    const views: HdtDocument[] = [];
    for (const input of task.inputs) {
      const document = await HdtDocument.fromFile(join(task.directory, input.file), { index: false });
      documents.push(document);
      views.push(document.withDeletions(await TripleDeletions.create(document.triples, input.deletions)));
    }
    const path = join(task.directory, task.output);
    await writeDurably(path, catHdt(views));
    const segment: IDatasetSegment = { file: task.output, triples: task.triples, deletions: [], deleted: 0 };
    if (task.triples >= task.indexThreshold) {
      const merged = await HdtDocument.fromFile(path, { index: false });
      documents.push(merged);
      segment.index = `${task.output}.index.v1-1`;
      await writeDurably(join(task.directory, segment.index), merged.serializeIndex());
    }
    return segment;
  } finally {
    await Promise.all(documents.map(document => document.close()));
  }
}
