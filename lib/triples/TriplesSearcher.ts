import { PinSet } from '../io/PageCache';
import type { Steps } from '../util/Steps';
import { runSteps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';
import type { ITripleCount, ITripleIdBatch } from './TripleIdBatch';
import { createTripleIdBatch } from './TripleIdBatch';
import type { TriplesIndex } from './TriplesIndex';

/**
 * Options for searching triples.
 */
export interface ISearchOptions {
  offset: number;
  limit: number;
  batchSize: number;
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
 */
export class TriplesSearcher {
  public readonly triples: BitmapTriples;
  private readonly getIndexSteps: () => Steps<TriplesIndex | undefined>;
  // Buffers for decoded values, which are only used in between yields, so they can be shared by searches
  private bufferA = new Float64Array(64);
  private bufferB = new Float64Array(64);

  /**
   * @param triples The triples.
   * @param getIndexSteps Callback for the optional index, which is only invoked when needed.
   */
  public constructor(triples: BitmapTriples, getIndexSteps: () => Steps<TriplesIndex | undefined>) {
    this.triples = triples;
    this.getIndexSteps = getIndexSteps;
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
    const triples = this.triples;
    if (subject > 0) {
      if (subject > triples.numSubjects) {
        return { count: 0, exact: true };
      }
      const yFrom = triples.yStart(subject);
      const yTo = triples.yEndFrom(yFrom);
      if (predicate > 0) {
        const y = yield* triples.arrayY.binarySearchSteps(predicate, yFrom, yTo, pins);
        if (y < 0) {
          return { count: 0, exact: true };
        }
        const zFrom = triples.zStart(y);
        const zTo = triples.zEndFrom(zFrom);
        if (object > 0) {
          const z = yield* triples.arrayZ.binarySearchSteps(object, zFrom, zTo, pins);
          return { count: z < 0 ? 0 : 1, exact: true };
        }
        return { count: zTo - zFrom, exact: true };
      }
      const count = triples.zEnd(yTo - 1) - triples.zStart(yFrom);
      return { count, exact: object === 0 };
    }
    if (predicate === 0 && object === 0) {
      return { count: triples.numTriples, exact: true };
    }
    const index = yield* this.indexSteps();
    if (!index) {
      return { count: triples.numTriples, exact: false };
    }
    if (object > 0) {
      const [ from, to ] = yield* this.objectRangeSteps(index, object, predicate, pins);
      return { count: to - from, exact: true };
    }
    if (predicate > index.predicateCount.length) {
      return { count: 0, exact: true };
    }
    return { count: index.predicateCount.get(predicate - 1), exact: true };
  }

  /**
   * Search the triples matching the given pattern, as steps.
   */
  public* searchSteps(subject: number, predicate: number, object: number, options: ISearchOptions): SearchSteps {
    const triples = this.triples;
    if (options.limit <= 0) {
      return;
    }
    if (subject > 0) {
      if (subject > triples.numSubjects) {
        return;
      }
      const yFrom = triples.yStart(subject);
      const yTo = triples.yEndFrom(yFrom);
      if (predicate > 0) {
        yield* this.searchSubjectPredicate(subject, yFrom, yTo, predicate, object, options);
      } else if (object > 0) {
        yield* this.searchSubjectObject(subject, yFrom, yTo, object, options);
      } else {
        yield* this.searchSequential(triples.zStart(yFrom), triples.zEnd(yTo - 1), 0, 0, options);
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
    return yield* this.getIndexSteps();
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
      y = yield* triples.arrayY.binarySearchSteps(predicate, yFrom, yTo, pins);
      if (y >= 0) {
        zFrom = triples.zStart(y);
        zTo = triples.zEndFrom(zFrom);
      }
      if (y >= 0 && object > 0) {
        z = yield* triples.arrayZ.binarySearchSteps(object, zFrom, zTo, pins);
      }
    } finally {
      pins.release();
    }
    if (y >= 0 && object === 0) {
      yield* this.searchSequential(zFrom, zTo, 0, 0, options);
    } else if (z >= 0 && options.offset === 0) {
      const batch = createTripleIdBatch(1);
      batch.subjects[0] = subject;
      batch.predicates[0] = predicate;
      batch.objects[0] = object;
      batch.length = 1;
      yield batch;
    }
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
    const { arrayY, arrayZ, bitmapY, bitmapZ } = this.triples;
    const filtering = predicate > 0 || object > 0;
    let z = filtering ? zFrom : zFrom + options.offset;
    const end = filtering ? zTo : Math.min(zTo, z + options.limit);
    if (z >= end) {
      return;
    }
    let skip = filtering ? options.offset : 0;
    let remaining = options.limit;
    let y = this.triples.yOfZ(z);
    let subject = this.triples.subjectOfY(y);
    let zListEnd = bitmapZ.nextOne(z);
    let yListEnd = bitmapY.nextOne(y);
    const batch = createTripleIdBatch(Math.min(options.batchSize, end - z, remaining));
    const chunkSize = Math.min(options.batchSize, end - z);
    while (z < end && remaining > 0) {
      const chunkStart = z;
      const chunkEnd = Math.min(end, z + chunkSize);
      const yStart = y;
      const yEnd = this.triples.yOfZ(chunkEnd - 1) + 1;
      const pins = new PinSet();
      const loadingZ = arrayZ.ensure(z, chunkEnd, pins);
      const loadingY = arrayY.ensure(y, yEnd, pins);
      if (loadingZ ?? loadingY) {
        yield Promise.all([ loadingZ, loadingY ]).then(() => {});
      }
      const objects = this.getBufferA(chunkSize);
      const predicates = this.getBufferB(chunkSize + 1);
      arrayZ.decode(chunkStart, chunkEnd, objects, 0);
      arrayY.decode(yStart, yEnd, predicates, 0);
      let currentPredicate = predicates[0];
      let count = 0;
      for (; z < chunkEnd; z++) {
        const currentObject = objects[z - chunkStart];
        if (!filtering ||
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
            yListEnd = bitmapY.nextOne(y + 1);
          }
          y++;
          zListEnd = bitmapZ.nextOne(z + 1);
          currentPredicate = predicates[y - yStart];
        }
      }
      pins.release();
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
      const loading = arrayY.ensure(yFrom, yTo, pins);
      if (loading) {
        yield loading;
      }
      // Z lists of consecutive Y positions are consecutive
      let zTo = this.triples.zStart(yFrom);
      for (let y = yFrom; y < yTo && remaining > 0; y++) {
        const zFrom = zTo;
        zTo = this.triples.zEndFrom(zFrom);
        const z = yield* arrayZ.binarySearchSteps(object, zFrom, zTo, pins);
        if (z >= 0) {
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
    const { arrayZ } = this.triples;
    const { predicateArray, predicateBitmap } = index;
    const batchSize = Math.min(options.batchSize, options.limit);
    const batch = createTripleIdBatch(batchSize);
    let skip = options.offset;
    let remaining = options.limit;
    let i = predicate === 1 ? 0 : predicateBitmap.select1(predicate - 1) + 1;
    const end = predicateBitmap.select1(predicate) + 1;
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
    while (i < end && remaining > 0) {
      const chunkStart = i;
      const chunkEnd = Math.min(end, i + options.batchSize);
      const pins = new PinSet();
      try {
        const loading = predicateArray.ensure(i, chunkEnd, pins);
        if (loading) {
          yield loading;
        }

        // Determine the Z ranges of this chunk, taking into account the offset
        ranges.length = 0;
        let rangesSize = 0;
        const ys = this.getBufferA(chunkEnd - chunkStart);
        predicateArray.decode(chunkStart, chunkEnd, ys, 0);
        for (; i < chunkEnd && rangesSize < remaining; i++) {
          const y = ys[i - chunkStart];
          const zFrom = this.triples.zStart(y);
          const zTo = this.triples.zEndFrom(zFrom);
          if (skip >= zTo - zFrom) {
            skip -= zTo - zFrom;
          } else {
            ranges.push(y, zFrom + skip, zTo);
            rangesSize += zTo - zFrom - skip;
            skip = 0;
          }
        }
        const loads: Promise<void>[] = [];
        for (let r = 0; r < ranges.length; r += 3) {
          const rangeLoading = arrayZ.ensure(ranges[r + 1], ranges[r + 2], pins);
          if (rangeLoading) {
            loads.push(rangeLoading);
          }
        }
        if (loads.length > 0) {
          yield Promise.all(loads).then(() => {});
        }

        for (let r = 0; r < ranges.length && remaining > 0; r += 3) {
          const subject = this.triples.subjectOfY(ranges[r]);
          const zTo = ranges[r + 2];
          let z = ranges[r + 1];
          while (z < zTo && remaining > 0) {
            const n = Math.min(zTo - z, batchSize - count, remaining);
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
            if (count === batchSize) {
              batch.length = count;
              count = 0;
              yield batch;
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
    const { arrayY } = this.triples;
    const { objectArray } = index;
    const rangePins = new PinSet();
    let from: number;
    let to: number;
    try {
      [ from, to ] = yield* this.objectRangeSteps(index, object, predicate, rangePins);
    } finally {
      rangePins.release();
    }
    let i = from + options.offset;
    const end = Math.min(to, i + options.limit);
    if (i >= end) {
      return;
    }
    const batchSize = Math.min(options.batchSize, end - i);
    const batch = createTripleIdBatch(batchSize);
    while (i < end) {
      const chunkEnd = Math.min(end, i + batchSize);
      const count = chunkEnd - i;
      const pins = new PinSet();
      const loading = objectArray.ensure(i, chunkEnd, pins);
      if (loading) {
        yield loading;
      }
      let positions = this.getBufferA(count);
      objectArray.decode(i, chunkEnd, positions, 0);
      if (predicate === 0) {
        const loadingY = arrayY.ensureIndexes(positions, 0, count, pins);
        if (loadingY) {
          yield loadingY;
          // The shared buffer may have been used by other searches in the meantime
          positions = this.getBufferA(count);
          objectArray.decode(i, chunkEnd, positions, 0);
        }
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
    const from = object === 1 ? 0 : index.objectBitmap.select1(object - 1) + 1;
    const to = index.objectBitmap.select1(object) + 1;
    if (predicate === 0) {
      return [ from, to ];
    }
    return [
      yield* this.lowerBoundPredicate(index, from, to, predicate, pins),
      yield* this.lowerBoundPredicate(index, from, to, predicate + 1, pins),
    ];
  }

  /**
   * First position in the given object index range with a predicate that is not smaller than the given one.
   */
  protected* lowerBoundPredicate(
    index: TriplesIndex,
    from: number,
    to: number,
    predicate: number,
    pins: PinSet,
  ): Steps<number> {
    const { arrayY } = this.triples;
    let low = from;
    let high = to;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const loadingIndex = index.objectArray.ensure(mid, mid + 1, pins);
      if (loadingIndex) {
        yield loadingIndex;
      }
      const y = index.objectArray.get(mid);
      const loadingY = arrayY.ensure(y, y + 1, pins);
      if (loadingY) {
        yield loadingY;
      }
      if (arrayY.get(y) < predicate) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return low;
  }
}
