// Merges segments of a dataset in a worker thread, for HdtDataset. This file is excluded from browser builds.
// eslint-disable-next-line import/no-nodejs-modules
import { parentPort, workerData } from 'node:worker_threads';
import type { IMergeTask } from './mergeSegmentFiles';
import { mergeSegmentFiles } from './mergeSegmentFiles';

mergeSegmentFiles(<IMergeTask> workerData).then(
  segment => parentPort!.postMessage({ segment }),
  (error: NodeJS.ErrnoException) => parentPort!.postMessage({ error: { message: error.message, code: error.code }}),
);
