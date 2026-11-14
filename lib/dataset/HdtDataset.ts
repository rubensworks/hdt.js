// This file is excluded from browser builds
/* eslint-disable import/no-nodejs-modules */
import { randomBytes } from 'node:crypto';
import { statSync } from 'node:fs';
import { copyFile, link, mkdir, open, readdir, readFile, rm, stat } from 'node:fs/promises';
import { hostname } from 'node:os';
import { join, resolve } from 'node:path';

/* eslint-enable import/no-nodejs-modules */
import type * as RDF from '@rdfjs/types';
import { TermConverter } from '../dictionary/TermConverter';
import type { IHdtDocumentOptions } from '../HdtDocument';
import { HdtDocument } from '../HdtDocument';
import { HdtUnion } from '../HdtUnion';
import { TripleDeletions } from '../triples/TripleDeletions';
import type { QuadSource } from '../write/buildHdt';
import { consumeQuads } from '../write/buildHdt';
import { catHdt, findTriplePositions } from '../write/catHdt';
import { serializeHdt } from '../write/serializeHdt';
import { parseDeletions, serializeDeletions } from './DeletionFile';

const MANIFEST = /^manifest-(\d+)\.json$/u;
// Files of the dataset, with the generation in which they were written
const DATA_FILE = /^seg-(\d+)-[\da-f]+\.hdt(?:\.index\.v1-1|\.del-(\d+)-[\da-f]+)?$/u;
const TEMPORARY_FILE = /^manifest\.tmp-[\da-f]+$/u;
const LOCK_FILE = 'LOCK';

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

  protected constructor(directory: string, options: IHdtDatasetOptions) {
    this.directory = directory;
    this.options = {
      document: options.document,
      mergeFactor: options.mergeFactor ?? 4,
      minimumMergeSize: options.minimumMergeSize ?? 1_000,
      compactionRatio: options.compactionRatio ?? 0.1,
      maxSegments: options.maxSegments ?? 10,
      indexThreshold: options.indexThreshold ?? 100_000,
      keepGenerations: options.keepGenerations ?? 2,
      garbageDelay: options.garbageDelay ?? 60_000,
      isolation: options.isolation ?? 'serializable',
      lockTimeout: options.lockTimeout ?? 60_000,
      maxRetries: options.maxRetries ?? 50,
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
    const segment = await dataset.writeSegment(1, serializeHdt(quads));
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
    const name = `seg-${pad(1)}-${token()}.hdt`;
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
   * Afterwards, segments may be merged.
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
   */
  public compact(): Promise<void> {
    return this.write(() => this.locked(this.options.isolation, async() => {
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
   * Close the files of the dataset.
   */
  public async close(): Promise<void> {
    await this.writing;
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
    const deleted = segments.map(() => new Set<number>());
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
    const inserted = new Map<string, RDF.Quad>();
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
    const segment = await this.writeSegment(generation, serializeHdt(inserted.values()), inserted.size);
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
    if (segments.length > this.options.maxSegments || changes > this.options.compactionRatio * live[largest]) {
      await this.mergeSegments(segments.map((segment, i) => i));
      return true;
    }
    // Other segments of a similar size are merged with each other
    const tiers = new Map<number, number[]>();
    for (const [ i, count ] of live.entries()) {
      if (i !== largest) {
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
    const merged = (await this.writeSegment(generation, catHdt(views), triples))!;
    const next = [ ...segments.filter((segment, i) => !inputs.includes(i)), merged ];
    // The largest segment comes first
    next.sort((left, right) => (right.triples - right.deleted) - (left.triples - left.deleted));
    await this.commit({ version: 1, generation, segments: next });
    await this.refresh();
  }

  /**
   * Write an HDT file as a segment of the given generation, with an index if it is large enough.
   * Small segments are kept in memory as well, so that they can be opened without reading them.
   * @param generation The generation.
   * @param chunks The bytes of the HDT file.
   * @param known The number of triples of the file, if it is known.
   * @return The segment, or undefined if it contains no triples, in which case nothing is written.
   */
  protected async writeSegment(
    generation: number,
    chunks: AsyncIterable<Uint8Array>,
    known?: number,
  ): Promise<IDatasetSegment | undefined> {
    if (known === 0) {
      return undefined;
    }
    const file = `seg-${pad(generation)}-${token()}.hdt`;
    const path = join(this.directory, file);
    const parts: Uint8Array[] = [];
    const small = known !== undefined && known < this.options.indexThreshold;
    await writeDurably(path, small ? collectChunks(chunks, parts) : chunks);
    if (small) {
      this.written.set(file, concatenate(parts));
      return { file, triples: known, deletions: [], deleted: 0 };
    }
    const document = await HdtDocument.fromFile(path, { index: false });
    try {
      const triples = document.triples.numTriples;
      if (triples === 0) {
        await rm(path);
        return undefined;
      }
      const segment: IDatasetSegment = { file, triples, deletions: [], deleted: 0 };
      if (triples >= this.options.indexThreshold) {
        segment.index = `${file}.index.v1-1`;
        await writeDurably(join(this.directory, segment.index), document.serializeIndex());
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
        const bytes = this.written.get(segment.file);
        this.written.delete(segment.file);
        // Indexes are loaded upfront, so that they can not be removed before they are needed
        document = bytes ?
          await HdtDocument.fromBuffer(bytes, this.options.document) :
          await HdtDocument.fromFile(join(this.directory, segment.file), {
            ...this.options.document,
            eagerIndex: Boolean(segment.index),
          });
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
    const used = new Set<string>();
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
        await rm(join(this.directory, name), { force: true });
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

/**
 * Write a new file, and synchronize it to disk.
 */
async function writeDurably(path: string, chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>): Promise<void> {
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
 * Acquire the lock of a dataset, which is a file that only one writer can create,
 * and which is taken over if the process that created it on this host no longer exists.
 * If two writers take over a lock at the same time, which is rare, commits still fail rather than conflict.
 * @return A function that releases the lock.
 */
async function acquireLock(directory: string, timeout: number): Promise<() => Promise<void>> {
  const path = join(directory, LOCK_FILE);
  const deadline = Date.now() + timeout;
  for (let wait = 1; ; wait = Math.min(wait * 2, 50)) {
    try {
      const handle = await open(path, 'wx');
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, host: hostname() }));
      } finally {
        await handle.close();
      }
      return () => rm(path, { force: true });
    } catch (error: unknown) {
      if ((<NodeJS.ErrnoException> error).code !== 'EEXIST') {
        throw error;
      }
    }
    if (await isAbandonedLock(path)) {
      await rm(path, { force: true });
      continue;
    }
    if (Date.now() >= deadline) {
      throw new Error(`Timed out waiting for the lock of the dataset in ${directory}`);
    }
    await new Promise(resolve => setTimeout(resolve, wait));
  }
}

/**
 * If the process that holds a lock on this host no longer exists.
 */
async function isAbandonedLock(path: string): Promise<boolean> {
  let holder: { pid: number; host: string };
  try {
    holder = <typeof holder> JSON.parse(await readFile(path, 'utf8'));
  } catch {
    // The lock is being written, or was released
    return false;
  }
  if (holder.host !== hostname()) {
    return false;
  }
  try {
    process.kill(holder.pid, 0);
    return false;
  } catch (error: unknown) {
    return (<NodeJS.ErrnoException> error).code === 'ESRCH';
  }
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
  const handle = await open(path, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}
