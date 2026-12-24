import { BigMap, BigSet } from 'big-collections';
import { PinSet } from '../io/PageCache';
import { Bitmap } from '../structure/Bitmap';
import { wordOf } from '../util/Bits';
import type { Steps } from '../util/Steps';
import { runSteps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';

/**
 * Triples of an HDT file that are deleted, by their positions in the SPO order of the file.
 * Positions are kept as a sorted array while they are sparse, so that memory grows with the number of deletions,
 * and as a bitmap once that is smaller, which is when more than 1 in 64 triples are deleted.
 * Besides the positions, it counts the deleted triples per predicate, object, and predicate-object pair,
 * so that counts of patterns that use the index stay exact.
 * Instances are immutable, so that queries over a set of deletions are not affected by later deletions.
 */
export class TripleDeletions {
  /**
   * The number of deleted triples.
   */
  public readonly count: number;
  private readonly numTriples: number;
  // The deleted positions in increasing order, if they are sparse
  private readonly sorted: Float64Array | undefined;
  // The deleted positions as one-bits, if they are dense
  private readonly bitmap: Bitmap | undefined;
  private readonly predicateCounts: Map<number, number>;
  private readonly objectCounts: Map<number, number>;
  private readonly predicateObjectCounts: Map<number, Map<number, number>>;
  // Per object, the Y positions of its deleted triples, since a Y position and object identify a triple
  private readonly objectYs: Map<number, Set<number>>;

  protected constructor(
    numTriples: number,
    positions: Float64Array | Bitmap,
    predicateCounts: Map<number, number>,
    objectCounts: Map<number, number>,
    predicateObjectCounts: Map<number, Map<number, number>>,
    objectYs: Map<number, Set<number>>,
  ) {
    this.numTriples = numTriples;
    if (positions instanceof Float64Array) {
      this.sorted = positions;
      this.count = positions.length;
    } else {
      this.bitmap = positions;
      this.count = positions.ones;
    }
    this.predicateCounts = predicateCounts;
    this.objectCounts = objectCounts;
    this.predicateObjectCounts = predicateObjectCounts;
    this.objectYs = objectYs;
  }

  /**
   * Create deletions of the given positions of triples.
   * @param triples The triples of the file.
   * @param positions Positions in the SPO order, which may contain duplicates.
   */
  public static create(triples: BitmapTriples, positions: Iterable<number>): Promise<TripleDeletions> {
    return runSteps(TripleDeletions.empty(triples).withSteps(triples, positions));
  }

  /**
   * Deletions of no triples.
   * @param triples The triples of the file.
   */
  public static empty(triples: BitmapTriples): TripleDeletions {
    return new TripleDeletions(
      triples.numTriples,
      new Float64Array(0),
      new Map(),
      new BigMap(),
      new Map(),
      new BigMap(),
    );
  }

  /**
   * Create deletions that also contain the given positions, leaving these deletions unchanged.
   * @param triples The triples of the file.
   * @param positions Positions in the SPO order, which may contain duplicates and positions that are deleted.
   */
  public with(triples: BitmapTriples, positions: Iterable<number>): Promise<TripleDeletions> {
    return runSteps(this.withSteps(triples, positions));
  }

  /**
   * Create deletions that also contain the given positions, as steps.
   */
  public* withSteps(triples: BitmapTriples, positions: Iterable<number>): Steps<TripleDeletions> {
    // Collections of objects and positions can exceed the 2^24 entries of native ones
    const predicateCounts = new Map(this.predicateCounts);
    const objectCounts = new BigMap(this.objectCounts);
    const predicateObjectCounts = new Map([ ...this.predicateObjectCounts ]
      .map(([ predicate, counts ]) => [ predicate, new BigMap(counts) ]));
    const objectYs = new BigMap<number, Set<number>>();
    for (const [ object, ys ] of this.objectYs) {
      objectYs.set(object, new BigSet(ys));
    }
    const added = [ ...new BigSet(positions) ]
      .filter((position) => {
        if (!Number.isInteger(position) || position < 0 || position >= triples.numTriples) {
          throw new RangeError(`Invalid triple position ${position}`);
        }
        return !this.has(position);
      })
      .sort((left, right) => left - right);
    const pins = new PinSet();
    try {
      for (const z of added) {
        const loadingBit = triples.bitmapZ.ensureBits(Math.max(0, z - 1), z, pins);
        if (loadingBit) {
          yield loadingBit;
        }
        const y = triples.yOfZ(z);
        const loadingZ = triples.arrayZ.ensure(z, z + 1, pins);
        const loadingY = triples.arrayY.ensure(y, y + 1, pins);
        if (loadingZ ?? loadingY) {
          yield Promise.all([ loadingZ, loadingY ]).then(() => {});
        }
        const predicate = triples.arrayY.get(y);
        const object = triples.arrayZ.get(z);
        increment(predicateCounts, predicate);
        increment(objectCounts, object);
        let counts = predicateObjectCounts.get(predicate);
        if (!counts) {
          counts = new BigMap();
          predicateObjectCounts.set(predicate, counts);
        }
        increment(counts, object);
        let ys = objectYs.get(object);
        if (!ys) {
          ys = new BigSet();
          objectYs.set(object, ys);
        }
        ys.add(y);
      }
    } finally {
      pins.release();
    }
    if (added.length === 0) {
      return this;
    }
    return new TripleDeletions(
      this.numTriples,
      this.merge(added),
      predicateCounts,
      objectCounts,
      predicateObjectCounts,
      objectYs,
    );
  }

  /**
   * The positions of these deletions and the given sorted positions, which are not deleted,
   * as a sorted array, or as a bitmap if that is smaller.
   */
  protected merge(added: number[]): Float64Array | Bitmap {
    const count = this.count + added.length;
    if (count * 64 > this.numTriples) {
      const words = this.bitmap ?
        new Uint32Array(this.bitmap.words) :
        new Uint32Array(Math.ceil(this.numTriples / 32) + 2);
      for (const position of [ ...this.sorted ?? [], ...added ]) {
        words[wordOf(position)] |= 1 << (position & 31);
      }
      return Bitmap.create(this.numTriples, words);
    }
    // Sparse deletions are never dense before
    const sorted = this.sorted!;
    const merged = new Float64Array(count);
    let i = 0;
    let j = 0;
    for (let k = 0; k < count; k++) {
      merged[k] = j >= added.length || (i < sorted.length && sorted[i] < added[j]) ? sorted[i++] : added[j++];
    }
    return merged;
  }

  /**
   * If the triple at the given position is deleted.
   */
  public has(position: number): boolean {
    if (this.bitmap) {
      return this.bitmap.access(position);
    }
    const sorted = this.sorted!;
    const index = lowerBound(sorted, position);
    return index < sorted.length && sorted[index] === position;
  }

  /**
   * The first deleted position at or after the given one, or the number of triples if there is none.
   */
  public next(position: number): number {
    if (this.bitmap) {
      return this.bitmap.nextOne(position);
    }
    const sorted = this.sorted!;
    const index = lowerBound(sorted, position);
    return index < sorted.length ? sorted[index] : this.numTriples;
  }

  /**
   * The number of deleted triples in a range of positions.
   * @param from First position (inclusive).
   * @param to Last position (exclusive).
   */
  public countIn(from: number, to: number): number {
    if (to <= from) {
      return 0;
    }
    if (this.bitmap) {
      return this.bitmap.rank1(to - 1) - (from === 0 ? 0 : this.bitmap.rank1(from - 1));
    }
    return lowerBound(this.sorted!, to) - lowerBound(this.sorted!, from);
  }

  /**
   * The number of deleted triples with the given predicate.
   */
  public countPredicate(predicate: number): number {
    return this.predicateCounts.get(predicate) ?? 0;
  }

  /**
   * The number of deleted triples with the given object, and optionally the given predicate.
   * @param object The object id.
   * @param predicate The predicate id, or 0.
   */
  public countObject(object: number, predicate: number): number {
    return predicate === 0 ?
      this.objectCounts.get(object) ?? 0 :
      this.predicateObjectCounts.get(predicate)?.get(object) ?? 0;
  }

  /**
   * If the triple of the given Y position and object is deleted.
   */
  public hasObject(y: number, object: number): boolean {
    return this.objectYs.get(object)?.has(y) ?? false;
  }

  /**
   * The deleted positions, in increasing order.
   */
  public* positions(): Generator<number> {
    if (this.sorted) {
      yield* this.sorted;
      return;
    }
    for (let position = this.next(0); position < this.numTriples; position = this.next(position + 1)) {
      yield position;
    }
  }
}

/**
 * The index of the first value that is not smaller than the given one, in a sorted array.
 */
function lowerBound(sorted: Float64Array, value: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (sorted[middle] < value) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

function increment(counts: Map<number, number>, key: number): void {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}
