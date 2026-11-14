import { PinSet } from '../io/PageCache';
import { Bitmap } from '../structure/Bitmap';
import { wordOf } from '../util/Bits';
import type { Steps } from '../util/Steps';
import { runSteps } from '../util/Steps';
import type { BitmapTriples } from './BitmapTriples';

/**
 * Triples of an HDT file that are deleted, by their positions in the SPO order of the file.
 * Besides the positions, it counts the deleted triples per predicate, object, and predicate-object pair,
 * so that counts of patterns that use the index stay exact.
 * Instances are immutable, so that queries over a set of deletions are not affected by later deletions.
 */
export class TripleDeletions {
  /**
   * The deleted positions as one-bits.
   */
  public readonly bitmap: Bitmap;
  private readonly predicateCounts: Map<number, number>;
  private readonly objectCounts: Map<number, number>;
  private readonly predicateObjectCounts: Map<number, Map<number, number>>;
  // Per object, the Y positions of its deleted triples, since a Y position and object identify a triple
  private readonly objectYs: Map<number, Set<number>>;

  protected constructor(
    bitmap: Bitmap,
    predicateCounts: Map<number, number>,
    objectCounts: Map<number, number>,
    predicateObjectCounts: Map<number, Map<number, number>>,
    objectYs: Map<number, Set<number>>,
  ) {
    this.bitmap = bitmap;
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
      Bitmap.create(triples.numTriples, new Uint32Array(Math.ceil(triples.numTriples / 32) + 2)),
      new Map(),
      new Map(),
      new Map(),
      new Map(),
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
    const words = new Uint32Array(this.bitmap.words);
    const predicateCounts = new Map(this.predicateCounts);
    const objectCounts = new Map(this.objectCounts);
    const predicateObjectCounts = new Map([ ...this.predicateObjectCounts ]
      .map(([ predicate, counts ]) => [ predicate, new Map(counts) ]));
    const objectYs = new Map([ ...this.objectYs ].map(([ object, ys ]) => [ object, new Set(ys) ]));
    const added = [ ...new Set(positions) ]
      .filter((position) => {
        if (!Number.isInteger(position) || position < 0 || position >= triples.numTriples) {
          throw new RangeError(`Invalid triple position ${position}`);
        }
        return !this.bitmap.access(position);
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
        words[wordOf(z)] |= 1 << (z & 31);
        increment(predicateCounts, predicate);
        increment(objectCounts, object);
        let counts = predicateObjectCounts.get(predicate);
        if (!counts) {
          counts = new Map();
          predicateObjectCounts.set(predicate, counts);
        }
        increment(counts, object);
        let ys = objectYs.get(object);
        if (!ys) {
          ys = new Set();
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
      Bitmap.create(this.bitmap.bits, words),
      predicateCounts,
      objectCounts,
      predicateObjectCounts,
      objectYs,
    );
  }

  /**
   * The number of deleted triples.
   */
  public get count(): number {
    return this.bitmap.ones;
  }

  /**
   * If the triple at the given position is deleted.
   */
  public has(position: number): boolean {
    return this.bitmap.access(position);
  }

  /**
   * The first deleted position at or after the given one, or the number of triples if there is none.
   */
  public next(position: number): number {
    return this.bitmap.nextOne(position);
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
    return this.bitmap.rank1(to - 1) - (from === 0 ? 0 : this.bitmap.rank1(from - 1));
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
    for (let position = this.next(0); position < this.bitmap.bits; position = this.next(position + 1)) {
      yield position;
    }
  }
}

function increment(counts: Map<number, number>, key: number): void {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}
