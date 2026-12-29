import {
  ControlInformationType,
  parseControlInformation,
  serializeControlInformation,
} from '../format/ControlInformation';
import type { PageCache } from '../io/PageCache';
import { PinSet } from '../io/PageCache';
import type { WindowReader } from '../io/WindowReader';
import type { IBitmap } from '../structure/Bitmap';
import { Bitmap } from '../structure/Bitmap';
import type { IPredicateCounts } from '../structure/CountsFile';
import { LogArray } from '../structure/LogArray';
import type { IReadBitmapOptions } from '../structure/PagedBitmap';
import { PagedBitmap, readBitmap } from '../structure/PagedBitmap';
import { bitsFor } from '../util/Bits';
import { HdtFormatError } from '../util/HdtFormatError';
import type { Steps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';

export const INDEX_FORMAT = '<http://purl.org/HDT/hdt#indexFoQ>';
// Number of values of the triples that are loaded at once while generating an index
const INDEX_CHUNK = 4_194_304;
// Number of Y positions of objects that are sorted in memory at once while generating an index, using 1 GiB
const INDEX_STAGING = 134_217_728;

/**
 * Additional indexes for triple patterns with unbound subjects, compatible with hdt-cpp's `.hdt.index.v1-1` files.
 *
 * The object index lists, per object, the Y positions of its triples, sorted by predicate and Y position.
 * The predicate index lists, per predicate, its Y positions in ascending order.
 */
export class TriplesIndex {
  // 1 marks the last entry of each object in objectArray
  public objectBitmap: IBitmap;
  // Y positions of the triples of each object, grouped by object, sorted by predicate and Y position
  public readonly objectArray: LogArray;
  // 1 marks the last entry of each predicate in predicateArray
  public predicateBitmap: IBitmap;
  // Y positions of each predicate in arrayY, grouped by predicate, ascending
  public readonly predicateArray: LogArray;
  // Number of triples of each predicate, indexed by predicate id - 1
  public readonly predicateCount: LogArray;
  // Number of distinct objects of each predicate, indexed by predicate id, if they were counted while generating
  public readonly distinctObjects: Float64Array | undefined;

  public constructor(
    objectBitmap: IBitmap,
    objectArray: LogArray,
    predicateBitmap: IBitmap,
    predicateArray: LogArray,
    predicateCount: LogArray,
    distinctObjects?: Float64Array,
  ) {
    this.objectBitmap = objectBitmap;
    this.objectArray = objectArray;
    this.predicateBitmap = predicateBitmap;
    this.predicateArray = predicateArray;
    this.predicateCount = predicateCount;
    this.distinctObjects = distinctObjects;
  }

  /**
   * The distinct subjects and objects of each predicate of an index that was generated,
   * which counted its distinct objects.
   * @param numPredicates The number of predicates of the dictionary.
   */
  public generatedCounts(numPredicates: number): IPredicateCounts {
    const subjects = new Float64Array(numPredicates);
    const objects = new Float64Array(numPredicates);
    let start = 0;
    for (let predicate = 1; predicate <= Math.min(numPredicates, this.predicateBitmap.ones); predicate++) {
      const end = this.predicateBitmap.select1(predicate) + 1;
      subjects[predicate - 1] = end - start;
      objects[predicate - 1] = this.distinctObjects![predicate];
      start = end;
    }
    return { subjects, objects };
  }

  /**
   * Replace paged bitmaps of which all pages are loaded by resident copies, which are faster to use.
   */
  public useLoadedBitmaps(): void {
    if (this.objectBitmap instanceof PagedBitmap) {
      this.objectBitmap = this.objectBitmap.residentIfLoaded() ?? this.objectBitmap;
    }
    if (this.predicateBitmap instanceof PagedBitmap) {
      this.predicateBitmap = this.predicateBitmap.residentIfLoaded() ?? this.predicateBitmap;
    }
  }

  /**
   * Serialize this index in the format of hdt-cpp's `.hdt.index.v1-1` files.
   * @param numTriples The number of triples of the HDT file.
   */
  public async* serialize(numTriples: number): AsyncGenerator<Uint8Array> {
    yield serializeControlInformation(ControlInformationType.index, INDEX_FORMAT, {
      numTriples: String(numTriples),
      // SPO
      order: '1',
    });
    yield* await this.objectBitmap.serialize();
    yield* await this.objectArray.serialize();
    yield* await this.predicateBitmap.serialize();
    yield* await this.predicateArray.serialize();
    yield* await this.predicateCount.serialize();
  }

  /**
   * Read an index from the start of the given source.
   * @param reader Reader for the whole index source.
   * @param numTriples Number of triples in the HDT file, for validation.
   * @param bitmapOptions Options for reading the bitmaps.
   * @param cache The page cache, for sequences.
   * @param pageSize Page size, for sequences.
   */
  public static async read(
    reader: WindowReader,
    numTriples: number,
    bitmapOptions: IReadBitmapOptions,
    cache: PageCache,
    pageSize: number,
  ): Promise<TriplesIndex> {
    const ci = await reader.parse(0, parseControlInformation);
    if (ci.type !== ControlInformationType.index) {
      throw new HdtFormatError('Invalid HDT index: control information is not of type index');
    }
    if (Number(ci.properties.numTriples) !== numTriples) {
      throw new HdtFormatError(`Invalid HDT index: has ${ci.properties.numTriples} triples instead of ${numTriples}`);
    }
    let position = ci.byteLength;
    const objectBitmap = await readBitmap(reader, position, bitmapOptions);
    position += objectBitmap.byteLength;
    const objectArray = await LogArray.read(reader, position, cache, pageSize);
    position += objectArray.byteLength;
    const predicateBitmap = await readBitmap(reader, position, bitmapOptions);
    position += predicateBitmap.byteLength;
    const predicateArray = await LogArray.read(reader, position, cache, pageSize);
    position += predicateArray.byteLength;
    const predicateCount = await LogArray.read(reader, position, bitmapOptions.residentCache, Number.POSITIVE_INFINITY);
    // Without this, missing counts would be read as zeros. The CRC after them is not checked.
    if (position + predicateCount.byteLength - 4 > reader.region.length) {
      throw new HdtFormatError('Invalid HDT index: the file is truncated');
    }
    await predicateCount.array.ensure(0, predicateCount.array.length);
    if (reader.region.source.inMemory) {
      await objectArray.array.region.ensure(0, objectArray.array.region.length);
      await predicateArray.array.region.ensure(0, predicateArray.array.region.length);
    }
    return new TriplesIndex(
      await objectBitmap.bitmap,
      objectArray.array,
      await predicateBitmap.bitmap,
      predicateArray.array,
      predicateCount.array,
    );
  }

  /**
   * Generate an index in memory, as steps that only yield if data must be loaded.
   * The index is written directly into its final arrays, and objects are read in chunks,
   * so that memory use is about the size of the index plus the predicates of the triples.
   * The distinct objects of each predicate are counted along the way.
   * @param triples The triples.
   * @param residentCache A non-evicting page cache.
   * @param staging The number of Y positions of objects to sort in memory at once, at 8 bytes each.
   */
  public static* generateSteps(
    triples: BitmapTriples,
    residentCache: PageCache,
    staging = INDEX_STAGING,
  ): Steps<TriplesIndex> {
    const { arrayY, arrayZ, bitmapZ } = triples;
    const numZ = arrayZ.length;
    const pins = new PinSet();
    try {
      const loadingY = arrayY.ensure(0, arrayY.length, pins);
      if (loadingY) {
        yield loadingY;
      }
      const loadingZ = bitmapZ.ensureBits(0, bitmapZ.bits, pins);
      if (loadingZ) {
        yield loadingZ;
      }
      const predicates = TriplesIndex.groupPredicates(arrayY, bitmapZ, residentCache);

      // Hot loops are kept out of this generator, as V8 optimizes them better in plain functions
      const objects = new Float64Array(Math.min(numZ, INDEX_CHUNK));
      let objectCounts = TriplesIndex.createIdArray(1_024, numZ);
      for (let from = 0; from < numZ; from += INDEX_CHUNK) {
        const to = Math.min(from + INDEX_CHUNK, numZ);
        const chunkPins = new PinSet();
        try {
          const loading = arrayZ.ensure(from, to, chunkPins);
          if (loading) {
            yield loading;
          }
          arrayZ.decode(from, to, objects, 0);
          objectCounts = TriplesIndex.countObjects(objects, to - from, objectCounts);
        } finally {
          chunkPins.release();
        }
      }
      let numObjects = objectCounts.length - 1;
      while (numObjects > 0 && objectCounts[numObjects] === 0) {
        numObjects--;
      }
      const objectCursors = TriplesIndex.createIdArray(numObjects + 1, numZ);
      objectCursors.set(objectCounts.subarray(0, numObjects + 1));
      objectCounts = objectCursors;
      const maxObjectCount = TriplesIndex.countsToStarts(objectCursors);

      // Group Y positions by object, sorted by predicate and Y position, for ranges of objects at once
      const objectArray = LogArray.allocate(numZ, predicates.array.bits, residentCache);
      const keys = new Float64Array(Math.max(Math.min(numZ, staging), maxObjectCount));
      const predicatePositions = new Float64Array(predicates.ends.length);
      const predicateIds = new Uint32Array(predicates.ends.length);
      const distinctObjects = new Float64Array(predicates.ends.length);
      for (let objectFrom = 1; objectFrom <= numObjects;) {
        const base = objectCursors[objectFrom];
        // Take as many objects as fit, which is at least one
        let objectTo = objectFrom + 1;
        while (objectTo <= numObjects && TriplesIndex.end(objectCursors, objectTo, numZ) - base <= keys.length) {
          objectTo++;
        }
        const state = { y: 0, zEnd: bitmapZ.nextOne(0) + 1 };
        for (let from = 0; from < numZ; from += INDEX_CHUNK) {
          const to = Math.min(from + INDEX_CHUNK, numZ);
          const chunkPins = new PinSet();
          try {
            const loading = arrayZ.ensure(from, to, chunkPins);
            if (loading) {
              yield loading;
            }
            arrayZ.decode(from, to, objects, 0);
            TriplesIndex.stageObjects(
              triples,
              from,
              to,
              objects,
              objectCursors,
              objectFrom,
              objectTo,
              keys,
              base,
              state,
            );
          } finally {
            chunkPins.release();
          }
        }
        TriplesIndex.packObjects(
          objectArray,
          objectCursors,
          objectFrom,
          objectTo,
          keys,
          base,
          predicatePositions,
          predicateIds,
          distinctObjects,
        );
        objectFrom = objectTo;
      }

      return new TriplesIndex(
        TriplesIndex.endsToBitmap(objectCursors, numZ),
        objectArray,
        TriplesIndex.endsToBitmap(predicates.ends, arrayY.length),
        predicates.array,
        predicates.counts,
        distinctObjects,
      );
    } finally {
      pins.release();
    }
  }

  /**
   * Estimate the number of bytes of memory that `generateSteps` needs for the given triples.
   * @param triples The triples.
   * @param numObjects The number of objects of the dictionary.
   */
  public static estimateGenerationBytes(triples: BitmapTriples, numObjects: number): number {
    const numY = triples.arrayY.length;
    const numZ = triples.arrayZ.length;
    // The index, the cursors per object, the predicates of the triples, and the staged keys
    return (((numY + numZ) * (bitsFor(numY) + 1)) / 8) + (numObjects * 4) +
      ((numY * triples.arrayY.bits) / 8) + (Math.min(numZ, INDEX_STAGING) * 8);
  }

  /**
   * Group Y positions by predicate, in ascending order, and count the triples per predicate.
   */
  private static groupPredicates(
    arrayY: LogArray,
    bitmapZ: IBitmap,
    residentCache: PageCache,
  ): { array: LogArray; ends: Float64Array; counts: LogArray } {
    const numY = arrayY.length;
    let numPredicates = 0;
    for (let y = 0; y < numY; y++) {
      numPredicates = Math.max(numPredicates, arrayY.get(y));
    }
    const cursors = new Float64Array(numPredicates + 1);
    for (let y = 0; y < numY; y++) {
      cursors[arrayY.get(y)]++;
    }
    TriplesIndex.countsToStarts(cursors);
    const array = LogArray.allocate(numY, bitsFor(numY), residentCache);
    const counts = new Float64Array(numPredicates);
    let zEnd = 0;
    for (let y = 0; y < numY; y++) {
      const predicate = arrayY.get(y);
      array.set(cursors[predicate]++, y);
      const zStart = zEnd;
      zEnd = bitmapZ.nextOne(zStart) + 1;
      counts[predicate - 1] += zEnd - zStart;
    }
    let maxCount = 0;
    for (const count of counts) {
      maxCount = Math.max(maxCount, count);
    }
    // Like hdt-cpp, counts use the bits of the largest count
    return { array, ends: cursors, counts: LogArray.fromValues(counts, bitsFor(maxCount), residentCache) };
  }

  /**
   * Count the given objects.
   * @return The counts per object, in a larger array if needed.
   */
  private static countObjects(
    objects: Float64Array,
    length: number,
    counts: Uint32Array | Float64Array,
  ): Uint32Array | Float64Array {
    for (let i = 0; i < length; i++) {
      const object = objects[i];
      if (object >= counts.length) {
        counts = TriplesIndex.grow(counts, object);
      }
      counts[object]++;
    }
    return counts;
  }

  /**
   * The end of the list of an id, given the start positions of the lists.
   */
  private static end(starts: Uint32Array | Float64Array, id: number, total: number): number {
    return id + 1 < starts.length ? starts[id + 1] : total;
  }

  /**
   * Store the sort keys of the Y positions in a range of Z positions in the lists of their objects,
   * for the objects in a given range.
   * @param triples The triples.
   * @param from The first Z position.
   * @param to The Z position after the last.
   * @param objects The objects of the range of Z positions.
   * @param cursors The next position in the lists per object, which are updated.
   * @param objectFrom The first object.
   * @param objectTo The object after the last.
   * @param keys The keys of the lists of the objects.
   * @param base The position of the first key in the lists.
   * @param state The state at `from`, which is updated.
   * @param state.y The Y position.
   * @param state.zEnd The end of the Z range of the Y position.
   */
  private static stageObjects(
    triples: BitmapTriples,
    from: number,
    to: number,
    objects: Float64Array,
    cursors: Uint32Array | Float64Array,
    objectFrom: number,
    objectTo: number,
    keys: Float64Array,
    base: number,
    state: { y: number; zEnd: number },
  ): void {
    const { arrayY, bitmapZ } = triples;
    const yFactor = 2 ** bitsFor(arrayY.length);
    let { y, zEnd } = state;
    let key = (arrayY.get(y) * yFactor) + y;
    for (let z = from; z < to; z++) {
      if (z === zEnd) {
        y++;
        zEnd = bitmapZ.nextOne(z) + 1;
        key = (arrayY.get(y) * yFactor) + y;
      }
      const object = objects[z - from];
      if (object >= objectFrom && object < objectTo) {
        keys[cursors[object]++ - base] = key;
      }
    }
    state.y = y;
    state.zEnd = zEnd;
  }

  /**
   * Write the Y positions of the given objects, sorted by predicate and Y position.
   * @param objectArray The object index.
   * @param ends The end positions of the lists of the objects.
   * @param objectFrom The first object.
   * @param objectTo The object after the last.
   * @param keys The staged keys of the lists of the objects, in order of Y position.
   * @param base The position of the first key in the lists.
   * @param positions A zeroed array per predicate, for grouping Y positions by predicate.
   * @param predicates An array of at least the number of predicates.
   * @param distinctObjects The number of distinct objects per predicate, which is incremented for the given objects.
   */
  private static packObjects(
    objectArray: LogArray,
    ends: Uint32Array | Float64Array,
    objectFrom: number,
    objectTo: number,
    keys: Float64Array,
    base: number,
    positions: Float64Array,
    predicates: Uint32Array,
    distinctObjects: Float64Array,
  ): void {
    const yFactor = 2 ** objectArray.bits;
    let start = base;
    for (let object = objectFrom; object < objectTo; object++) {
      const end = ends[object];
      // Keys are in order of Y position, so they are sorted if their predicates are
      let sorted = true;
      for (let i = start + 1; sorted && i < end; i++) {
        sorted = keys[i - base] > keys[i - base - 1];
      }
      if (sorted) {
        let previous = 0;
        for (let i = start; i < end; i++) {
          const key = keys[i - base];
          const predicate = Math.floor(key / yFactor);
          // The keys of a predicate are adjacent, since they are sorted
          if (predicate !== previous) {
            distinctObjects[predicate]++;
            previous = predicate;
          }
          // Exact, and faster than the remainder of floating-point numbers
          objectArray.set(i, key - (predicate * yFactor));
        }
      } else {
        // Group by predicate, which keeps the order of Y positions, by counting the positions per predicate
        let count = 0;
        for (let i = start; i < end; i++) {
          const predicate = Math.floor(keys[i - base] / yFactor);
          if (positions[predicate]++ === 0) {
            predicates[count++] = predicate;
          }
        }
        predicates.subarray(0, count).sort();
        let position = start;
        for (let p = 0; p < count; p++) {
          const predicateCount = positions[predicates[p]];
          positions[predicates[p]] = position;
          position += predicateCount;
          distinctObjects[predicates[p]]++;
        }
        for (let i = start; i < end; i++) {
          const key = keys[i - base];
          const predicate = Math.floor(key / yFactor);
          objectArray.set(positions[predicate]++, key - (predicate * yFactor));
        }
        for (let p = 0; p < count; p++) {
          positions[predicates[p]] = 0;
        }
      }
      start = end;
    }
  }

  /**
   * Convert counts per 1-based id into start positions per id, in place.
   * @return The largest count.
   */
  private static countsToStarts(counts: Uint32Array | Float64Array): number {
    let total = 0;
    let max = 0;
    for (let id = 1; id < counts.length; id++) {
      const count = counts[id];
      counts[id] = total;
      total += count;
      max = Math.max(max, count);
    }
    return max;
  }

  private static createIdArray(length: number, maxValue: number): Uint32Array | Float64Array {
    return maxValue < 4_294_967_296 ? new Uint32Array(length) : new Float64Array(length);
  }

  /**
   * Copy the given array into a larger one of the same type, which can hold the given index.
   */
  private static grow(array: Uint32Array | Float64Array, index: number): Uint32Array | Float64Array {
    const grown = new (<Uint32ArrayConstructor> array.constructor)(Math.max(array.length * 2, index + 1));
    grown.set(array);
    return grown;
  }

  /**
   * Create a bitmap that marks the last position of each 1-based id's list, given the end positions (exclusive).
   */
  private static endsToBitmap(ends: Uint32Array | Float64Array, bits: number): Bitmap {
    const words = new Uint32Array(Math.ceil(bits / 32) + 2);
    for (let id = 1; id < ends.length; id++) {
      const one = ends[id] - 1;
      if (one >= 0) {
        const bit = one % 32;
        words[(one - bit) / 32] |= 1 << bit;
      }
    }
    return Bitmap.create(bits, words);
  }
}
