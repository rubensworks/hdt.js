// This file is excluded from browser builds
/* eslint-disable import/no-nodejs-modules */
import { randomBytes } from 'node:crypto';
import { statSync } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import {
  copyFile,
  link,
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  rm,
  rmdir,
  stat,
  unlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { hostname } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';

/* eslint-enable import/no-nodejs-modules */
import type * as RDF from '@rdfjs/types';
import { BigMap, BigSet } from 'big-collections';
import { TermConverter } from '../dictionary/TermConverter';
import type { IHdtDocumentOptions } from '../HdtDocument';
import { DEFAULT_CACHE_SIZE, HdtDocument } from '../HdtDocument';
import { HdtUnion } from '../HdtUnion';
import { TripleDeletions } from '../triples/TripleDeletions';
import type { QuadSource } from '../write/buildHdt';
import { consumeQuads } from '../write/buildHdt';
import { catHdt, findTripleOf, findTriplePositions } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { serializeHdt } from '../write/serializeHdt';
import { parseDeletions, serializeDeletions } from './DeletionFile';
import { totalMemory, writeDurably } from './files';
import type { IMergeTask } from './mergeSegmentFiles';
import { mergeExceeds, writeSegmentIndex } from './mergeSegmentFiles';

const MANIFEST = /^manifest-(\d+)\.json$/u;
// Files of the dataset, with the generation in which they were written
const DATA_FILE = /^seg-(\d+)-[\da-f]+\.hdt(?:\.index\.v1-1|\.del-(\d+)-[\da-f]+)?$/u;
const TEMPORARY_FILE = /^(?:manifest|LOCK|COMPACTION)\.tmp-[\da-f]+$/u;
// A directory, with one file of the writer that holds it
const LOCK_FILE = 'LOCK';
// Errors of creating a lock directory that exists, also as a lock file of earlier versions
const LOCK_EXISTS = new Set([ 'EEXIST', 'ENOTEMPTY', 'ENOTDIR' ]);
// Errors of accessing a lock that another writer removed or acquired meanwhile
const LOCK_CHANGED = new Set([ 'ENOENT', 'EEXIST', 'ENOTEMPTY', 'ENOTDIR', 'EISDIR' ]);
// Held by the writer that merges all segments, with the files of the segments that it merges
const COMPACTION_FILE = 'COMPACTION';

/**
 * A generation of a dataset, which lists its segments.
 */
export interface IDatasetManifest {
  version: 1;
  generation: number;
  segments: IDatasetSegment[];
}

/**
 * An HDT file of a dataset, of which some triples may be deleted.
 */
export interface IDatasetSegment {
  /**
   * The name of the HDT file.
   */
  file: string;
  /**
   * The name of the index file, if one was written.
   */
  index?: string;
  /**
   * The number of triples in the file.
   */
  triples: number;
  /**
   * The names of the files with positions of deleted triples, in the order in which they were written.
   */
  deletions: string[];
  /**
   * The number of deleted triples.
   */
  deleted: number;
}

/**
 * Options for datasets.
 */
export interface IHdtDatasetOptions {
  /**
   * Options for opening the HDT files of segments.
   */
  document?: Omit<IHdtDocumentOptions, 'index'> & { syncReads?: boolean };
  /**
   * The number of segments of similar size that are merged into one.
   */
  mergeFactor?: number;
  /**
   * Segments with fewer live triples than this are of the smallest size.
   */
  minimumMergeSize?: number;
  /**
   * All segments are merged once the changes since the largest segment,
   * which are the live triples of other segments and the deleted triples of the largest one,
   * exceed this ratio of its live triples.
   */
  compactionRatio?: number;
  /**
   * All segments are merged if there are more than this many.
   */
  maxSegments?: number;
  /**
   * Segments of at least this many triples get an index file, while smaller ones generate one when needed.
   */
  indexThreshold?: number;
  /**
   * Merged segments and index files that would take more than this many bytes of memory to build
   * are built via temporary files and on disk instead, within a bounded amount of memory, which is slower.
   * Defaults to half of the memory available to the process, which respects memory limits of containers.
   */
  memoryLimit?: number;
  /**
   * The directory in which temporary files of merges are written.
   * Defaults to the directory of the dataset, which is on the same disk as its data,
   * while the directory of the system may be in memory.
   * Merges that are interrupted, for example because the process stops, leave a directory `hdt-js-*` there.
   */
  temporaryDirectory?: string;
  /**
   * The number of most recent generations whose files are kept, so that readers that have not caught up yet
   * can still open them.
   */
  keepGenerations?: number;
  /**
   * Files that are not used by kept generations are only removed once they are at least this old, in milliseconds.
   */
  garbageDelay?: number;
  /**
   * How updates of multiple writers, such as processes, are isolated from each other.
   * With `serializable`, an update holds the lock of the dataset while it reads its quads and commits them,
   * so updates of which the quads depend on the dataset, such as SPARQL updates with WHERE clauses,
   * behave as if they ran one after another.
   * With `snapshot`, updates read their quads in parallel, and only retry their commit if another writer
   * committed first, so quads that depend on the dataset may be based on an older generation.
   * Updates of fixed quads, such as `INSERT DATA`, behave as if they ran one after another either way.
   */
  isolation?: 'serializable' | 'snapshot';
  /**
   * The maximum time to wait for the lock of the dataset, in milliseconds.
   */
  lockTimeout?: number;
  /**
   * The maximum number of times that a commit is retried after another writer committed first.
   */
  maxRetries?: number;
  /**
   * If all segments are merged in a worker thread in the background, while queries and updates continue,
   * instead of during the update that requires it, or during `compact`.
   * Triples that updates delete in the meantime are deleted from the merged segment as well.
   * This is worth it for long-running processes with large datasets, of which a merge takes long.
   */
  backgroundCompaction?: boolean;
}

/**
 * A segment that is being merged, as it was when the merge started.
 */
interface ICompactionInput {
  segment: IDatasetSegment;
  document: HdtDocument;
  deletions: TripleDeletions;
}

/**
 * Thrown when a generation is committed by another writer at the same time.
 */
export class ConcurrentCommitError extends Error {
  public constructor(generation: number) {
    super(`Generation ${generation} was committed concurrently`);
    this.name = 'ConcurrentCommitError';
  }
}

/**
 * An updatable RDF dataset in a directory of HDT files, which are never changed once written.
 *
 * Each generation of the dataset is a manifest that lists its segments: HDT files, of which some triples
 * may be deleted by files of deleted positions. Every live triple is in exactly one segment, so the dataset
 * is the union of the segments without their deleted triples.
 * Updates delete triples by writing positions, and insert triples by writing a small new segment,
 * after which they publish the next generation. Segments of similar size are merged once there are enough,
 * and all segments are merged into one once the changes exceed a ratio of the largest segment.
 *
 * Writes are durable once an update resolves: files are synchronized to disk before the manifest that uses them
 * is published, which is done by creating it exclusively, so that concurrent commits of the same generation fail.
 */
export class HdtDataset {
  private static readonly shared = new Map<string, Promise<HdtDataset>>();
  public readonly directory: string;
  private readonly options: Required<Omit<IHdtDatasetOptions, 'document'>> & Pick<IHdtDatasetOptions, 'document'>;
  private manifest: IDatasetManifest = { version: 1, generation: 0, segments: []};
  private union: HdtUnion = new HdtUnion([]);
  private readonly documents = new Map<string, HdtDocument>();
  private readonly deletions = new Map<string, { files: string[]; deletions: TripleDeletions | undefined }>();
  private directoryTime = -1;
  private refreshing: Promise<boolean> | undefined;
  private writing: Promise<unknown> = Promise.resolve();
  // Small segments that this instance wrote, which are opened from memory instead of their files
  private readonly written = new Map<string, Uint8Array>();
  private lastGarbageCollection = Number.NEGATIVE_INFINITY;
  // Compactions run one after another, outside of other writes
  private compacting: Promise<unknown> = Promise.resolve();
  private pendingCompactions = 0;
  private compactionInputs: Set<string> | undefined;
  // Files that a compaction of this instance reads or writes, which may not be used by any generation
  private readonly compactionFiles = new Set<string>();
  private compactionError: Error | undefined;

  protected constructor(directory: string, options: IHdtDatasetOptions) {
    this.directory = directory;
    this.options = {
      document: options.document,
      mergeFactor: options.mergeFactor ?? 4,
      minimumMergeSize: options.minimumMergeSize ?? 1_000,
      compactionRatio: options.compactionRatio ?? 0.1,
      maxSegments: options.maxSegments ?? 10,
      indexThreshold: options.indexThreshold ?? 100_000,
      memoryLimit: options.memoryLimit ?? totalMemory() / 2,
      temporaryDirectory: options.temporaryDirectory ?? directory,
      keepGenerations: options.keepGenerations ?? 2,
      garbageDelay: options.garbageDelay ?? 60_000,
      isolation: options.isolation ?? 'serializable',
      lockTimeout: options.lockTimeout ?? 60_000,
      maxRetries: options.maxRetries ?? 50,
      backgroundCompaction: options.backgroundCompaction ?? false,
    };
    if (this.options.mergeFactor < 2) {
      throw new Error('The merge factor must be at least 2');
    }
  }

  /**
   * Create a dataset in a directory, which may exist if it contains no dataset yet.
   * @param directory The directory.
   * @param quads The initial quads of the dataset, of which graphs are ignored.
   * @param options Options.
   */
  public static async create(
    directory: string,
    quads: QuadSource = [],
    options: IHdtDatasetOptions = {},
  ): Promise<HdtDataset> {
    await mkdir(directory, { recursive: true });
    if ((await readdir(directory)).some(name => MANIFEST.test(name))) {
      throw new Error(`A dataset already exists in ${directory}`);
    }
    const dataset = new HdtDataset(directory, options);
    const segment = await dataset.writeSegment(segmentName(1), serializeHdt(quads));
    await dataset.commit({ version: 1, generation: 1, segments: segment ? [ segment ] : []});
    await dataset.refresh();
    return dataset;
  }

  /**
   * Create a dataset in a directory from an existing HDT file, which becomes its first segment,
   * together with its index if it has one.
   * The file is linked if possible, and copied otherwise.
   * @param directory The directory.
   * @param file The HDT file.
   * @param options Options.
   */
  public static async import(directory: string, file: string, options: IHdtDatasetOptions = {}): Promise<HdtDataset> {
    await mkdir(directory, { recursive: true });
    if ((await readdir(directory)).some(name => MANIFEST.test(name))) {
      throw new Error(`A dataset already exists in ${directory}`);
    }
    const dataset = new HdtDataset(directory, options);
    const name = segmentName(1);
    const document = await HdtDocument.fromFile(file, { index: false });
    const triples = document.triples.numTriples;
    await document.close();
    const segment: IDatasetSegment = { file: name, triples, deletions: [], deleted: 0 };
    await linkOrCopy(file, join(directory, name));
    for (const index of [ `${file}.index.v1-1`, `${file}.index` ]) {
      if (await fileExists(index)) {
        segment.index = `${name}.index.v1-1`;
        await linkOrCopy(index, join(directory, segment.index));
        break;
      }
    }
    await dataset.commit({ version: 1, generation: 1, segments: triples > 0 ? [ segment ] : []});
    await dataset.refresh();
    return dataset;
  }

  /**
   * Open a dataset in a directory.
   * @param directory The directory.
   * @param options Options.
   */
  public static async open(directory: string, options: IHdtDatasetOptions = {}): Promise<HdtDataset> {
    const dataset = new HdtDataset(directory, options);
    await dataset.refresh();
    return dataset;
  }

  /**
   * Open a dataset in a directory once per process, so that all users within the process see the same generation,
   * and their updates run one after another.
   * Options only apply to the first call for a directory.
   * @param directory The directory.
   * @param options Options.
   */
  public static openShared(directory: string, options: IHdtDatasetOptions = {}): Promise<HdtDataset> {
    const key = resolve(directory);
    let dataset = HdtDataset.shared.get(key);
    if (!dataset) {
      dataset = HdtDataset.open(key, options);
      HdtDataset.shared.set(key, dataset);
      // Failures are not cached
      dataset.catch(() => HdtDataset.shared.delete(key));
    }
    return dataset;
  }

  /**
   * If a directory contains a dataset.
   */
  public static async exists(directory: string): Promise<boolean> {
    try {
      return (await readdir(directory)).some(name => MANIFEST.test(name));
    } catch {
      return false;
    }
  }

  /**
   * The current generation.
   */
  public get generation(): number {
    return this.manifest.generation;
  }

  /**
   * The segments of the current generation.
   */
  public get segments(): readonly IDatasetSegment[] {
    return this.manifest.segments;
  }

  /**
   * The current generation as a source, which does not change when the dataset changes.
   */
  public get source(): HdtUnion {
    return this.union;
  }

  /**
   * If the directory changed since the current generation was loaded, so that a newer generation may exist.
   * This only checks the time at which the directory was modified, so it is cheap enough to call before queries.
   */
  public isStale(): boolean {
    return statSync(this.directory).mtimeMs !== this.directoryTime;
  }

  /**
   * Load the newest generation, if it is newer than the current one.
   * @return If a newer generation was loaded.
   */
  public refresh(): Promise<boolean> {
    if (!this.refreshing) {
      this.refreshing = this.loadLatest().finally(() => {
        this.refreshing = undefined;
      });
    }
    return this.refreshing;
  }

  /**
   * Delete and insert quads, in that order, like a SPARQL update.
   * Quads that are not in the dataset are not deleted, quads that are in it are not inserted again,
   * and graphs are ignored.
   * The update is durable once the returned promise resolves.
   * Afterwards, segments may be merged, of which the merge of all segments may continue in the background.
   * @param quads The quads to delete and insert.
   * @param quads.insert The quads to insert.
   * @param quads.delete The quads to delete.
   * @param options Options for this update.
   * @param options.isolation The isolation of this update, which defaults to that of the dataset.
   * @return If the dataset changed.
   */
  public update(
    quads: { insert?: QuadSource; delete?: QuadSource },
    options: { isolation?: 'serializable' | 'snapshot' } = {},
  ): Promise<boolean> {
    return this.write(() => this.locked(options.isolation ?? this.options.isolation, async() => {
      // Quads are read under the lock, after the newest generation is loaded, so that they are based on it
      await this.refresh();
      const deleted = await collectQuads(quads.delete);
      const inserted = await collectQuads(quads.insert);
      const changed = await this.retrying(() => this.applyUpdate(deleted, inserted));
      if (changed) {
        await this.maintain();
        await this.collectGarbage();
      }
      return changed;
    }));
  }

  /**
   * Delete all triples.
   */
  public clear(): Promise<void> {
    return this.write(() => this.locked(this.options.isolation, async() => {
      await this.retrying(async() => {
        await this.refresh();
        if (this.manifest.segments.length > 0) {
          await this.commit({ version: 1, generation: this.manifest.generation + 1, segments: []});
          await this.refresh();
        }
      });
      await this.collectGarbage();
    }));
  }

  /**
   * Merge all segments into one, leaving out deleted triples.
   * With `backgroundCompaction`, updates continue meanwhile, of which inserted segments are kept,
   * and of which deleted triples are deleted from the merged segment,
   * and if another writer is merging all segments, this waits until it is done, and then merges them if needed.
   */
  public async compact(): Promise<void> {
    if (this.options.backgroundCompaction) {
      return this.compaction(true);
    }
    await this.write(() => this.locked(this.options.isolation, async() => {
      await this.retrying(async() => {
        await this.refresh();
        if (this.manifest.segments.length > 1 || this.manifest.segments.some(segment => segment.deleted > 0)) {
          await this.mergeSegments(this.manifest.segments.map((segment, i) => i));
        }
      });
      await this.collectGarbage();
    }));
  }

  /**
   * Wait until the merges of all segments by this instance are done, including those in the background.
   * @throws The error of a merge in the background that failed since the previous call, if any,
   *   after which the merge is started again by the next update that requires it.
   */
  public async idle(): Promise<void> {
    while (this.pendingCompactions > 0) {
      await this.compacting;
    }
    const error = this.compactionError;
    this.compactionError = undefined;
    if (error) {
      throw error;
    }
  }

  /**
   * Close the files of the dataset, after pending writes, including merges in the background.
   */
  public async close(): Promise<void> {
    await this.writing;
    while (this.pendingCompactions > 0) {
      await this.compacting;
    }
    await Promise.all([ ...this.documents.values() ].map(document => document.close()));
    this.documents.clear();
  }

  /**
   * Run writes one after another, after earlier writes, regardless of their outcome.
   */
  protected write<T>(task: () => Promise<T>): Promise<T> {
    const result = this.writing.then(task, task);
    this.writing = result.catch(() => {});
    return result;
  }

  /**
   * Run a task while holding the lock of the dataset, if it is serializable.
   */
  protected async locked<T>(isolation: 'serializable' | 'snapshot', task: () => Promise<T>): Promise<T> {
    if (isolation === 'snapshot') {
      return task();
    }
    const release = await acquireLock(this.directory, this.options.lockTimeout);
    try {
      return await task();
    } finally {
      await release();
    }
  }

  /**
   * Run a task that commits, and run it again on the newest generation if another writer committed first.
   */
  protected async retrying<T>(task: () => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await task();
      } catch (error: unknown) {
        if (!(error instanceof ConcurrentCommitError) || attempt >= this.options.maxRetries) {
          throw error;
        }
        await backOff(attempt);
      }
    }
  }

  /**
   * Apply deletions and insertions to the newest generation, and commit the next generation.
   * @return If the dataset changed.
   */
  protected async applyUpdate(deletedQuads: RDF.Quad[], insertedQuads: RDF.Quad[]): Promise<boolean> {
    await this.refresh();
    const { segments } = this.manifest;
    const documents = segments.map(segment => this.documents.get(segment.file)!);
    const existing = segments.map(segment => this.deletions.get(segment.file)!.deletions);
    const deleted = segments.map(() => new BigSet<number>());
    const isLive = (input: number, position: number): boolean =>
      !existing[input]?.has(position) && !deleted[input].has(position);

    for (const quad of deletedQuads) {
      for (const [ input, document ] of documents.entries()) {
        for (const position of await HdtDataset.positionsOf(document, quad)) {
          if (isLive(input, position)) {
            deleted[input].add(position);
          }
        }
      }
    }

    // Quads that are deleted and inserted again are inserted into the new segment
    const inserted = new BigMap<string, RDF.Quad>();
    for (const quad of insertedQuads) {
      const key = [ quad.subject, quad.predicate, quad.object ].map(term => TermConverter.termToString(term)).join(' ');
      if (!inserted.has(key) && !await HdtDataset.isLiveIn(documents, quad, isLive)) {
        inserted.set(key, quad);
      }
    }

    if (inserted.size === 0 && deleted.every(positions => positions.size === 0)) {
      return false;
    }
    const generation = this.manifest.generation + 1;
    const next: IDatasetSegment[] = [];
    for (const [ input, segment ] of segments.entries()) {
      const positions = [ ...deleted[input] ].sort((left, right) => left - right);
      if (positions.length === 0) {
        next.push(segment);
      } else if (segment.deleted + positions.length < segment.triples) {
        const name = `${segment.file}.del-${pad(generation)}-${token()}`;
        await writeDurably(join(this.directory, name), [ serializeDeletions(positions) ]);
        next.push({
          ...segment,
          deletions: [ ...segment.deletions, name ],
          deleted: segment.deleted + positions.length,
        });
      }
      // Segments of which all triples are deleted are left out
    }
    // Inserted triples are distinct, since their terms are
    const segment = await this.writeSegment(segmentName(generation), serializeHdt(inserted.values()), inserted.size);
    if (segment) {
      next.push(segment);
    }
    await this.commit({ version: 1, generation, segments: next });
    await this.refresh();
    return true;
  }

  /**
   * If a quad is a live triple of one of the given segments.
   */
  protected static async isLiveIn(
    documents: HdtDocument[],
    quad: RDF.Quad,
    isLive: (input: number, position: number) => boolean,
  ): Promise<boolean> {
    for (const [ input, document ] of documents.entries()) {
      if ((await HdtDataset.positionsOf(document, quad)).some(position => isLive(input, position))) {
        return true;
      }
    }
    return false;
  }

  /**
   * The positions of a quad in a segment, which must not contain variables.
   */
  protected static async positionsOf(document: HdtDocument, quad: RDF.Quad): Promise<number[]> {
    const positions = await findTriplePositions(document, quad);
    if (!positions) {
      throw new Error('Quads of updates cannot contain variables');
    }
    return positions;
  }

  /**
   * Merge segments as long as the merge policy requires it.
   */
  protected async maintain(): Promise<void> {
    for (let conflicts = 0; ;) {
      try {
        if (!await this.maintainStep()) {
          return;
        }
      } catch (error: unknown) {
        // Another writer committed first, after which the policy is applied to the newest generation
        if (!(error instanceof ConcurrentCommitError) || conflicts >= this.options.maxRetries) {
          throw error;
        }
        await backOff(conflicts++);
        await this.refresh();
      }
    }
  }

  /**
   * Merge segments once if the merge policy requires it.
   * @return If segments were merged.
   */
  protected async maintainStep(): Promise<boolean> {
    const { segments } = this.manifest;
    if (segments.length === 0) {
      return false;
    }
    const live = segments.map(segment => segment.triples - segment.deleted);
    const largest = live.indexOf(Math.max(...live));
    const changes = live.reduce((sum, count, i) => i === largest ? sum : sum + count, 0) +
      segments[largest].deleted;
    // Segments that are being merged into one are not merged otherwise
    const merging = await this.mergingSegments();
    // All segments are not merged while a writer is merging them in the background
    if (!merging &&
      (segments.length > this.options.maxSegments || changes > this.options.compactionRatio * live[largest])) {
      if (!this.options.backgroundCompaction) {
        await this.mergeSegments(segments.map((segment, i) => i));
        return true;
      }
      // eslint-disable-next-line ts/no-floating-promises
      this.compaction(false);
      return false;
    }
    // Other segments of a similar size are merged with each other
    const tiers = new Map<number, number[]>();
    for (const [ i, count ] of live.entries()) {
      if (i !== largest && !merging?.has(segments[i].file)) {
        const tier = count < this.options.minimumMergeSize ?
          0 :
          Math.floor(Math.log(count / this.options.minimumMergeSize) / Math.log(this.options.mergeFactor)) + 1;
        tiers.set(tier, [ ...tiers.get(tier) ?? [], i ]);
      }
    }
    const full = [ ...tiers.values() ].find(members => members.length >= this.options.mergeFactor);
    if (!full) {
      return false;
    }
    await this.mergeSegments(full);
    return true;
  }

  /**
   * Merge the given segments of the current generation into one, and commit the next generation.
   */
  protected async mergeSegments(inputs: number[]): Promise<void> {
    const { segments } = this.manifest;
    const generation = this.manifest.generation + 1;
    const views = inputs.map(input => this.viewOf(segments[input]));
    // Segments of which all triples are deleted are left out by updates, so merged segments contain triples
    // Segments contain different triples, so the merged segment contains all their live triples
    const triples = inputs.reduce((sum, input) => sum + segments[input].triples - segments[input].deleted, 0);
    const files = inputs.map(input => segments[input].file);
    const storage = await mergeExceeds(this.directory, files, this.options.memoryLimit) ?
      new ChunkStorageFile(this.options.temporaryDirectory) :
      undefined;
    let merged: IDatasetSegment;
    try {
      merged = (await this.writeSegment(segmentName(generation), catHdt(views, { storage }), triples))!;
    } finally {
      await storage?.close();
    }
    const next = [ ...segments.filter((segment, i) => !inputs.includes(i)), merged ];
    next.sort(bySize);
    await this.commit({ version: 1, generation, segments: next });
    await this.refresh();
  }

  /**
   * The files of the segments that this instance or another writer is merging into one, if any.
   * While this instance has not read the segments that it merges yet, all segments are.
   */
  protected async mergingSegments(): Promise<Set<string> | undefined> {
    if (this.pendingCompactions > 0) {
      return this.compactionInputs ?? new Set(this.manifest.segments.map(segment => segment.file));
    }
    const holder = await readCompactionLock(join(this.directory, COMPACTION_FILE), this.options.garbageDelay);
    return holder ? new Set(holder.inputs) : undefined;
  }

  /**
   * Merge all segments into one, after earlier merges of this instance.
   * @param wait If this waits for merges of other writers, and fails if it fails,
   *   instead of leaving it to other writers, and reporting failures via `idle`.
   */
  protected compaction(wait: boolean): Promise<void> {
    this.pendingCompactions++;
    const result = this.compacting.then(() => this.compactConcurrently(wait)).finally(() => {
      this.pendingCompactions--;
    });
    const settled = result.catch((error: unknown) => {
      if (!wait) {
        this.compactionError = <Error> error;
      }
    });
    this.compacting = settled;
    return wait ? result : settled;
  }

  /**
   * Merge all segments of the newest generation into one, while other writes continue,
   * and commit it instead of them, without the triples that were deleted from them meanwhile.
   * @param wait If this waits for merges of other writers, instead of leaving it to them.
   */
  protected async compactConcurrently(wait: boolean): Promise<void> {
    const locked = await this.lockSegments(wait);
    if (!locked) {
      return;
    }
    const { generation, inputs, release } = locked;
    const file = segmentName(generation + 1);
    const index = `${file}.index.v1-1`;
    this.compactionInputs = new Set(inputs.map(input => input.segment.file));
    // Its segments are read by the worker by name, after their files may have become garbage
    for (const name of [ file, index, ...this.compactionInputs ]) {
      this.compactionFiles.add(name);
    }
    // Files that no generation uses are removed by other writers once they are old, so they are kept recent
    const keepAlive = setInterval(() => {
      touch([ file, index, COMPACTION_FILE ].map(name => join(this.directory, name))).catch(() => {});
    }, Math.min(Math.max(this.options.garbageDelay / 4, 10), 2_147_483_647));
    keepAlive.unref();
    let document: HdtDocument | undefined;
    let adopted = false;
    let committed: boolean | undefined;
    try {
      const merged = await this.mergeInWorker({
        directory: this.directory,
        inputs: inputs.map(input => ({
          file: input.segment.file,
          deletions: Float64Array.from(input.deletions.positions()),
        })),
        output: file,
        // Segments contain different triples, so the merged segment contains all their live triples
        triples: inputs.reduce((sum, input) => sum + input.segment.triples - input.segment.deleted, 0),
        indexThreshold: this.options.indexThreshold,
        memoryLimit: this.options.memoryLimit,
        temporaryDirectory: this.options.temporaryDirectory,
      });
      document = await this.openSegment(merged);
      committed = await this.write(() => this.locked(this.options.isolation, async() => {
        const done = await this.retrying(() => this.commitCompaction(inputs, merged, document!));
        if (done) {
          adopted = true;
          this.documents.set(file, document!);
          await this.refresh();
        }
        this.compactionFiles.clear();
        await this.collectGarbage();
        return done;
      }));
    } finally {
      clearInterval(keepAlive);
      this.compactionInputs = undefined;
      this.compactionFiles.clear();
      if (!adopted) {
        await document?.close();
      }
      // Files that were not committed are removed, unless it is unknown if they were
      if (committed === false) {
        await Promise.all([ file, index ].map(name => rm(join(this.directory, name), { force: true })));
      }
      await release();
    }
  }

  /**
   * Merge segments in a worker thread, since merging takes long without waiting for anything,
   * so that this thread can continue meanwhile.
   */
  protected async mergeInWorker(task: IMergeTask): Promise<IDatasetSegment> {
    const worker = new Worker(join(__dirname, 'compactionWorker.js'), { workerData: task });
    try {
      return await new Promise<IDatasetSegment>((resolve, reject) => {
        worker.once('message', (message: { segment?: IDatasetSegment; error?: { message: string; code?: string }}) => {
          if (message.error) {
            reject(Object.assign(new Error(message.error.message), { code: message.error.code }));
          } else {
            resolve(message.segment!);
          }
        });
        worker.once('error', reject);
        worker.once('exit', () => reject(new Error('The compaction worker stopped without a result')));
      });
    } finally {
      await worker.terminate();
    }
  }

  /**
   * Read the segments of the newest generation, and take the lock of merging them into one.
   * @param wait If this waits while another writer holds the lock, instead of giving up.
   * @return The generation, its segments, and a function that releases the lock,
   *   or undefined if there is nothing to merge, or if another writer holds the lock and this does not wait.
   */
  protected async lockSegments(
    wait: boolean,
  ): Promise<{ generation: number; inputs: ICompactionInput[]; release: () => Promise<void> } | undefined> {
    const deadline = Date.now() + this.options.lockTimeout;
    for (let delay = 1; ; delay = Math.min(delay * 2, 50)) {
      await this.refresh();
      const { generation, segments } = this.manifest;
      if (segments.length < 2 && !segments.some(segment => segment.deleted > 0)) {
        return undefined;
      }
      // The segments are read before anything else can change them
      const inputs = segments.map((segment) => {
        const document = this.documents.get(segment.file)!;
        const deletions = this.deletions.get(segment.file)!.deletions ?? TripleDeletions.empty(document.triples);
        return { segment, document, deletions };
      });
      const release = await lockCompaction(
        this.directory,
        segments.map(segment => segment.file),
        this.options.garbageDelay,
      );
      if (release) {
        return { generation, inputs, release };
      }
      if (!wait) {
        return undefined;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for the compaction of the dataset in ${this.directory}`);
      }
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  /**
   * Commit a merged segment instead of the segments that it was merged from, in the next generation,
   * without the triples that were deleted from those segments since the merge started.
   * @return If it was committed, which it is not if all triples of those segments are gone,
   *   or if it would replace a single segment without having fewer deleted triples.
   */
  protected async commitCompaction(
    inputs: ICompactionInput[],
    merged: IDatasetSegment,
    document: HdtDocument,
  ): Promise<boolean> {
    await this.refresh();
    const { segments } = this.manifest;
    const current = new Map(segments.map(segment => [ segment.file, segment ]));
    // Segments only disappear once their triples are deleted or merged by another writer
    const remaining = segments.filter(segment => inputs.some(input => input.segment.file === segment.file));
    if (remaining.length === 0) {
      return false;
    }
    const removed = await Promise.all(inputs.map(input => this.deletedSince(input, current.get(input.segment.file))));
    // Replacing a single segment is only worth it with fewer deleted triples
    const count = removed.reduce((sum, positions) => sum + positions.length, 0);
    if (remaining.length === 1 && count >= remaining[0].deleted) {
      return false;
    }
    const deleted: number[] = [];
    for (const [ i, input ] of inputs.entries()) {
      for (const position of removed[i]) {
        const target = await findTripleOf(input.document, position, document);
        if (target < 0) {
          throw new Error(`Triple ${position} of ${input.segment.file} is missing from ${merged.file}`);
        }
        deleted.push(target);
      }
    }
    const generation = this.manifest.generation + 1;
    const segment: IDatasetSegment = { ...merged, deletions: [], deleted: deleted.length };
    if (deleted.length > 0) {
      const name = `${merged.file}.del-${pad(generation)}-${token()}`;
      deleted.sort((left, right) => left - right);
      await writeDurably(join(this.directory, name), [ serializeDeletions(deleted) ]);
      segment.deletions.push(name);
    }
    const next = [ ...segments.filter(other => !inputs.some(input => input.segment.file === other.file)), segment ];
    next.sort(bySize);
    // This fails if the merged files were removed, which other writers only do if they were not kept recent
    await touch([ merged.file, ...merged.index ? [ merged.index ] : [] ].map(name => join(this.directory, name)));
    await this.commit({ version: 1, generation, segments: next });
    return true;
  }

  /**
   * The positions of triples that were deleted from a segment since a merge of it started.
   * @param input The segment when the merge started.
   * @param current The segment now, or undefined if it is gone,
   *   in which case all its triples are gone from it, by deletions or a merge of another writer.
   */
  protected async deletedSince(input: ICompactionInput, current: IDatasetSegment | undefined): Promise<number[]> {
    const positions: number[] = [];
    if (current) {
      // Generations only add deletion files to segments
      for (const file of current.deletions.slice(input.segment.deletions.length)) {
        for (const position of parseDeletions(await readFile(join(this.directory, file)), file)) {
          positions.push(position);
        }
      }
    } else {
      let deleted = input.deletions.next(0);
      for (let position = 0; position < input.segment.triples; position++) {
        if (position === deleted) {
          deleted = input.deletions.next(position + 1);
        } else {
          positions.push(position);
        }
      }
    }
    return positions;
  }

  /**
   * Write an HDT file as a segment, with an index if it is large enough.
   * Small segments are kept in memory as well, so that they can be opened without reading them.
   * @param file The name of the file.
   * @param chunks The bytes of the HDT file.
   * @param known The number of triples of the file, if it is known.
   * @return The segment, or undefined if it contains no triples, in which case nothing is written.
   */
  protected async writeSegment(
    file: string,
    chunks: AsyncIterable<Uint8Array>,
    known?: number,
  ): Promise<IDatasetSegment | undefined> {
    if (known === 0) {
      return undefined;
    }
    const path = join(this.directory, file);
    const parts: Uint8Array[] = [];
    const small = known !== undefined && known < this.options.indexThreshold;
    await writeDurably(path, small ? collectChunks(chunks, parts) : chunks);
    if (small) {
      this.written.set(file, concatenate(parts));
      return { file, triples: known, deletions: [], deleted: 0 };
    }
    // Writing the index has a memory limit
    const document = await HdtDocument.fromFile(path, { index: false, cacheSize: DEFAULT_CACHE_SIZE });
    try {
      const triples = document.triples.numTriples;
      if (triples === 0) {
        await rm(path);
        return undefined;
      }
      const segment: IDatasetSegment = { file, triples, deletions: [], deleted: 0 };
      if (triples >= this.options.indexThreshold) {
        segment.index = `${file}.index.v1-1`;
        await writeSegmentIndex(document, join(this.directory, segment.index), this.options.memoryLimit);
      }
      return segment;
    } finally {
      await document.close();
    }
  }

  /**
   * Publish a generation, after the files that it uses.
   * @throws ConcurrentCommitError If the generation was published by another writer.
   */
  protected async commit(manifest: IDatasetManifest): Promise<void> {
    // The files of the generation must exist before it does
    await syncDirectory(this.directory);
    const temporary = join(this.directory, `manifest.tmp-${token()}`);
    await writeDurably(temporary, [ new TextEncoder().encode(JSON.stringify(manifest)) ]);
    try {
      await link(temporary, join(this.directory, manifestName(manifest.generation)));
    } catch (error: unknown) {
      if ((<NodeJS.ErrnoException> error).code === 'EEXIST') {
        throw new ConcurrentCommitError(manifest.generation);
      }
      throw error;
    } finally {
      await rm(temporary, { force: true });
    }
    await syncDirectory(this.directory);
  }

  protected async loadLatest(): Promise<boolean> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.loadLatestOnce();
      } catch (error: unknown) {
        // Files of older generations may be removed by other writers after they were listed
        if ((<NodeJS.ErrnoException> error).code !== 'ENOENT' || attempt >= this.options.maxRetries) {
          throw error;
        }
      }
    }
  }

  protected async loadLatestOnce(): Promise<boolean> {
    // The time is read before the listing, so that changes in between are noticed later
    const time = (await stat(this.directory)).mtimeMs;
    const names = await readdir(this.directory);
    const generations = names.map(name => MANIFEST.exec(name)).filter(Boolean).map(match => Number(match![1]));
    if (generations.length === 0) {
      throw new Error(`No dataset exists in ${this.directory}`);
    }
    const generation = Math.max(...generations);
    if (generation <= this.manifest.generation) {
      this.directoryTime = time;
      return false;
    }
    const path = join(this.directory, manifestName(generation));
    const manifest = <IDatasetManifest> JSON.parse(await readFile(path, 'utf8'));
    if (manifest.version !== 1 || manifest.generation !== generation) {
      throw new Error(`Unsupported dataset manifest ${manifestName(generation)}`);
    }
    await this.load(manifest);
    this.directoryTime = time;
    return true;
  }

  /**
   * Open the segments of a generation, reusing those of earlier generations, and make it the current one.
   */
  protected async load(manifest: IDatasetManifest): Promise<void> {
    const documents = await Promise.all(manifest.segments.map(async(segment) => {
      let document = this.documents.get(segment.file);
      if (!document) {
        document = await this.openSegment(segment);
        this.documents.set(segment.file, document);
      }
      return document;
    }));
    const deletions = await Promise.all(manifest.segments.map(async(segment, i) => {
      const cached = this.deletions.get(segment.file);
      // Generations only add deletion files to segments, so earlier deletions can be extended
      const reusable = cached && cached.files.every((file, j) => segment.deletions[j] === file);
      let current = reusable ? cached.deletions : undefined;
      for (const file of segment.deletions.slice(reusable ? cached.files.length : 0)) {
        const positions = parseDeletions(await readFile(join(this.directory, file)), file);
        current = await (current ?? TripleDeletions.empty(documents[i].triples)).with(documents[i].triples, positions);
      }
      return { files: segment.deletions, deletions: current };
    }));

    // Segments that are no longer used are closed once they are garbage collected, since queries may still use them
    for (const file of this.documents.keys()) {
      if (!manifest.segments.some(segment => segment.file === file)) {
        this.documents.delete(file);
        this.deletions.delete(file);
      }
    }
    for (const [ i, segment ] of manifest.segments.entries()) {
      this.deletions.set(segment.file, deletions[i]);
    }
    this.manifest = manifest;
    this.union = new HdtUnion(documents.map((document, i) => document.withDeletions(deletions[i].deletions)));
  }

  /**
   * Open the HDT file of a segment, from memory if this instance wrote it and it is small.
   */
  protected async openSegment(segment: IDatasetSegment): Promise<HdtDocument> {
    const bytes = this.written.get(segment.file);
    this.written.delete(segment.file);
    // Indexes are loaded upfront, so that they can not be removed before they are needed.
    // Datasets do not count distinct terms per predicate, so segments have no counts files.
    return bytes ?
      HdtDocument.fromBuffer(bytes, this.options.document) :
      HdtDocument.fromFile(join(this.directory, segment.file), {
        ...this.options.document,
        eagerIndex: Boolean(segment.index),
        counts: false,
        writeCounts: false,
      });
  }

  /**
   * The view of a segment without its deleted triples.
   */
  protected viewOf(segment: IDatasetSegment): HdtDocument {
    return this.documents.get(segment.file)!.withDeletions(this.deletions.get(segment.file)!.deletions);
  }

  /**
   * Remove manifests of older generations than the kept ones, and files that kept generations do not use,
   * if they are old enough.
   */
  protected async collectGarbage(): Promise<void> {
    // Files can only be removed once they are old enough, so collecting more often does not remove more
    const now = Date.now();
    if (now - this.lastGarbageCollection < this.options.garbageDelay / 2) {
      return;
    }
    this.lastGarbageCollection = now;
    const names = await readdir(this.directory);
    const generations = names.map(name => MANIFEST.exec(name)).filter(Boolean).map(match => Number(match![1]))
      .sort((left, right) => right - left);
    const kept = generations.slice(0, this.options.keepGenerations);
    // Segments that a writer is merging are read by name, and files that it writes are not used yet
    const merging = await readCompactionLock(join(this.directory, COMPACTION_FILE), this.options.garbageDelay);
    const used = new Set<string>([ ...this.compactionFiles, ...merging?.inputs ?? [] ]);
    for (const generation of kept) {
      const contents = await readIfExists(join(this.directory, manifestName(generation)));
      if (contents === undefined) {
        // Another writer removed it, so newer generations exist, which a later collection takes into account
        return;
      }
      const manifest = <IDatasetManifest> JSON.parse(contents);
      for (const segment of manifest.segments) {
        used.add(segment.file);
        for (const file of [ ...segment.index ? [ segment.index ] : [], ...segment.deletions ]) {
          used.add(file);
        }
      }
    }
    for (const name of names) {
      const manifest = MANIFEST.exec(name);
      const data = DATA_FILE.exec(name);
      let removable: boolean;
      if (manifest) {
        removable = !kept.includes(Number(manifest[1]));
      } else if (data) {
        // Files of later generations may be written by other writers
        removable = !used.has(name) && Number(data[2] ?? data[1]) <= this.manifest.generation;
      } else {
        removable = TEMPORARY_FILE.test(name);
      }
      // Other writers may remove files at the same time
      const modified = removable ? await modifiedIfExists(join(this.directory, name)) : undefined;
      if (modified !== undefined && now - modified >= this.options.garbageDelay) {
        // Temporary lock directories are left by writers that stop while creating a lock
        await rm(join(this.directory, name), { force: true, recursive: true });
      }
    }
  }
}

function pad(generation: number): string {
  return String(generation).padStart(10, '0');
}

function token(): string {
  return randomBytes(4).toString('hex');
}

function manifestName(generation: number): string {
  return `manifest-${pad(generation)}.json`;
}

function segmentName(generation: number): string {
  return `seg-${pad(generation)}-${token()}.hdt`;
}

/**
 * Order segments by decreasing number of live triples, so that the largest one comes first.
 */
function bySize(left: IDatasetSegment, right: IDatasetSegment): number {
  return (right.triples - right.deleted) - (left.triples - left.deleted);
}

/**
 * Set the modification time of files to now.
 */
async function touch(paths: string[]): Promise<void> {
  const now = new Date();
  await Promise.all(paths.map(path => utimes(path, now, now)));
}

/**
 * Wait before retrying after a conflict, for a random time that grows with the number of attempts,
 * so that writers that conflicted do not conflict again right away.
 */
function backOff(attempt: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, Math.random() * Math.min(2 ** attempt, 100)));
}

/**
 * Pass on chunks, while also collecting them.
 */
async function* collectChunks(chunks: AsyncIterable<Uint8Array>, parts: Uint8Array[]): AsyncGenerator<Uint8Array> {
  for await (const chunk of chunks) {
    parts.push(new Uint8Array(chunk));
    yield chunk;
  }
}

/**
 * Concatenate chunks of bytes.
 */
function concatenate(parts: Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

/**
 * Collect the quads of a source in memory, so that they can be applied again after a conflict.
 */
async function collectQuads(quads: QuadSource | undefined): Promise<RDF.Quad[]> {
  const collected: RDF.Quad[] = [];
  if (quads) {
    await consumeQuads(quads, (quad) => {
      collected.push(quad);
    });
  }
  return collected;
}

/**
 * Acquire the lock of a dataset, which is a directory with a file of the writer that holds it,
 * and which is taken over if the process that created it on this host no longer exists.
 * @return A function that releases the lock.
 */
async function acquireLock(directory: string, timeout: number): Promise<() => Promise<void>> {
  const path = join(directory, LOCK_FILE);
  const deadline = Date.now() + timeout;
  for (let wait = 1; ; wait = Math.min(wait * 2, 50)) {
    const holder = await createLockDirectory(path, { pid: process.pid, host: hostname() });
    if (holder) {
      return () => releaseLock(path, holder);
    }
    if (await removeAbandonedLock(path)) {
      continue;
    }
    if (Date.now() >= deadline) {
      throw new Error(`Timed out waiting for the lock of the dataset in ${directory}`);
    }
    await new Promise(resolve => setTimeout(resolve, wait));
  }
}

/**
 * Create a lock directory together with the file of its holder, so that it never exists without it.
 * Holder files have random names, so that a writer only removes the holder file that it found abandoned,
 * and not one of a writer that acquired the lock since.
 * @return The name of the holder file, or undefined if the lock exists.
 */
async function createLockDirectory(path: string, holder: ILockHolder): Promise<string | undefined> {
  const name = token();
  const temporary = `${path}.tmp-${name}`;
  await mkdir(temporary);
  try {
    await writeFile(join(temporary, name), JSON.stringify(holder));
    // This replaces a lock directory without holder file, except on Windows
    await rename(temporary, path);
    return name;
  } catch (error: unknown) {
    await rm(temporary, { recursive: true, force: true });
    const { code } = <NodeJS.ErrnoException> error;
    // Windows does not replace directories
    if (LOCK_EXISTS.has(code!) || (code === 'EPERM' && await modifiedIfExists(path) !== undefined)) {
      return undefined;
    }
    throw error;
  }
}

/**
 * Release a lock, of which the directory is kept if another writer acquired it since.
 */
async function releaseLock(path: string, holder: string): Promise<void> {
  // If its file was removed while it was held, which writers do not do, the update is committed all the same
  await removeLockFile(join(path, holder));
  await removeLockDirectory(path);
}

/**
 * Remove a file of a lock, unless another writer removed it, or acquired the lock, meanwhile.
 */
async function removeLockFile(path: string): Promise<void> {
  try {
    await unlink(path);
  } catch (error: unknown) {
    if (!LOCK_CHANGED.has((<NodeJS.ErrnoException> error).code!)) {
      throw error;
    }
  }
}

/**
 * Remove a lock directory if it has no holder file.
 */
async function removeLockDirectory(path: string): Promise<void> {
  try {
    await rmdir(path);
  } catch (error: unknown) {
    // Another writer removed it, or acquired it
    if (!LOCK_CHANGED.has((<NodeJS.ErrnoException> error).code!)) {
      throw error;
    }
  }
}

/**
 * Remove a lock if its holder is a process on this host that no longer exists,
 * if its holder file is corrupt, which is only after a crash of the machine,
 * or if it has no holder file, which writers that stop while releasing or taking over a lock leave.
 * @return If the lock was removed or released, so that it can be acquired right away.
 */
async function removeAbandonedLock(path: string): Promise<boolean> {
  let names: string[];
  try {
    names = await readdir(path);
  } catch (error: unknown) {
    const { code } = <NodeJS.ErrnoException> error;
    if (code === 'ENOTDIR') {
      return removeAbandonedLockFile(path);
    }
    if (code === 'ENOENT') {
      return true;
    }
    throw error;
  }
  if (names.length > 0) {
    const file = join(path, names[0]);
    const { exists, holder } = await readHolder(file);
    if (exists && !isAbandoned(holder)) {
      return false;
    }
    // If another writer acquired the lock since, its holder file has another name, and is kept
    await removeLockFile(file);
  }
  await removeLockDirectory(path);
  return true;
}

/**
 * Remove a lock file of earlier versions if it is abandoned.
 * Locks of this version are directories, which are never removed here.
 * @return If the lock was removed or released.
 */
async function removeAbandonedLockFile(path: string): Promise<boolean> {
  const { exists, holder } = await readHolder(path);
  if (exists && !isAbandoned(holder)) {
    return false;
  }
  await removeLockFile(path);
  return true;
}

/**
 * Read the holder of a lock from its file.
 * @return If the file exists, and its holder, which is undefined if the file is corrupt.
 */
async function readHolder(path: string): Promise<{ exists: boolean; holder?: ILockHolder }> {
  let contents: string;
  try {
    contents = await readFile(path, 'utf8');
  } catch (error: unknown) {
    // The lock was released, or a lock file of earlier versions was replaced by a lock directory
    if (LOCK_CHANGED.has((<NodeJS.ErrnoException> error).code!)) {
      return { exists: false };
    }
    throw error;
  }
  try {
    return { exists: true, holder: <ILockHolder> JSON.parse(contents) };
  } catch {
    return { exists: true };
  }
}

/**
 * The writer that holds a lock.
 */
interface ILockHolder {
  pid: number;
  host: string;
}

/**
 * If the holder of a lock is unknown, or a process on this host that no longer exists.
 */
function isAbandoned(holder: ILockHolder | undefined): boolean {
  return !holder || (holder.host === hostname() && !processExists(holder.pid));
}

/**
 * Create a lock file together with its contents, so that it is never read partially,
 * and so that it is complete or does not exist if the process stops.
 * @return If it was created, which it is not if it exists.
 */
async function createLock(path: string, contents: object): Promise<boolean> {
  const temporary = `${path}.tmp-${token()}`;
  await writeFile(temporary, JSON.stringify(contents));
  try {
    await link(temporary, path);
    return true;
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code !== 'EEXIST') {
      throw error;
    }
    return false;
  } finally {
    await rm(temporary, { force: true });
  }
}

/**
 * Read a lock and the time at which it was modified, from the same file.
 * @return If it exists, and its holder, which is undefined if the lock is corrupt,
 *   which locks are only if they were not created by `createLock`.
 */
async function readLock<T>(path: string): Promise<{ exists: boolean; holder?: T; modified: number }> {
  let handle: FileHandle;
  try {
    handle = await open(path, 'r');
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code === 'ENOENT') {
      return { exists: false, modified: 0 };
    }
    throw error;
  }
  try {
    const [ contents, stats ] = await Promise.all([ handle.readFile('utf8'), handle.stat() ]);
    try {
      return { exists: true, holder: <T> JSON.parse(contents), modified: stats.mtimeMs };
    } catch {
      return { exists: true, modified: stats.mtimeMs };
    }
  } finally {
    await handle.close();
  }
}

/**
 * If a process exists on this host.
 */
function processExists(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error: unknown) {
    return (<NodeJS.ErrnoException> error).code !== 'ESRCH';
  }
}

/**
 * Take the lock of merging all segments into one, unless another writer holds it.
 * Locks of processes on this host that no longer exist, and locks that their holder did not keep recent,
 * are taken over. If two writers take over a lock at the same time, which is rare, both merge,
 * after which the merge that is committed last finds its segments gone, and is discarded.
 * @param directory The directory of the dataset.
 * @param inputs The files of the segments that are merged.
 * @param delay The time after which a lock that was not kept recent is taken over, in milliseconds.
 * @return A function that releases the lock, or undefined if another writer holds it.
 */
async function lockCompaction(
  directory: string,
  inputs: string[],
  delay: number,
): Promise<(() => Promise<void>) | undefined> {
  const path = join(directory, COMPACTION_FILE);
  for (;;) {
    if (await createLock(path, { pid: process.pid, host: hostname(), inputs })) {
      return () => rm(path, { force: true });
    }
    if (await readCompactionLock(path, delay)) {
      return undefined;
    }
    await rm(path, { force: true });
  }
}

/**
 * The holder of the lock of merging all segments into one, or undefined if no writer holds it that is active.
 * @param path The path of the lock.
 * @param delay The time after which a lock that was not kept recent is abandoned, in milliseconds.
 */
async function readCompactionLock(
  path: string,
  delay: number,
): Promise<{ pid: number; host: string; inputs: string[] } | undefined> {
  const { holder, modified } = await readLock<{ pid: number; host: string; inputs: string[] }>(path);
  if (!holder || Date.now() - modified >= delay || (holder.host === hostname() && !processExists(holder.pid))) {
    return undefined;
  }
  return holder;
}

/**
 * Link a file to a new path, or copy it if it is on another file system.
 */
async function linkOrCopy(from: string, to: string): Promise<void> {
  try {
    await link(from, to);
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code !== 'EXDEV') {
      throw error;
    }
    await copyFile(from, to);
    const handle = await open(to, 'r+');
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  }
}

/**
 * Read a text file, or undefined if it does not exist.
 */
async function readIfExists(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/**
 * The modification time of a file, or undefined if it does not exist.
 */
async function modifiedIfExists(path: string): Promise<number | undefined> {
  try {
    return (await stat(path)).mtimeMs;
  } catch (error: unknown) {
    if ((<NodeJS.ErrnoException> error).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/**
 * Check if a file exists.
 */
async function fileExists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/**
 * Synchronize the entries of a directory to disk.
 */
async function syncDirectory(path: string): Promise<void> {
  // Windows refuses to flush directories (EPERM)
  if (process.platform === 'win32') {
    return;
  }
  const handle = await open(path, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}
