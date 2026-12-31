import { PinSet } from '../io/PageCache';
import { Bitmap } from '../structure/Bitmap';
import type { IPredicateCounts } from '../structure/CountsFile';
import type { LogArray } from '../structure/LogArray';
import { PagedBitmap } from '../structure/PagedBitmap';
import type { Steps } from '../util/Steps';
import { allSteps, loadedSynchronously, runSteps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';
import type { TripleDeletions } from './TripleDeletions';
import type { ITripleCount, ITripleIdBatch } from './TripleIdBatch';
import { createTripleIdBatch } from './TripleIdBatch';
import type { TriplesIndex } from './TriplesIndex';

// Positions of the object index that are compared per load when searching a predicate
const PREDICATE_PROBES = 8;
// Z values of a subject that are loaded together with its Y values, if they must be loaded
const SUBJECT_PREFETCH = 16_384;
// Positions of the object index of which subjects are loaded along with the predicates that bound them
const SPECULATED_MATCHES = 4_096;
// Entries of the predicate index that are read at once when counting distinct objects
const OBJECT_COUNT_BATCH = 65_536;
// Lists of Y positions of at most this many positions after the previous one of a search are found by scanning,
// in at most this many words
const NEAR_LISTS = 64;
const NEAR_WORDS = 8;
// Distinct objects per predicate id, for each index, which views of a document share
const distinctObjectCounts = new WeakMap<TriplesIndex, Map<number, number>>();

/**
 * Options for searching triples.
 */
export interface ISearchOptions {
  offset: number;
  limit: number;
  batchSize: number;
  /**
   * The size of batches, if they must not all be of the batch size.
   */
  sizer?: IBatchSizer;
}

/**
 * The size of the next batch of searches, which grows fourfold per batch up to the batch size,
 * so that searches of which only the first results are read stay cheap.
 * It can be made smaller while searches run, for example when their results are skipped.
 */
export interface IBatchSizer {
  size: number;
}

/**
 * Data that searches over subject ranges of the same pattern can share.
 */
export interface ISubjectRangeMemo {
  /**
   * The range of positions of the pattern in its index list.
   */
  list?: [ number, number ];
  /**
   * Positions in the index list of Y positions.
   */
  positions: Map<number, number>;
}

/**
 * Search steps, which yield batches of results, or promises when data must be loaded.
 */
export type SearchSteps = Generator<ITripleIdBatch | Promise<void>, void, undefined>;

/**
 * Searches triple patterns of ids, where 0 is a wildcard.
 * Results are produced in the same order as hdt-cpp.
 *
 * Searches are implemented as synchronous steps that only yield promises when data must be loaded,
 * so that searches over loaded data do not incur the overhead of asynchronous code.
 * Deleted triples are skipped, and are not counted.
 */
export class TriplesSearcher {
  public readonly triples: BitmapTriples;
  public readonly deletions: TripleDeletions | undefined;
  private readonly getIndexSteps: () => Steps<TriplesIndex | undefined>;
  private readonly counts: IPredicateCounts | undefined;
  // Buffers for decoded values, which are only used in between yields, so they can be shared by searches
  private bufferA = new Float64Array(64);
  private bufferB = new Float64Array(64);

  /**
   * @param triples The triples.
   * @param getIndexSteps Callback for the optional index, which is only invoked when needed.
   * @param deletions The deleted triples, if any.
   * @param counts The distinct subjects and objects of each predicate, such as of a counts file, if known.
   */
  public constructor(
    triples: BitmapTriples,
    getIndexSteps: () => Steps<TriplesIndex | undefined>,
    deletions?: TripleDeletions,
    counts?: IPredicateCounts,
  ) {
    this.triples = triples;
    this.getIndexSteps = getIndexSteps;
    this.counts = counts;
    // Deletions of no triples behave as no deletions
    this.deletions = deletions && deletions.count > 0 ? deletions : undefined;
  }

  /**
   * Count the triples matching the given pattern.
   */
  public count(subject: number, predicate: number, object: number): Promise<ITripleCount> {
    const pins = new PinSet();
    return runSteps(this.countSteps(subject, predicate, object, pins)).finally(() => pins.release());
  }

  /**
   * Search the triples matching the given pattern.
   */
  public async* search(
    subject: number,
    predicate: number,
    object: number,
    options: ISearchOptions,
  ): AsyncGenerator<ITripleIdBatch> {
    for (const step of this.searchSteps(subject, predicate, object, options)) {
      if (step instanceof Promise) {
        await step;
      } else {
        yield step;
      }
    }
  }

  /**
   * Count the triples matching the given pattern, as steps.
   */
  public* countSteps(subject: number, predicate: number, object: number, pins: PinSet): Steps<ITripleCount> {
    const { triples, deletions } = this;
    triples.useLoadedBitmaps();
    if (subject > 0) {
      if (subject > triples.numSubjects) {
        return { count: 0, exact: true };
      }
      const loadingY = triples.ensureYRange(subject, subject + 1, pins);
      if (loadingY) {
        yield loadingY;
      }
      const yFrom = triples.yStart(subject);
      const yTo = triples.yRangeEnd(subject, subject + 1, yFrom);
      if (predicate > 0) {
        const y = triples.arrayY.binarySearchResident(predicate, yFrom, yTo) ??
          (yield* triples.arrayY.binarySearchSteps(predicate, yFrom, yTo, pins));
        if (y < 0) {
          return { count: 0, exact: true };
        }
        const loadingZ = triples.ensureZRange(y, y + 1, pins);
        if (loadingZ) {
          yield loadingZ;
        }
        const zFrom = triples.zStart(y);
        const zTo = triples.zRangeEnd(y, y + 1, zFrom);
        if (object > 0) {
          const z = triples.arrayZ.binarySearchResident(object, zFrom, zTo) ??
          (yield* triples.arrayZ.binarySearchSteps(object, zFrom, zTo, pins));
          return { count: z < 0 || deletions?.has(z) ? 0 : 1, exact: true };
        }
        return { count: zTo - zFrom - (deletions?.countIn(zFrom, zTo) ?? 0), exact: true };
      }
      if (object > 0) {
        return { count: yield* this.countSubjectObjectSteps(yFrom, yTo, object, pins), exact: true };
      }
      const loadingZ = triples.ensureZRange(yFrom, yTo, pins);
      if (loadingZ) {
        yield loadingZ;
      }
      const zFrom = triples.zStart(yFrom);
      const zTo = triples.zRangeEnd(yFrom, yTo, zFrom);
      return { count: zTo - zFrom - (deletions?.countIn(zFrom, zTo) ?? 0), exact: true };
    }
    const deleted = deletions?.count ?? 0;
    if (predicate === 0 && object === 0) {
      return { count: triples.numTriples - deleted, exact: true };
    }
    const index = yield* this.indexSteps();
    if (!index) {
      return { count: triples.numTriples - deleted, exact: false };
    }
    if (object > 0) {
      const [ from, to ] = yield* this.objectRangeSteps(index, object, predicate, pins);
      return { count: to - from - (deletions?.countObject(object, predicate) ?? 0), exact: true };
    }
    if (predicate > index.predicateCount.length) {
      return { count: 0, exact: true };
    }
    return {
      count: index.predicateCount.get(predicate - 1) - (deletions?.countPredicate(predicate) ?? 0),
      exact: true,
    };
  }

  /**
   * Count the predicates of a subject that have the given object, as steps.
   * @param yFrom The first Y position of the subject.
   * @param yTo The end of the Y positions of the subject.
   * @param object The object.
   * @param pins Pins of the loaded data.
   */
  protected* countSubjectObjectSteps(yFrom: number, yTo: number, object: number, pins: PinSet): Steps<number> {
    const { triples, deletions } = this;
    // Z lists of consecutive Y positions are consecutive, and contain the object at most once
    let zTo = triples.paged ? yield* this.loadZListsSteps(yFrom, yTo, pins) : triples.zStart(yFrom);
    let count = 0;
    for (let y = yFrom; y < yTo; y++) {
      const zFrom = zTo;
      zTo = triples.zEndFrom(zFrom);
      const z = yield* triples.arrayZ.binarySearchSteps(object, zFrom, zTo, pins);
      if (z >= 0 && !deletions?.has(z)) {
        count++;
      }
    }
    return count;
  }

  /**
   * Search the triples matching the given pattern, as steps.
   */
  public* searchSteps(subject: number, predicate: number, object: number, options: ISearchOptions): SearchSteps {
    const triples = this.triples;
    triples.useLoadedBitmaps();
    if (options.limit <= 0) {
      return;
    }
    if (subject > 0) {
      if (subject > triples.numSubjects) {
        return;
      }
      const pins = triples.paged ? new PinSet() : undefined;
      let yFrom: number;
      let yTo: number;
      let zFrom = 0;
      let zTo = 0;
      try {
        const loadingY = triples.ensureYRange(subject, subject + 1, pins);
        if (loadingY) {
          yield loadingY;
        }
        yFrom = triples.yStart(subject);
        yTo = triples.yRangeEnd(subject, subject + 1, yFrom);
        if (predicate === 0 && object === 0) {
          const loadingZ = triples.ensureZRange(yFrom, yTo, pins);
          if (loadingZ) {
            yield loadingZ;
          }
          zFrom = triples.zStart(yFrom);
          zTo = triples.zRangeEnd(yFrom, yTo, zFrom);
        }
      } finally {
        pins?.release();
      }
      if (predicate > 0) {
        yield* this.searchSubjectPredicate(subject, yFrom, yTo, predicate, object, options);
      } else if (object > 0) {
        yield* this.searchSubjectObject(subject, yFrom, yTo, object, options);
      } else {
        yield* this.searchSubject(subject, yFrom, yTo, zFrom, zTo, options);
      }
      return;
    }
    if (predicate === 0 && object === 0) {
      yield* this.searchSequential(0, triples.numTriples, 0, 0, options);
      return;
    }
    const index = yield* this.indexSteps();
    if (!index) {
      yield* this.searchSequential(0, triples.numTriples, predicate, object, options);
    } else if (object > 0) {
      yield* this.searchObject(index, predicate, object, options);
    } else {
      yield* this.searchPredicate(index, predicate, options);
    }
  }

  /**
   * Search the triples of a pattern with a variable subject, of which the subject is in the given range,
   * as steps that produce them in the order of their subjects.
   * A pattern with only an object is not supported, since the object index orders its triples on predicate.
   * @param predicate The predicate id, or 0.
   * @param object The object id, or 0, which requires a predicate.
   * @param fromSubject First subject (inclusive).
   * @param toSubject Last subject (exclusive).
   * @param options Search options.
   * @param memo Data that searches of the same pattern can share.
   */
  public* searchSubjectRangeSteps(
    predicate: number,
    object: number,
    fromSubject: number,
    toSubject: number,
    options: ISearchOptions,
    memo: ISubjectRangeMemo,
  ): SearchSteps {
    const triples = this.triples;
    triples.useLoadedBitmaps();
    const to = Math.min(toSubject, triples.numSubjects + 1);
    if (fromSubject >= to) {
      return;
    }
    // Patterns without predicate and object do not need the index
    const index = predicate === 0 && object === 0 ? undefined : yield* this.indexSteps();
    const pins = new PinSet();
    let yFrom: number;
    let yTo: number;
    let zFrom = 0;
    let zTo = 0;
    try {
      const loadingY = triples.ensureYRange(fromSubject, to, pins);
      if (loadingY) {
        yield loadingY;
      }
      yFrom = triples.yStart(fromSubject);
      yTo = triples.yRangeEnd(fromSubject, to, yFrom);
      if (!index) {
        const loadingZ = triples.ensureZRange(yFrom, yTo, pins);
        if (loadingZ) {
          yield loadingZ;
        }
        zFrom = triples.zStart(yFrom);
        zTo = triples.zRangeEnd(yFrom, yTo, zFrom);
      }
    } finally {
      pins.release();
    }
    if (!index) {
      yield* this.searchSequential(zFrom, zTo, predicate, object, options);
      return;
    }

    // Positions in the list of the pattern, of which the Y positions are sorted
    let from: number;
    let end: number;
    try {
      if (!memo.list) {
        if (object > 0) {
          memo.list = yield* this.objectRangeSteps(index, object, predicate, pins);
        } else if (predicate > index.predicateBitmap.ones) {
          memo.list = [ 0, 0 ];
        } else {
          const loading = this.ensurePredicateRange(index, predicate, pins);
          if (loading) {
            yield loading;
          }
          memo.list = [ this.predicateStart(index, predicate), this.predicateStart(index, predicate + 1) ];
        }
      }
      const list = object > 0 ? index.objectArray : index.predicateArray;
      [ from, end ] = yield* allSteps([ yFrom, yTo ].map(y => this.listPositionSteps(list, y, memo, pins)));
    } finally {
      pins.release();
    }
    if (object > 0) {
      yield* this.searchObjectRange(index, predicate, object, from, end, options);
    } else {
      yield* this.searchPredicateRange(index, predicate, from, end, options);
    }
  }

  /**
   * The first position in the list of a memo of which the Y position is not smaller than the given one.
   */
  protected* listPositionSteps(list: LogArray, y: number, memo: ISubjectRangeMemo, pins: PinSet): Steps<number> {
    const [ from, to ] = memo.list!;
    let position = memo.positions.get(y);
    if (position === undefined) {
      position = yield* list.lowerBoundSteps(y, from, to, pins);
      memo.positions.set(y, position);
    }
    return position;
  }

  protected getBufferA(size: number): Float64Array {
    if (this.bufferA.length < size) {
      this.bufferA = new Float64Array(size);
    }
    return this.bufferA;
  }

  protected getBufferB(size: number): Float64Array {
    if (this.bufferB.length < size) {
      this.bufferB = new Float64Array(size);
    }
    return this.bufferB;
  }

  /**
   * Get the index, only yielding if it was not loaded before.
   */
  protected* indexSteps(): Steps<TriplesIndex | undefined> {
    const index = yield* this.getIndexSteps();
    index?.useLoadedBitmaps();
    return index;
  }

  /**
   * Find the triples of a subject and predicate, and optionally an object, like `searchSteps` without offset or limit,
   * for documents of which all data loads synchronously, without bitmaps in pages or deletions.
   * This avoids the overhead of steps for the lookups that joins do most.
   * @param subject The subject id.
   * @param predicate The predicate id.
   * @param object The object id, or 0.
   */
  public searchSubjectPredicateSynchronously(subject: number, predicate: number, object: number): ITripleIdBatch {
    const triples = this.triples;
    if (subject > triples.numSubjects) {
      return createTripleIdBatch(0);
    }
    const yFrom = triples.yStart(subject);
    const y = triples.arrayY.binarySearchSynchronously(predicate, yFrom, triples.yEndFrom(yFrom));
    if (y < 0) {
      return createTripleIdBatch(0);
    }
    const zFrom = triples.zStart(y);
    const zTo = triples.zEndFrom(zFrom);
    if (object > 0 && triples.arrayZ.binarySearchSynchronously(object, zFrom, zTo) < 0) {
      return createTripleIdBatch(0);
    }
    const count = object > 0 ? 1 : zTo - zFrom;
    const batch = createTripleIdBatch(count);
    batch.subjects.fill(subject, 0, count);
    batch.predicates.fill(predicate, 0, count);
    if (object > 0) {
      batch.objects[0] = object;
    } else {
      loadedSynchronously(triples.arrayZ.ensure(zFrom, zTo));
      triples.arrayZ.decode(zFrom, zTo, batch.objects, 0);
    }
    batch.length = count;
    return batch;
  }

  /**
   * Find the triples of a subject and predicate, and optionally an object.
   */
  protected* searchSubjectPredicate(
    subject: number,
    yFrom: number,
    yTo: number,
    predicate: number,
    object: number,
    options: ISearchOptions,
  ): SearchSteps {
    const triples = this.triples;
    const pins = new PinSet();
    let y: number;
    let z = -1;
    let zFrom = 0;
    let zTo = 0;
    try {
      let resident = triples.arrayY.binarySearchResident(predicate, yFrom, yTo);
      if (resident === undefined) {
        yield* this.loadSubjectSteps(yFrom, yTo, pins);
        resident = yield* triples.arrayY.binarySearchSteps(predicate, yFrom, yTo, pins);
      }
      y = resident;
      if (y >= 0) {
        const loadingZ = triples.ensureZRange(y, y + 1, pins);
        if (loadingZ) {
          yield loadingZ;
        }
        zFrom = triples.zStart(y);
        zTo = triples.zRangeEnd(y, y + 1, zFrom);
      }
      if (y >= 0 && object > 0) {
        z = triples.arrayZ.binarySearchResident(object, zFrom, zTo) ??
          (yield* triples.arrayZ.binarySearchSteps(object, zFrom, zTo, pins));
      }
    } finally {
      pins.release();
    }
    if (y >= 0 && object === 0) {
      if (this.fitsOneBatch(zFrom, zTo, options)) {
        const count = zTo - zFrom;
        // A list that fits one batch is decoded at once, which is faster than scanning it
        const batch = createTripleIdBatch(count);
        try {
          const loading = triples.arrayZ.ensure(zFrom, zTo, pins);
          if (loading) {
            yield loading;
          }
          batch.subjects.fill(subject, 0, count);
          batch.predicates.fill(predicate, 0, count);
          triples.arrayZ.decode(zFrom, zTo, batch.objects, 0);
        } finally {
          pins.release();
        }
        batch.length = count;
        if (options.sizer) {
          options.sizer.size = Math.min(count * 4, options.batchSize);
        }
        yield batch;
      } else {
        yield* this.searchSequential(zFrom, zTo, 0, 0, options);
      }
    } else if (z >= 0 && options.offset === 0 && !this.deletions?.has(z)) {
      const batch = createTripleIdBatch(1);
      batch.subjects[0] = subject;
      batch.predicates[0] = predicate;
      batch.objects[0] = object;
      batch.length = 1;
      yield batch;
    }
  }

  /**
   * If the triples of a Z range have no deletions and fit the first batch of a search without offset,
   * so that they can be decoded at once.
   */
  private fitsOneBatch(zFrom: number, zTo: number, options: ISearchOptions): boolean {
    return options.offset === 0 &&
      zTo - zFrom <= Math.min(options.limit, options.batchSize, options.sizer?.size ?? options.batchSize) &&
      (this.deletions?.countIn(zFrom, zTo) ?? 0) === 0;
  }

  /**
   * Find the triples of a subject, of which the Y and Z ranges are given.
   */
  protected* searchSubject(
    subject: number,
    yFrom: number,
    yTo: number,
    zFrom: number,
    zTo: number,
    options: ISearchOptions,
  ): SearchSteps {
    const { triples } = this;
    if (triples.paged || !this.fitsOneBatch(zFrom, zTo, options)) {
      yield* this.searchSequential(zFrom, zTo, 0, 0, options);
      return;
    }
    const count = zTo - zFrom;
    const { sizer } = options;
    // Triples that fit one batch are decoded at once, which is faster than scanning them
    const { arrayY, arrayZ, bitmapZ } = triples;
    const pins = new PinSet();
    const batch = createTripleIdBatch(count);
    try {
      const loadingY = arrayY.ensure(yFrom, yTo, pins);
      const loadingZ = arrayZ.ensure(zFrom, zTo, pins);
      if (loadingY ?? loadingZ) {
        yield Promise.all([ loadingY, loadingZ ]).then(() => {});
      }
      const { predicates } = batch;
      batch.subjects.fill(subject, 0, count);
      let z = zFrom;
      for (let y = yFrom; y < yTo; y++) {
        const end = bitmapZ.nextOne(z) + 1;
        predicates.fill(arrayY.get(y), z - zFrom, end - zFrom);
        z = end;
      }
      arrayZ.decode(zFrom, zTo, batch.objects, 0);
    } finally {
      pins.release();
    }
    batch.length = count;
    if (sizer) {
      sizer.size = Math.min(count * 4, options.batchSize);
    }
    yield batch;
  }

  /**
   * Make sure the Y values of a subject are loaded, and if they must be loaded,
   * load the Z range of the subject in parallel, and its Z values if that range is known,
   * which searches of its predicates or objects need next.
   */
  protected* loadSubjectSteps(yFrom: number, yTo: number, pins: PinSet): Steps<void> {
    const loadingY = this.triples.arrayY.ensure(yFrom, yTo, pins);
    if (!loadingY) {
      return;
    }
    const loadingZRange = this.triples.ensureZRange(yFrom, yTo, pins);
    const loadingZ = loadingZRange ? undefined : this.ensureSubjectZ(yFrom, yTo, pins);
    yield Promise.all([ loadingY, loadingZRange, loadingZ ]).then(() => {});
  }

  private ensureSubjectZ(yFrom: number, yTo: number, pins: PinSet): Promise<void> | undefined {
    const zFrom = this.triples.zStart(yFrom);
    const zTo = this.triples.zStart(yTo);
    return zTo - zFrom <= SUBJECT_PREFETCH ? this.triples.arrayZ.ensure(zFrom, zTo, pins) : undefined;
  }

  /**
   * Iterate over a range of Z positions, optionally filtering on predicate and object.
   */
  protected* searchSequential(
    zFrom: number,
    zTo: number,
    predicate: number,
    object: number,
    options: ISearchOptions,
  ): SearchSteps {
    const { arrayY, arrayZ, bitmapY, bitmapZ, paged } = this.triples;
    const deletions = this.deletions && this.deletions.countIn(zFrom, zTo) > 0 ? this.deletions : undefined;
    const filtering = predicate > 0 || object > 0 || deletions !== undefined;
    let z = filtering ? zFrom : zFrom + options.offset;
    const end = filtering ? zTo : Math.min(zTo, z + options.limit);
    if (z >= end) {
      return;
    }
    let skip = filtering ? options.offset : 0;
    let remaining = options.limit;
    let y: number;
    let subject: number;
    const startPins = this.triples.paged ? new PinSet() : undefined;
    try {
      const loadingZ = bitmapZ.ensureBits(Math.max(0, z - 1), z, startPins);
      if (loadingZ) {
        yield loadingZ;
      }
      y = this.triples.yOfZ(z);
      const loadingY = bitmapY.ensureBits(Math.max(0, y - 1), y, startPins);
      if (loadingY) {
        yield loadingY;
      }
      subject = this.triples.subjectOfY(y);
    } finally {
      startPins?.release();
    }
    let nextDeleted = deletions ? deletions.next(z) : Number.POSITIVE_INFINITY;
    const maxChunkSize = Math.min(options.batchSize, end - z);
    const sizer = options.sizer ?? { size: maxChunkSize };
    // Batches grow along with chunks, since searches that skip ahead are often only read briefly
    let batch = createTripleIdBatch(Math.min(sizer.size, maxChunkSize, remaining));
    while (z < end && remaining > 0) {
      const chunkSize = Math.min(sizer.size, maxChunkSize);
      if (batch.subjects.length < Math.min(chunkSize, remaining)) {
        batch = createTripleIdBatch(Math.min(chunkSize, remaining));
      }
      const chunkStart = z;
      const chunkEnd = Math.min(end, z + chunkSize);
      const yStart = y;
      const pins = new PinSet();
      const loadingEndsZ = bitmapZ.ensureBits(Math.max(0, z - 1), chunkEnd, pins);
      if (loadingEndsZ) {
        yield loadingEndsZ;
      }
      const yEnd = this.triples.yOfZ(chunkEnd - 1) + 1;
      const loadingZ = arrayZ.ensure(z, chunkEnd, pins);
      const loadingY = arrayY.ensure(y, yEnd, pins);
      const loadingEndsY = bitmapY.ensureBits(y, yEnd, pins);
      if (loadingZ ?? loadingY ?? loadingEndsY) {
        yield Promise.all([ loadingZ, loadingY, loadingEndsY ]).then(() => {});
      }
      // List ends are only searched within the chunk, of which the bits are loaded
      let zListEnd = bitmapZ.nextOneBefore(z, chunkEnd);
      let yListEnd = bitmapY.nextOneBefore(y, yEnd);
      const objects = this.getBufferA(chunkSize);
      const predicates = this.getBufferB(chunkSize + 1);
      arrayZ.decode(chunkStart, chunkEnd, objects, 0);
      arrayY.decode(yStart, yEnd, predicates, 0);
      let currentPredicate = predicates[0];
      let count = 0;
      for (; z < chunkEnd; z++) {
        const currentObject = objects[z - chunkStart];
        if (z === nextDeleted) {
          nextDeleted = deletions!.next(z + 1);
        } else if (!filtering ||
          ((predicate === 0 || currentPredicate === predicate) && (object === 0 || currentObject === object))) {
          if (skip > 0) {
            skip--;
          } else {
            batch.subjects[count] = subject;
            batch.predicates[count] = currentPredicate;
            batch.objects[count++] = currentObject;
            if (--remaining === 0) {
              break;
            }
          }
        }
        if (z === zListEnd) {
          if (y === yListEnd) {
            subject++;
            // Loaded bitmaps find the end directly, which can be beyond the chunk
            yListEnd = paged ? bitmapY.nextOneBefore(y + 1, yEnd) : bitmapY.nextOne(y + 1);
          }
          y++;
          zListEnd = paged ? bitmapZ.nextOneBefore(z + 1, chunkEnd) : bitmapZ.nextOne(z + 1);
          currentPredicate = predicates[y - yStart];
        }
      }
      pins.release();
      sizer.size = Math.min(chunkSize * 4, options.batchSize);
      if (count > 0) {
        batch.length = count;
        yield batch;
      }
    }
  }

  /**
   * Find an object in each predicate list of a subject.
   */
  protected* searchSubjectObject(
    subject: number,
    yFrom: number,
    yTo: number,
    object: number,
    options: ISearchOptions,
  ): SearchSteps {
    const { arrayY, arrayZ } = this.triples;
    const batchSize = Math.min(options.batchSize, yTo - yFrom, options.limit);
    const batch = createTripleIdBatch(batchSize);
    let skip = options.offset;
    let remaining = options.limit;
    let count = 0;
    const pins = new PinSet();
    try {
      yield* this.loadSubjectSteps(yFrom, yTo, pins);
      // Z lists of consecutive Y positions are consecutive
      let zTo = this.triples.paged ? yield* this.loadZListsSteps(yFrom, yTo, pins) : this.triples.zStart(yFrom);
      for (let y = yFrom; y < yTo && remaining > 0; y++) {
        const zFrom = zTo;
        zTo = this.triples.zEndFrom(zFrom);
        const z = arrayZ.binarySearchResident(object, zFrom, zTo) ??
          (yield* arrayZ.binarySearchSteps(object, zFrom, zTo, pins));
        if (z >= 0 && !this.deletions?.has(z)) {
          if (skip > 0) {
            skip--;
          } else {
            batch.subjects[count] = subject;
            batch.predicates[count] = arrayY.get(y);
            batch.objects[count++] = object;
            remaining--;
            if (count === batchSize) {
              batch.length = count;
              count = 0;
              yield batch;
            }
          }
        }
      }
    } finally {
      pins.release();
    }
    if (count > 0) {
      batch.length = count;
      yield batch;
    }
  }

  /**
   * Iterate over all triples of a predicate, using the predicate index.
   */
  protected* searchPredicate(index: TriplesIndex, predicate: number, options: ISearchOptions): SearchSteps {
    if (predicate > index.predicateBitmap.ones) {
      return;
    }
    const pins = new PinSet();
    const loading = this.ensurePredicateRange(index, predicate, pins);
    if (loading) {
      try {
        yield loading;
      } finally {
        pins.release();
      }
    }
    const from = this.predicateStart(index, predicate);
    const to = this.predicateStart(index, predicate + 1);
    pins.release();
    yield* this.searchPredicateRange(index, predicate, from, to, options);
  }

  /**
   * Count the distinct subjects of a predicate, which are its Y positions in the predicate index, as steps.
   * Deletions are not taken into account.
   * @param predicate The id of a predicate.
   * @return The count, or undefined if it is not known and there is no index.
   */
  public* countPredicateSubjectsSteps(predicate: number): Steps<number | undefined> {
    if (this.counts) {
      return this.counts.subjects[predicate - 1] ?? 0;
    }
    const index = yield* this.indexSteps();
    if (!index) {
      return undefined;
    }
    if (predicate > index.predicateBitmap.ones) {
      return 0;
    }
    const pins = new PinSet();
    try {
      const loading = this.ensurePredicateRange(index, predicate, pins);
      if (loading) {
        yield loading;
      }
      return this.predicateStart(index, predicate + 1) - this.predicateStart(index, predicate);
    } finally {
      pins.release();
    }
  }

  /**
   * Count the distinct objects of a predicate, as steps.
   * Unless they are known, such as from a counts file or from generating the index,
   * each predicate is counted when it is first needed, and its count is kept for later calls.
   * Deletions are not taken into account.
   * @param predicate The id of a predicate.
   * @return The count, or undefined if it is not known and there is no index.
   */
  public* countPredicateObjectsSteps(predicate: number): Steps<number | undefined> {
    if (this.counts) {
      return this.counts.objects[predicate - 1] ?? 0;
    }
    const index = yield* this.indexSteps();
    if (!index) {
      return undefined;
    }
    if (index.distinctObjects) {
      return index.distinctObjects[predicate] ?? 0;
    }
    let counts = distinctObjectCounts.get(index);
    if (!counts) {
      counts = new Map();
      distinctObjectCounts.set(index, counts);
    }
    let count = counts.get(predicate);
    if (count === undefined) {
      count = yield* this.countObjectsOfPredicateSteps(index, predicate);
      counts.set(predicate, count);
    }
    return count;
  }

  /**
   * The distinct subjects and objects of all predicates, as steps, of which those that are not known are counted.
   * Deletions are not taken into account.
   * @param numPredicates The number of predicates.
   * @return The counts, or undefined if they are not known and there is no index.
   */
  public* predicateCountsSteps(numPredicates: number): Steps<IPredicateCounts | undefined> {
    const counts = { subjects: new Float64Array(numPredicates), objects: new Float64Array(numPredicates) };
    for (let predicate = 1; predicate <= numPredicates; predicate++) {
      const subjects = yield* this.countPredicateSubjectsSteps(predicate);
      if (subjects === undefined) {
        return undefined;
      }
      counts.subjects[predicate - 1] = subjects;
      counts.objects[predicate - 1] = (yield* this.countPredicateObjectsSteps(predicate))!;
    }
    return counts;
  }

  /**
   * Count the distinct objects of a predicate from its triples, which the predicate index lists by Y position.
   * This reads only the triples of the predicate, instead of the whole object index.
   * @return The count.
   */
  protected* countObjectsOfPredicateSteps(index: TriplesIndex, predicate: number): Steps<number> {
    if (predicate > index.predicateBitmap.ones) {
      return 0;
    }
    const pins = new PinSet();
    try {
      const loading = this.ensurePredicateRange(index, predicate, pins);
      if (loading) {
        yield loading;
      }
    } finally {
      pins.release();
    }
    const from = this.predicateStart(index, predicate);
    const to = this.predicateStart(index, predicate + 1);
    const { arrayZ, bitmapZ, paged } = this.triples;
    const { predicateArray } = index;
    // Objects are marked in a bitmap, unless it would take more than 4 bytes per triple
    const words = Math.ceil((2 ** arrayZ.bits) / 32);
    const marks = index.predicateCount.get(predicate - 1) >= words ? new Uint32Array(words) : undefined;
    const seen = marks ? undefined : new Set<number>();
    const zRanges: number[] = [];
    let count = 0;
    for (let start = from; start < to; start += OBJECT_COUNT_BATCH) {
      const end = Math.min(to, start + OBJECT_COUNT_BATCH);
      const chunkPins = new PinSet();
      try {
        const loading = predicateArray.ensure(start, end, chunkPins);
        if (loading) {
          yield loading;
        }
        const ys = paged ?
          yield* this.decodePagedYsSteps(predicateArray, start, end, chunkPins) :
          this.getBufferA(end - start);
        if (!paged) {
          predicateArray.decode(start, end, ys, 0);
        }
        zRanges.length = 0;
        for (let i = 0; i < end - start; i++) {
          const zFrom = this.triples.zStart(ys[i]);
          // The data of paged bitmaps is only loaded for the end of the list
          zRanges.push(zFrom, paged ? bitmapZ.nextOneFrom(zFrom, ys[i] + 1) + 1 : this.triples.zEndFrom(zFrom));
        }
        const loadingZ = arrayZ.ensureRanges(zRanges, chunkPins);
        if (loadingZ) {
          yield loadingZ;
        }
        for (let r = 0; r < zRanges.length; r += 2) {
          for (let z = zRanges[r]; z < zRanges[r + 1]; z++) {
            const object = arrayZ.get(z);
            if (marks) {
              const bit = 1 << (object & 31);
              const word = object >>> 5;
              if ((marks[word] & bit) === 0) {
                marks[word] |= bit;
                count++;
              }
            } else if (!seen!.has(object)) {
              seen!.add(object);
              count++;
            }
          }
        }
      } finally {
        chunkPins.release();
      }
    }
    return count;
  }

  /**
   * Make sure that the range of a predicate in the predicate index can be computed via `predicateStart`.
   */
  protected ensurePredicateRange(index: TriplesIndex, predicate: number, pins: PinSet): Promise<void> | undefined {
    const starts = index.predicateBitmap.ensureSelect(predicate - 1, pins);
    const ends = index.predicateBitmap.ensureSelect(predicate, pins);
    return starts ?? ends ? Promise.all([ starts, ends ]).then(() => {}) : undefined;
  }

  /**
   * The first position of a predicate in the predicate index, which is the end of the one before it.
   */
  protected predicateStart(index: TriplesIndex, predicate: number): number {
    return predicate === 1 ? 0 : index.predicateBitmap.select1(predicate - 1) + 1;
  }

  /**
   * Load the data of paged bitmaps for the Z lists of a range of Y positions, which are consecutive.
   * @return The start of the first list.
   */
  protected* loadZListsSteps(yFrom: number, yTo: number, pins: PinSet): Steps<number> {
    const loadingRange = this.triples.ensureZRange(yFrom, yTo, pins);
    if (loadingRange) {
      yield loadingRange;
    }
    const zStart = this.triples.zStart(yFrom);
    const loadingEnds = this.triples.bitmapZ.ensureBits(zStart, this.triples.zRangeEnd(yFrom, yTo, zStart), pins);
    if (loadingEnds) {
      yield loadingEnds;
    }
    return zStart;
  }

  /**
   * Decode Y positions of a list of an index, and load the data of paged bitmaps for their Z ranges and subjects.
   * This is kept out of the loops that use them, so that those stay small enough to be optimized well.
   * @return The Y positions, in the shared buffer A.
   */
  protected* decodePagedYsSteps(list: LogArray, from: number, to: number, pins: PinSet): Steps<Float64Array> {
    let ys = this.getBufferA(to - from);
    list.decode(from, to, ys, 0);
    const loadingRanges = this.triples.ensureZRanges(ys, 0, to - from, pins);
    const loadingSubjects = this.triples.ensureSubjects(ys, 0, to - from, pins);
    if (loadingRanges ?? loadingSubjects) {
      yield Promise.all([ loadingRanges, loadingSubjects ]).then(() => {});
      // The shared buffer may have been used by other searches in the meantime
      ys = this.getBufferA(to - from);
      list.decode(from, to, ys, 0);
    }
    return ys;
  }

  /**
   * Iterate over the triples of a predicate in a range of positions of the predicate index.
   */
  protected* searchPredicateRange(
    index: TriplesIndex,
    predicate: number,
    from: number,
    to: number,
    options: ISearchOptions,
  ): SearchSteps {
    const { arrayZ, paged } = this.triples;
    const { deletions } = this;
    const { predicateArray } = index;
    const batchSize = Math.min(options.batchSize, options.limit);
    const sizer = options.sizer ?? { size: batchSize };
    let size = Math.min(sizer.size, batchSize);
    let batch = createTripleIdBatch(size);
    let skip = options.offset;
    let remaining = options.limit;
    let i = from;
    const end = to;
    if (skip > 0) {
      // Entries for the offset are loaded at once instead of per batch, estimated via the triples per entry
      const triplesPerEntry = index.predicateCount.get(predicate - 1) / (end - i);
      const prefetchEnd = Math.min(end, i + Math.ceil((skip / triplesPerEntry) * 1.25) + options.batchSize);
      const loading = predicateArray.ensure(i, prefetchEnd);
      if (loading) {
        yield loading;
      }
    }
    const ranges: number[] = [];
    let count = 0;
    // Resident bitmaps find the start of lists near the previous one by scanning
    const nearBitmap = this.triples.bitmapZ instanceof Bitmap ? this.triples.bitmapZ : undefined;
    let previousY = -1;
    let previousEnd = 0;
    while (i < end && remaining > 0) {
      const chunkStart = i;
      const chunkEnd = Math.min(end, i + size);
      const pins = new PinSet();
      try {
        const loading = predicateArray.ensure(i, chunkEnd, pins);
        if (loading) {
          yield loading;
        }

        // Determine the Z ranges of this chunk, taking into account the offset
        ranges.length = 0;
        let rangesSize = 0;
        const ys = paged ?
          yield* this.decodePagedYsSteps(predicateArray, chunkStart, chunkEnd, pins) :
          this.getBufferA(chunkEnd - chunkStart);
        if (!paged) {
          predicateArray.decode(chunkStart, chunkEnd, ys, 0);
        }
        for (; i < chunkEnd && rangesSize < remaining; i++) {
          const y = ys[i - chunkStart];
          // The list of a Y position that is shortly after the previous one starts a few ones after the previous list
          let near = -1;
          if (nearBitmap && previousY >= 0 && y > previousY && y - previousY <= NEAR_LISTS) {
            near = y === previousY + 1 ?
              previousEnd - 1 :
              nearBitmap.nextOnes(previousEnd, y - previousY - 1, NEAR_WORDS);
          }
          const zFrom = near >= 0 ? near + 1 : this.triples.zStart(y);
          // The data of paged bitmaps is only loaded for the end of the list
          const zTo = paged ? this.triples.bitmapZ.nextOneFrom(zFrom, y + 1) + 1 : this.triples.zEndFrom(zFrom);
          previousY = y;
          previousEnd = zTo;
          const deleted = deletions?.countIn(zFrom, zTo) ?? 0;
          if (skip >= zTo - zFrom - deleted) {
            skip -= zTo - zFrom - deleted;
          } else {
            let start = zFrom + skip;
            if (deleted > 0) {
              // The offset only counts triples that are not deleted
              start = zFrom;
              for (; skip > 0; start++) {
                if (!deletions!.has(start)) {
                  skip--;
                }
              }
            }
            ranges.push(y, start, zTo);
            rangesSize += zTo - start;
            skip = 0;
          }
        }
        const zRanges: number[] = [];
        for (let r = 0; r < ranges.length; r += 3) {
          zRanges.push(ranges[r + 1], ranges[r + 2]);
        }
        const loadingZ = arrayZ.ensureRanges(zRanges, pins);
        if (loadingZ) {
          yield loadingZ;
        }

        for (let r = 0; r < ranges.length && remaining > 0; r += 3) {
          const subject = this.triples.subjectOfY(ranges[r]);
          const zTo = ranges[r + 2];
          let z = ranges[r + 1];
          const rangeDeletions = deletions && deletions.countIn(z, zTo) > 0 ? deletions : undefined;
          while (z < zTo && remaining > 0) {
            // Triples are produced in runs in between deleted ones
            if (rangeDeletions?.has(z)) {
              z++;
              continue;
            }
            const runEnd = rangeDeletions ? Math.min(zTo, rangeDeletions.next(z)) : zTo;
            const n = Math.min(runEnd - z, size - count, remaining);
            // Most lists are short, for which decoding a range is slower than reading values directly
            if (n < 16) {
              for (let k = 0; k < n; k++) {
                batch.subjects[count + k] = subject;
                batch.predicates[count + k] = predicate;
                batch.objects[count + k] = arrayZ.get(z + k);
              }
            } else {
              arrayZ.decode(z, z + n, batch.objects, count);
              batch.subjects.fill(subject, count, count + n);
              batch.predicates.fill(predicate, count, count + n);
            }
            count += n;
            z += n;
            remaining -= n;
            if (count === size) {
              batch.length = count;
              count = 0;
              sizer.size = Math.min(size * 4, batchSize);
              yield batch;
              size = Math.min(sizer.size, batchSize);
              if (batch.subjects.length < size) {
                batch = createTripleIdBatch(size);
              }
            }
          }
        }
      } finally {
        pins.release();
      }
    }
    if (count > 0) {
      batch.length = count;
      yield batch;
    }
  }

  /**
   * Iterate over all triples of an object, optionally with a given predicate, using the object index.
   */
  protected* searchObject(
    index: TriplesIndex,
    predicate: number,
    object: number,
    options: ISearchOptions,
  ): SearchSteps {
    const rangePins = new PinSet();
    let from: number;
    let to: number;
    try {
      [ from, to ] = yield* this.objectRangeSteps(index, object, predicate, rangePins);
    } finally {
      rangePins.release();
    }
    yield* this.searchObjectRange(index, predicate, object, from, to, options);
  }

  /**
   * Iterate over the triples of an object, optionally with a given predicate,
   * in a range of positions of the object index.
   */
  protected* searchObjectRange(
    index: TriplesIndex,
    predicate: number,
    object: number,
    from: number,
    to: number,
    options: ISearchOptions,
  ): SearchSteps {
    if (this.deletions && this.deletions.countObject(object, predicate) > 0) {
      yield* this.searchObjectRangeWithDeletions(index, predicate, object, from, to, options, this.deletions);
      return;
    }
    const { arrayY } = this.triples;
    const { objectArray } = index;
    let i = from + options.offset;
    const end = Math.min(to, i + options.limit);
    if (i >= end) {
      return;
    }
    const batchSize = Math.min(options.batchSize, end - i);
    const sizer = options.sizer ?? { size: batchSize };
    let batch = createTripleIdBatch(Math.min(sizer.size, batchSize));
    while (i < end) {
      const size = Math.min(sizer.size, batchSize);
      const chunkEnd = Math.min(end, i + size);
      const count = chunkEnd - i;
      if (batch.subjects.length < count) {
        batch = createTripleIdBatch(count);
      }
      sizer.size = Math.min(size * 4, batchSize);
      const pins = new PinSet();
      const loading = objectArray.ensure(i, chunkEnd, pins);
      if (loading) {
        yield loading;
      }
      let positions = this.getBufferA(count);
      objectArray.decode(i, chunkEnd, positions, 0);
      const loadingY = predicate === 0 ? arrayY.ensureIndexes(positions, 0, count, pins) : undefined;
      const loadingSubjects = this.triples.ensureSubjects(positions, 0, count, pins);
      if (loadingY ?? loadingSubjects) {
        yield Promise.all([ loadingY, loadingSubjects ]).then(() => {});
        // The shared buffer may have been used by other searches in the meantime
        positions = this.getBufferA(count);
        objectArray.decode(i, chunkEnd, positions, 0);
      }
      for (let j = 0; j < count; j++) {
        const y = positions[j];
        batch.subjects[j] = this.triples.subjectOfY(y);
        batch.predicates[j] = predicate === 0 ? arrayY.get(y) : predicate;
        batch.objects[j] = object;
      }
      pins.release();
      i = chunkEnd;
      batch.length = count;
      yield batch;
    }
  }

  /**
   * Iterate over the triples of an object like `searchObjectRange`, skipping deleted ones,
   * which are identified by their Y position and object.
   */
  protected* searchObjectRangeWithDeletions(
    index: TriplesIndex,
    predicate: number,
    object: number,
    from: number,
    to: number,
    options: ISearchOptions,
    deletions: TripleDeletions,
  ): SearchSteps {
    const { arrayY } = this.triples;
    const { objectArray } = index;
    let skip = options.offset;
    let remaining = options.limit;
    const batchSize = Math.min(options.batchSize, to - from);
    const sizer = options.sizer ?? { size: batchSize };
    let batch = createTripleIdBatch(Math.min(sizer.size, batchSize));
    let i = from;
    while (i < to && remaining > 0) {
      const size = Math.min(sizer.size, batchSize);
      const chunkEnd = Math.min(to, i + size);
      if (batch.subjects.length < size) {
        batch = createTripleIdBatch(size);
      }
      sizer.size = Math.min(size * 4, batchSize);
      let count = 0;
      const pins = new PinSet();
      try {
        const loading = objectArray.ensure(i, chunkEnd, pins);
        if (loading) {
          yield loading;
        }
        // Not the shared buffer, since loading predicates may yield to other searches
        const ys = new Float64Array(chunkEnd - i);
        objectArray.decode(i, chunkEnd, ys, 0);
        const loadingSubjects = this.triples.ensureSubjects(ys, 0, ys.length, pins);
        if (loadingSubjects) {
          yield loadingSubjects;
        }
        for (const y of ys) {
          if (deletions.hasObject(y, object)) {
            continue;
          }
          if (skip > 0) {
            skip--;
            continue;
          }
          if (predicate === 0) {
            const loadingY = arrayY.ensure(y, y + 1, pins);
            if (loadingY) {
              yield loadingY;
            }
          }
          batch.subjects[count] = this.triples.subjectOfY(y);
          batch.predicates[count] = predicate === 0 ? arrayY.get(y) : predicate;
          batch.objects[count++] = object;
          if (--remaining === 0) {
            break;
          }
        }
      } finally {
        pins.release();
      }
      i = chunkEnd;
      if (count > 0) {
        batch.length = count;
        yield batch;
      }
    }
  }

  /**
   * Determine the range in the object index for the given object and optional predicate.
   * @return Start (inclusive) and end (exclusive) positions.
   */
  protected* objectRangeSteps(
    index: TriplesIndex,
    object: number,
    predicate: number,
    pins: PinSet,
  ): Steps<[number, number]> {
    if (object > index.objectBitmap.ones) {
      return [ 0, 0 ];
    }
    const starts = index.objectBitmap.ensureSelect(object - 1, pins);
    const ends = index.objectBitmap.ensureSelect(object, pins);
    if (starts ?? ends) {
      yield Promise.all([ starts, ends, this.speculateObject(index, object, pins) ]).then(() => {});
    }
    const from = object === 1 ? 0 : index.objectBitmap.select1(object - 1) + 1;
    const to = index.objectBitmap.select1(object) + 1;
    if (predicate === 0) {
      return [ from, to ];
    }
    const [ start, end ] = yield* this.lowerBoundsPredicate(index, from, to, [ predicate, predicate + 1 ], pins);
    return [ start, end ];
  }

  /**
   * Start loading the part of the object index that an object can span, while its range is loaded,
   * if that costs less than another read of the source.
   */
  protected speculateObject(index: TriplesIndex, object: number, pins: PinSet): Promise<void> | undefined {
    const { objectBitmap, objectArray } = index;
    const cost = objectArray.region.source.readCost;
    if (!cost || !(objectBitmap instanceof PagedBitmap)) {
      return undefined;
    }
    const from = objectBitmap.selectBounds(object - 1)[0] + 1;
    const to = Math.min(objectArray.length, objectBitmap.selectBounds(object)[1] + 1);
    return ((to - from) * objectArray.bits) / 8 <= cost ? objectArray.ensure(from, to, pins) : undefined;
  }

  /**
   * If the predicates of all given positions of the object index can be loaded at once
   * for less than the cost of another read, which is checked only if the entries are loaded.
   */
  protected cheapPredicates(objectArray: LogArray, from: number, to: number): boolean {
    const { arrayY } = this.triples;
    const cost = arrayY.region.source.readCost;
    if (!cost || to - from <= PREDICATE_PROBES || to - from > SPECULATED_MATCHES) {
      return false;
    }
    const { region } = arrayY;
    const pages = new Set<number>();
    for (let i = from; i < to; i++) {
      if (!objectArray.isLoaded(i)) {
        return false;
      }
      const page = Math.floor((objectArray.get(i) * arrayY.bits) / 8 / region.pageSize);
      if (!region.pages[page]) {
        pages.add(page);
      }
    }
    return pages.size * region.pageSize <= cost;
  }

  /**
   * Start loading the subjects of the positions that can still match, from the first to the last remaining position,
   * if their index entries are loaded, and if that costs less than another read.
   * Searches of the matches need them next.
   */
  protected speculateMatchSubjects(
    objectArray: LogArray,
    lows: number[],
    highs: number[],
    pins: PinSet,
  ): Promise<void> | undefined {
    const from = Math.min(...lows);
    const to = Math.max(...highs);
    if (to - from > SPECULATED_MATCHES) {
      return undefined;
    }
    const ys = new Float64Array(to - from);
    for (let i = from; i < to; i++) {
      if (!objectArray.isLoaded(i)) {
        return undefined;
      }
      ys[i - from] = objectArray.get(i);
    }
    return this.triples.speculateSubjectsOf(ys, pins);
  }

  /**
   * First positions in the given object index range with a predicate that is not smaller than each given one.
   * Since every comparison may need to load a value of the Y array,
   * several positions are compared per load if loading is needed.
   */
  protected* lowerBoundsPredicate(
    index: TriplesIndex,
    from: number,
    to: number,
    predicates: number[],
    pins: PinSet,
  ): Steps<number[]> {
    const { arrayY } = this.triples;
    const { objectArray } = index;
    const lows = predicates.map(() => from);
    const highs = predicates.map(() => to);
    for (;;) {
      // Binary search while the values are loaded
      for (const [ i, predicate ] of predicates.entries()) {
        while (lows[i] < highs[i]) {
          const mid = Math.floor((lows[i] + highs[i]) / 2);
          if (!objectArray.isLoaded(mid) || !arrayY.isLoaded(objectArray.get(mid))) {
            break;
          }
          if (arrayY.get(objectArray.get(mid)) < predicate) {
            lows[i] = mid + 1;
          } else {
            highs[i] = mid;
          }
        }
      }
      // Since this must wait for data anyway, several positions per range are compared per load
      const probes: number[][] = [];
      const ranges: number[] = [];
      const compareAll = this.cheapPredicates(objectArray, Math.min(...lows), Math.max(...highs));
      for (const [ i, low ] of lows.entries()) {
        const high = highs[i];
        const targetProbes: number[] = [];
        if (compareAll || high - low <= PREDICATE_PROBES) {
          for (let position = low; position < high; position++) {
            targetProbes.push(position);
          }
        } else {
          for (let j = 1; j <= PREDICATE_PROBES; j++) {
            targetProbes.push(low + Math.floor(((high - low) * j) / (PREDICATE_PROBES + 1)));
          }
        }
        for (const position of targetProbes) {
          ranges.push(position, position + 1);
        }
        probes.push(targetProbes);
      }
      if (ranges.length === 0) {
        return lows;
      }
      const loadingIndex = objectArray.ensureRanges(ranges, pins);
      if (loadingIndex) {
        yield loadingIndex;
      }
      const ys = new Float64Array(ranges.length / 2);
      for (let j = 0; j < ys.length; j++) {
        ys[j] = objectArray.get(ranges[j * 2]);
      }
      const loadingY = arrayY.ensureIndexes(ys, 0, ys.length, pins);
      if (loadingY) {
        const loadingSubjects = this.speculateMatchSubjects(objectArray, lows, highs, pins);
        yield Promise.all([ loadingY, loadingSubjects ]).then(() => {});
      }
      for (const [ i, targetProbes ] of probes.entries()) {
        for (const position of targetProbes) {
          if (arrayY.get(objectArray.get(position)) < predicates[i]) {
            lows[i] = position + 1;
          } else {
            highs[i] = position;
            break;
          }
        }
      }
    }
  }
}
