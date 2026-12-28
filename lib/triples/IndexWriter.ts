import { ControlInformationType, serializeControlInformation } from '../format/ControlInformation';
import { PinSet } from '../io/PageCache';
import type { IBitmap } from '../structure/Bitmap';
import { dataLengthOf, serializeBitmapHeader } from '../structure/Bitmap';
import type { IPredicateCounts } from '../structure/CountsFile';
import { serializeLogArrayHeader } from '../structure/LogArray';
import { bitsFor } from '../util/Bits';
import type { Steps } from '../util/Steps';
import { BitStream } from '../write/BitStream';
import type { BitmapTriples } from './BitmapTriples';
import { INDEX_FORMAT } from './TriplesIndex';

// Number of values of the triples that are read at once
const CHUNK = 4_194_304;
// Objects are grouped by ranges of this many ids, of which the triples are counted to plan what is sorted at once
const BUCKET = 4_096;
const MEMORY_BUDGET = 1_073_741_824;

/**
 * Writes bytes at a position of an output, such as a file.
 */
export type PositionalWrite = (bytes: Uint8Array, position: number) => void;

/**
 * Options for writing an index.
 */
export interface IWriteIndexOptions {
  /**
   * Approximate maximum number of bytes for sorting ranges of objects and predicates at once.
   * Smaller budgets take more passes over the triples. Defaults to 1 GiB.
   */
  memoryBudget?: number;
}

interface ITripleCounts {
  // Per predicate, the number of triples
  triples: Float64Array;
  // Per predicate, the number of Y positions
  ys: Float64Array;
  // Per range of objects, the number of triples
  buckets: Float64Array;
  numPredicates: number;
}

/**
 * An index that was written, with what was counted while writing it.
 */
export interface IWrittenIndex {
  /**
   * The number of bytes of the index.
   */
  byteLength: number;
  /**
   * The distinct subjects and objects of each predicate.
   */
  counts: IPredicateCounts;
}

/**
 * Generate the index of the given triples, in the format of hdt-cpp's `.hdt.index.v1-1` files,
 * without keeping it in memory, as steps that only yield if data must be loaded.
 * Triples are read in chunks, and the lists of ranges of objects and predicates are sorted within a memory budget,
 * so that large indexes take multiple passes over the triples.
 * The result is the same as serializing an index of `TriplesIndex.generateSteps`.
 * As the sizes of all parts are known upfront, they are written at their final positions.
 * The distinct subjects and objects of each predicate are counted along the way.
 * @param triples The triples.
 * @param write Writes bytes at a position.
 * @param options Options.
 */
export function* writeIndexSteps(
  triples: BitmapTriples,
  write: PositionalWrite,
  options: IWriteIndexOptions = {},
): Steps<IWrittenIndex> {
  const numY = triples.arrayY.length;
  const numZ = triples.arrayZ.length;
  const yBits = bitsFor(numY);
  const budget = options.memoryBudget ?? MEMORY_BUDGET;
  const counts = yield* countTriples(triples);

  const header = serializeControlInformation(ControlInformationType.index, INDEX_FORMAT, {
    numTriples: String(triples.numTriples),
    // SPO
    order: '1',
  });
  write(header, 0);
  const objectBitmap = new BitOutput(write, header.length, serializeBitmapHeader(numZ), dataLengthOf(numZ));
  const objectArray = new BitOutput(
    write,
    objectBitmap.end,
    serializeLogArrayHeader(yBits, numZ),
    Math.ceil((yBits * numZ) / 8),
  );
  const predicateBitmap = new BitOutput(
    write,
    objectArray.end,
    serializeBitmapHeader(numY),
    dataLengthOf(numY),
  );
  const predicateArray = new BitOutput(
    write,
    predicateBitmap.end,
    serializeLogArrayHeader(yBits, numY),
    Math.ceil((yBits * numY) / 8),
  );
  let maxCount = 0;
  for (let p = 1; p <= counts.numPredicates; p++) {
    maxCount = Math.max(maxCount, counts.triples[p]);
  }
  // Like hdt-cpp, counts use the bits of the largest count
  const countBits = bitsFor(maxCount);
  const predicateCount = new BitOutput(
    write,
    predicateArray.end,
    serializeLogArrayHeader(countBits, counts.numPredicates),
    Math.ceil((countBits * counts.numPredicates) / 8),
  );

  yield* writePredicates(triples, counts, Math.max(1, Math.floor(budget / 8)), predicateArray, predicateBitmap);
  predicateArray.finish();
  predicateBitmap.finish();
  const distinctObjects = yield* writeObjects(
    triples,
    counts,
    Math.max(1, Math.floor(budget / 10)),
    objectArray,
    objectBitmap,
  );
  objectArray.finish();
  objectBitmap.finish();
  for (let p = 1; p <= counts.numPredicates; p++) {
    predicateCount.push(counts.triples[p], countBits);
  }
  predicateCount.finish();
  return {
    byteLength: predicateCount.end,
    // Each Y position is a distinct subject of its predicate
    counts: { subjects: counts.ys.slice(1, counts.numPredicates + 1), objects: distinctObjects.subarray(1) },
  };
}

/**
 * Load a chunk of triples, decoding their objects, and the predicates of the Y positions they may be in.
 * @return The Y position after the last whose predicate was decoded.
 */
function* loadChunk(
  triples: BitmapTriples,
  from: number,
  to: number,
  yFrom: number,
  objects: Float64Array,
  predicates: Float64Array,
  pins: PinSet,
): Steps<number> {
  const { arrayY, arrayZ, bitmapZ } = triples;
  // Every Y position has at least one triple
  const yTo = Math.min(arrayY.length, yFrom + (to - from));
  const loads = [ arrayZ.ensure(from, to, pins), bitmapZ.ensureBits(from, to, pins), arrayY.ensure(yFrom, yTo, pins) ]
    .filter(loading => loading !== undefined);
  if (loads.length > 0) {
    yield Promise.all(loads).then(() => {});
  }
  arrayZ.decode(from, to, objects, 0);
  arrayY.decode(yFrom, yTo, predicates, 0);
  return yTo;
}

/**
 * Count the triples and Y positions per predicate, and the triples per range of objects.
 */
function* countTriples(triples: BitmapTriples): Steps<ITripleCounts> {
  const numZ = triples.arrayZ.length;
  // Grown as needed, as the number of predicates and objects is not known
  const counts: ITripleCounts = {
    triples: new Float64Array(1),
    ys: new Float64Array(1),
    buckets: new Float64Array(1),
    numPredicates: 0,
  };
  const objects = new Float64Array(Math.min(numZ, CHUNK));
  const predicates = new Float64Array(Math.min(numZ, CHUNK));
  const state = { y: 0 };
  for (let from = 0; from < numZ; from += CHUNK) {
    const to = Math.min(from + CHUNK, numZ);
    const pins = new PinSet();
    try {
      const yFrom = state.y;
      yield* loadChunk(triples, from, to, yFrom, objects, predicates, pins);
      countChunk(objects, predicates, triples.bitmapZ, from, to, yFrom, state, counts);
    } finally {
      pins.release();
    }
  }
  return counts;
}

/**
 * Count the triples of a chunk.
 */
function countChunk(
  objects: Float64Array,
  predicates: Float64Array,
  bitmapZ: IBitmap,
  from: number,
  to: number,
  yFrom: number,
  state: { y: number },
  counts: ITripleCounts,
): void {
  let { y } = state;
  let { triples, ys, buckets } = counts;
  for (let z = from; z < to; z++) {
    const predicate = predicates[y - yFrom];
    if (predicate >= triples.length) {
      triples = grow(triples, predicate);
      ys = grow(ys, predicate);
    }
    triples[predicate]++;
    counts.numPredicates = Math.max(counts.numPredicates, predicate);
    const bucket = Math.floor(objects[z - from] / BUCKET);
    if (bucket >= buckets.length) {
      buckets = grow(buckets, bucket);
    }
    buckets[bucket]++;
    // The last triple of a Y position
    if (bitmapZ.access(z)) {
      ys[predicate]++;
      y++;
    }
  }
  state.y = y;
  counts.triples = triples;
  counts.ys = ys;
  counts.buckets = buckets;
}

/**
 * Copy the given array into a larger one, which can hold the given index.
 */
function grow(array: Float64Array, index: number): Float64Array {
  const grown = new Float64Array(Math.max(array.length * 2, index + 1));
  grown.set(array);
  return grown;
}

/**
 * Write the Y positions of each predicate in ascending order, for ranges of predicates at once.
 */
function* writePredicates(
  triples: BitmapTriples,
  counts: ITripleCounts,
  staging: number,
  array: BitOutput,
  bitmap: BitOutput,
): Steps<void> {
  const { arrayY } = triples;
  const numY = arrayY.length;
  const yBits = bitsFor(numY);
  const numPredicates = counts.numPredicates;
  // The start of the list of each predicate, which become the ends once the lists are filled
  const cursors = new Float64Array(numPredicates + 2);
  for (let p = 1; p <= numPredicates; p++) {
    cursors[p + 1] = cursors[p] + counts.ys[p];
  }
  const ends = cursors.slice(1);
  let largest = 0;
  for (let p = 1; p <= numPredicates; p++) {
    largest = Math.max(largest, counts.ys[p]);
  }
  const positions = new Float64Array(Math.max(Math.min(numY, staging), largest));
  const chunk = new Float64Array(Math.min(numY, CHUNK));
  for (let pFrom = 1; pFrom <= numPredicates;) {
    const base = cursors[pFrom];
    let pTo = pFrom + 1;
    while (pTo <= numPredicates && ends[pTo] - base <= positions.length) {
      pTo++;
    }
    for (let yFrom = 0; yFrom < numY; yFrom += CHUNK) {
      const yTo = Math.min(yFrom + CHUNK, numY);
      const pins = new PinSet();
      try {
        const loading = arrayY.ensure(yFrom, yTo, pins);
        if (loading) {
          yield loading;
        }
        arrayY.decode(yFrom, yTo, chunk, 0);
        stagePredicates(chunk, yFrom, yTo, pFrom, pTo, cursors, positions, base);
      } finally {
        pins.release();
      }
    }
    for (let i = 0; i < ends[pTo - 1] - base; i++) {
      array.push(positions[i], yBits);
    }
    for (let p = pFrom; p < pTo; p++) {
      if (counts.ys[p] > 0) {
        bitmap.setBit(ends[p] - 1);
      }
    }
    pFrom = pTo;
  }
}

/**
 * Store the Y positions of a chunk in the lists of their predicates, for the predicates in a given range.
 */
function stagePredicates(
  chunk: Float64Array,
  yFrom: number,
  yTo: number,
  pFrom: number,
  pTo: number,
  cursors: Float64Array,
  positions: Float64Array,
  base: number,
): void {
  for (let y = yFrom; y < yTo; y++) {
    const predicate = chunk[y - yFrom];
    if (predicate >= pFrom && predicate < pTo) {
      positions[cursors[predicate]++ - base] = y;
    }
  }
}

/**
 * Write the Y positions of each object, sorted by predicate and Y position, for ranges of objects at once.
 */
function* writeObjects(
  triples: BitmapTriples,
  counts: ITripleCounts,
  staging: number,
  array: BitOutput,
  bitmap: BitOutput,
): Steps<Float64Array> {
  const numZ = triples.arrayZ.length;
  const yBits = bitsFor(triples.arrayY.length);
  const { buckets } = counts;
  let largest = 0;
  for (const count of buckets) {
    largest = Math.max(largest, count);
  }
  // Keys of predicate and Y position, and objects relative to their range of objects
  const size = Math.max(Math.min(numZ, staging), largest);
  const keys = new Float64Array(size);
  const objects = new Uint16Array(size);
  const sorter = new ObjectSorter(largest, counts.numPredicates, 2 ** yBits, yBits, array, bitmap);
  const chunkObjects = new Float64Array(Math.min(numZ, CHUNK));
  const chunkPredicates = new Float64Array(Math.min(numZ, CHUNK));
  for (let bFrom = 0; bFrom < buckets.length;) {
    let bTo = bFrom + 1;
    let total = buckets[bFrom];
    while (bTo < buckets.length && total + buckets[bTo] <= size) {
      total += buckets[bTo];
      bTo++;
    }
    if (total === 0) {
      bFrom = bTo;
      continue;
    }
    const cursors = new Float64Array(bTo - bFrom + 1);
    for (let b = bFrom; b < bTo; b++) {
      cursors[b - bFrom + 1] = cursors[b - bFrom] + buckets[b];
    }
    const starts = [ ...cursors ];
    const state = { y: 0 };
    for (let from = 0; from < numZ; from += CHUNK) {
      const to = Math.min(from + CHUNK, numZ);
      const pins = new PinSet();
      try {
        const yFrom = state.y;
        yield* loadChunk(triples, from, to, yFrom, chunkObjects, chunkPredicates, pins);
        stageObjects(
          chunkObjects,
          chunkPredicates,
          triples.bitmapZ,
          from,
          to,
          yFrom,
          state,
          bFrom,
          bTo,
          cursors,
          keys,
          objects,
          2 ** yBits,
        );
      } finally {
        pins.release();
      }
    }
    for (let b = bFrom; b < bTo; b++) {
      sorter.writeBucket(keys, objects, starts[b - bFrom], starts[b - bFrom + 1]);
    }
    bFrom = bTo;
  }
  return sorter.distinctObjects;
}

/**
 * Store the keys of the triples of a chunk in the lists of their ranges of objects, for the ranges in a given range.
 */
function stageObjects(
  chunkObjects: Float64Array,
  chunkPredicates: Float64Array,
  bitmapZ: IBitmap,
  from: number,
  to: number,
  yFrom: number,
  state: { y: number },
  bFrom: number,
  bTo: number,
  cursors: Float64Array,
  keys: Float64Array,
  objects: Uint16Array,
  yFactor: number,
): void {
  let { y } = state;
  for (let z = from; z < to; z++) {
    const object = chunkObjects[z - from];
    const bucket = Math.floor(object / BUCKET);
    if (bucket >= bFrom && bucket < bTo) {
      const i = cursors[bucket - bFrom]++;
      keys[i] = (chunkPredicates[y - yFrom] * yFactor) + y;
      objects[i] = object - (bucket * BUCKET);
    }
    if (bitmapZ.access(z)) {
      y++;
    }
  }
  state.y = y;
}

/**
 * Sorts the keys of a range of objects by object, and writes the Y positions of each object,
 * sorted by predicate and Y position.
 */
class ObjectSorter {
  /**
   * The number of distinct objects of each predicate, at its id, of the lists that were written.
   */
  public readonly distinctObjects: Float64Array;
  private readonly sorted: Float64Array;
  private readonly starts = new Uint32Array(BUCKET + 1);
  private readonly positions: Float64Array;
  private readonly predicates: Uint32Array;
  private scratch = new Float64Array(64);
  private readonly yFactor: number;
  private readonly yBits: number;
  private readonly array: BitOutput;
  private readonly bitmap: BitOutput;
  // The position of the next Y position in the object index
  private position = 0;

  public constructor(
    largest: number,
    numPredicates: number,
    yFactor: number,
    yBits: number,
    array: BitOutput,
    bitmap: BitOutput,
  ) {
    this.sorted = new Float64Array(largest);
    this.positions = new Float64Array(numPredicates + 1);
    this.predicates = new Uint32Array(numPredicates + 1);
    this.distinctObjects = new Float64Array(numPredicates + 1);
    this.yFactor = yFactor;
    this.yBits = yBits;
    this.array = array;
    this.bitmap = bitmap;
  }

  /**
   * Write the lists of the objects of a range, of which keys are staged in order of Y position.
   */
  public writeBucket(keys: Float64Array, objects: Uint16Array, from: number, to: number): void {
    // Sort stably by object, which keeps the order of Y positions per object
    const { starts, sorted } = this;
    starts.fill(0);
    for (let i = from; i < to; i++) {
      starts[objects[i] + 1]++;
    }
    for (let object = 1; object <= BUCKET; object++) {
      starts[object] += starts[object - 1];
    }
    const cursors = [ ...starts ];
    for (let i = from; i < to; i++) {
      sorted[cursors[objects[i]]++] = keys[i];
    }
    for (let object = 0; object < BUCKET; object++) {
      if (starts[object + 1] > starts[object]) {
        this.writeList(starts[object], starts[object + 1]);
      }
    }
  }

  /**
   * Write the list of one object, of which the keys are sorted, grouping them by predicate if needed.
   */
  private writeList(from: number, to: number): void {
    const { sorted, yFactor } = this;
    let ordered = true;
    for (let i = from + 1; ordered && i < to; i++) {
      ordered = sorted[i] > sorted[i - 1];
    }
    if (ordered) {
      let previous = 0;
      for (let i = from; i < to; i++) {
        const key = sorted[i];
        const predicate = Math.floor(key / yFactor);
        // The keys of a predicate are adjacent, since they are sorted
        if (predicate !== previous) {
          this.distinctObjects[predicate]++;
          previous = predicate;
        }
        // Exact, and faster than the remainder of floating-point numbers
        this.array.push(key - (predicate * yFactor), this.yBits);
      }
    } else {
      // Group by predicate, which keeps the order of Y positions, by counting the positions per predicate
      const { positions, predicates } = this;
      if (this.scratch.length < to - from) {
        this.scratch = new Float64Array(to - from);
      }
      let count = 0;
      for (let i = from; i < to; i++) {
        const predicate = Math.floor(sorted[i] / yFactor);
        if (positions[predicate]++ === 0) {
          predicates[count++] = predicate;
        }
      }
      predicates.subarray(0, count).sort();
      let position = 0;
      for (let p = 0; p < count; p++) {
        const predicateCount = positions[predicates[p]];
        positions[predicates[p]] = position;
        position += predicateCount;
        this.distinctObjects[predicates[p]]++;
      }
      for (let i = from; i < to; i++) {
        const key = sorted[i];
        const predicate = Math.floor(key / yFactor);
        this.scratch[positions[predicate]++] = key - (predicate * yFactor);
      }
      for (let p = 0; p < count; p++) {
        positions[predicates[p]] = 0;
      }
      for (let i = 0; i < to - from; i++) {
        this.array.push(this.scratch[i], this.yBits);
      }
    }
    this.position += to - from;
    this.bitmap.setBit(this.position - 1);
  }
}

/**
 * Writes the header, data, and CRC of a bitmap or log array at a position of an output,
 * of which the data is written once its words are complete.
 */
export class BitOutput {
  /**
   * The position after the CRC.
   */
  public readonly end: number;
  private readonly write: PositionalWrite;
  private readonly dataStart: number;
  private readonly dataLength: number;
  private readonly stream: BitStream;

  public constructor(write: PositionalWrite, position: number, header: Uint8Array, dataLength: number) {
    this.write = write;
    write(header, position);
    this.dataStart = position + header.length;
    this.dataLength = dataLength;
    this.end = this.dataStart + dataLength + 4;
    this.stream = new BitStream((bytes, offset) => write(bytes, this.dataStart + offset));
  }

  /**
   * Append a value of the given number of bits, of at most 53.
   */
  public push(value: number, bits: number): void {
    this.stream.push(value, bits);
  }

  /**
   * Set the bit at the given position, which must not be before bits that were set before.
   */
  public setBit(bit: number): void {
    this.stream.setBit(bit);
  }

  /**
   * Write the remaining data and the CRC.
   */
  public finish(): void {
    this.write(this.stream.finish(this.dataLength), this.dataStart + this.dataLength);
  }
}
