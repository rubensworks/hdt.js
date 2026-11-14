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
import { LogArray } from '../structure/LogArray';
import type { IReadBitmapOptions } from '../structure/PagedBitmap';
import { readBitmap } from '../structure/PagedBitmap';
import { bitsFor } from '../util/Bits';
import type { Steps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';

const INDEX_FORMAT = '<http://purl.org/HDT/hdt#indexFoQ>';

/**
 * Additional indexes for triple patterns with unbound subjects, compatible with hdt-cpp's `.hdt.index.v1-1` files.
 *
 * The object index lists, per object, the Y positions of its triples, sorted by predicate and Y position.
 * The predicate index lists, per predicate, its Y positions in ascending order.
 */
export class TriplesIndex {
  public readonly objectBitmap: IBitmap;
  public readonly objectArray: LogArray;
  public readonly predicateBitmap: IBitmap;
  public readonly predicateArray: LogArray;
  public readonly predicateCount: LogArray;

  public constructor(
    objectBitmap: IBitmap,
    objectArray: LogArray,
    predicateBitmap: IBitmap,
    predicateArray: LogArray,
    predicateCount: LogArray,
  ) {
    this.objectBitmap = objectBitmap;
    this.objectArray = objectArray;
    this.predicateBitmap = predicateBitmap;
    this.predicateArray = predicateArray;
    this.predicateCount = predicateCount;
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
      throw new Error('Invalid HDT index: control information is not of type index');
    }
    if (Number(ci.properties.numTriples) !== numTriples) {
      throw new Error(`Invalid HDT index: has ${ci.properties.numTriples} triples instead of ${numTriples}`);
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
   * Generate an index in memory, which requires loading all triples,
   * as steps that only yield if data must be loaded.
   * @param triples The triples.
   * @param residentCache A non-evicting page cache.
   */
  public static* generateSteps(triples: BitmapTriples, residentCache: PageCache): Steps<TriplesIndex> {
    const { arrayY, arrayZ, bitmapZ } = triples;
    const numY = arrayY.length;
    const numZ = arrayZ.length;
    const pins = new PinSet();
    try {
      for (const array of [ arrayY, arrayZ ]) {
        const loading = array.ensure(0, array.length, pins);
        if (loading) {
          yield loading;
        }
      }
      const loadingZ = bitmapZ.ensureBits(0, bitmapZ.bits, pins);
      if (loadingZ) {
        yield loadingZ;
      }

      // Group Y positions by predicate
      let numPredicates = 0;
      for (let y = 0; y < numY; y++) {
        numPredicates = Math.max(numPredicates, arrayY.get(y));
      }
      const predicateStarts = new Float64Array(numPredicates + 1);
      for (let y = 0; y < numY; y++) {
        predicateStarts[arrayY.get(y)]++;
      }
      const predicateEnds = TriplesIndex.toStarts(predicateStarts);
      const predicatePositions = TriplesIndex.createIdArray(numY, numY);
      const predicateCounts = new Float64Array(numPredicates);
      let zEnd = 0;
      for (let y = 0; y < numY; y++) {
        const predicate = arrayY.get(y);
        predicatePositions[predicateStarts[predicate]++] = y;
        const zStart = zEnd;
        zEnd = bitmapZ.nextOne(zStart) + 1;
        predicateCounts[predicate - 1] += zEnd - zStart;
      }
      let maxCount = 0;
      for (const count of predicateCounts) {
        maxCount = Math.max(maxCount, count);
      }

      // Group Y positions by object, inserted in order of predicate and Y position
      let numObjects = 0;
      for (let z = 0; z < numZ; z++) {
        numObjects = Math.max(numObjects, arrayZ.get(z));
      }
      const objectStarts = new Float64Array(numObjects + 1);
      for (let z = 0; z < numZ; z++) {
        objectStarts[arrayZ.get(z)]++;
      }
      const objectEnds = TriplesIndex.toStarts(objectStarts);
      const objectPositions = TriplesIndex.createIdArray(numZ, numY);
      for (let i = 0; i < numY; i++) {
        const y = predicatePositions[i];
        const start = triples.zStart(y);
        const end = triples.zEndFrom(start);
        for (let z = start; z < end; z++) {
          objectPositions[objectStarts[arrayZ.get(z)]++] = y;
        }
      }

      const yBits = bitsFor(numY);
      return new TriplesIndex(
        TriplesIndex.boundariesToBitmap(objectEnds, numZ),
        LogArray.fromValues(objectPositions, yBits, residentCache),
        TriplesIndex.boundariesToBitmap(predicateEnds, numY),
        LogArray.fromValues(predicatePositions, yBits, residentCache),
        // Like hdt-cpp, counts use the bits of the largest count
        LogArray.fromValues(predicateCounts, bitsFor(maxCount), residentCache),
      );
    } finally {
      pins.release();
    }
  }

  /**
   * Convert counts per 1-based id into start positions per id, in place.
   * @return The end positions (exclusive) per id.
   */
  private static toStarts(counts: Float64Array): Float64Array {
    const ends = new Float64Array(counts.length);
    let total = 0;
    for (let id = 1; id < counts.length; id++) {
      const count = counts[id];
      counts[id] = total;
      total += count;
      ends[id] = total;
    }
    return ends;
  }

  private static createIdArray(length: number, maxValue: number): Uint32Array | Float64Array {
    return maxValue < 4_294_967_296 ? new Uint32Array(length) : new Float64Array(length);
  }

  /**
   * Create a bitmap that marks the last position of each 1-based id's list.
   */
  private static boundariesToBitmap(ends: Float64Array, bits: number): Bitmap {
    const ones: number[] = [];
    for (let id = 1; id < ends.length; id++) {
      ones.push(ends[id] - 1);
    }
    return Bitmap.fromOnes(bits, ones);
  }
}
