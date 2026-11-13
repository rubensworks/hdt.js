import { PageCache } from '../io/PageCache';
import { Bitmap } from '../structure/Bitmap';
import { LogArray } from '../structure/LogArray';
import { bitsFor } from '../util/Bits';
import type { IDictionarySections } from './DictionaryBuilder';

/**
 * The structures of bitmap triples.
 */
export interface IBitmapTriplesParts {
  numTriples: number;
  bitmapY: Bitmap;
  bitmapZ: Bitmap;
  arrayY: LogArray;
  arrayZ: LogArray;
}

// Estimated number of bytes per triple, while collecting and converting
const BYTES_PER_TRIPLE = 72;

/**
 * Collects triples of temporary ids, and converts them into bitmap triples in SPO order.
 */
export class TriplesBuilder {
  /**
   * The number of collected triples, including duplicates.
   */
  public length = 0;
  private subjects = new Uint32Array(1_024);
  private predicates = new Uint32Array(1_024);
  private objects = new Uint32Array(1_024);

  /**
   * An estimate of the number of bytes of memory that building the triples needs.
   */
  public get estimatedBytes(): number {
    return this.length * BYTES_PER_TRIPLE;
  }

  /**
   * Add a triple of temporary ids.
   */
  public add(subject: number, predicate: number, object: number): void {
    if (this.length === this.subjects.length) {
      this.subjects = TriplesBuilder.grow(this.subjects);
      this.predicates = TriplesBuilder.grow(this.predicates);
      this.objects = TriplesBuilder.grow(this.objects);
    }
    this.subjects[this.length] = subject;
    this.predicates[this.length] = predicate;
    this.objects[this.length] = object;
    this.length++;
  }

  private static grow(array: Uint32Array<ArrayBuffer>): Uint32Array<ArrayBuffer> {
    const grown = new Uint32Array(array.length * 2);
    grown.set(array);
    return grown;
  }

  /**
   * Convert the collected triples into bitmap triples, given the final ids of the dictionary.
   */
  public build(dictionary: IDictionarySections): IBitmapTriplesParts {
    const { length } = this;
    const numShared = dictionary.shared.length;
    const subjects = new Uint32Array(length);
    const predicates = new Uint32Array(length);
    const objects = new Uint32Array(length);
    for (let i = 0; i < length; i++) {
      subjects[i] = dictionary.subjectIds[this.subjects[i]];
      predicates[i] = dictionary.predicateIds[this.predicates[i]];
      objects[i] = dictionary.objectIds[this.objects[i]];
    }

    // Stable counting sorts from the least significant component give SPO order
    let order = new Uint32Array(length);
    for (let i = 0; i < length; i++) {
      order[i] = i;
    }
    order = TriplesBuilder.countingSort(order, objects, numShared + dictionary.objects.length);
    order = TriplesBuilder.countingSort(order, predicates, dictionary.predicates.length);
    order = TriplesBuilder.countingSort(order, subjects, numShared + dictionary.subjects.length);

    // Lists of predicates per subject (Y) and of objects per subject and predicate (Z), ending at one-bits
    const ys = new Float64Array(length);
    const zs = new Float64Array(length);
    const yEnds = new Float64Array(Math.max(1, length));
    const zEnds = new Float64Array(Math.max(1, length));
    let numY = 0;
    let numZ = 0;
    let numYEnds = 0;
    let numZEnds = 0;
    let lastS = 0;
    let lastP = 0;
    let lastO = 0;
    for (let i = 0; i < length; i++) {
      const triple = order[i];
      const s = subjects[triple];
      const p = predicates[triple];
      const o = objects[triple];
      if (s === lastS && p === lastP && o === lastO) {
        // Duplicate
        continue;
      }
      if (s !== lastS || p !== lastP) {
        if (s !== lastS && numY > 0) {
          yEnds[numYEnds++] = numY - 1;
        }
        if (numZ > 0) {
          zEnds[numZEnds++] = numZ - 1;
        }
        ys[numY++] = p;
      }
      zs[numZ++] = o;
      lastS = s;
      lastP = p;
      lastO = o;
    }
    // Like hdt-cpp, the bitmaps end with a one-bit, even without triples
    yEnds[numYEnds++] = Math.max(0, numY - 1);
    zEnds[numZEnds++] = Math.max(0, numZ - 1);

    const cache = new PageCache(Number.POSITIVE_INFINITY);
    return {
      numTriples: numZ,
      bitmapY: Bitmap.fromOnes(Math.max(1, numY), yEnds.subarray(0, numYEnds)),
      bitmapZ: Bitmap.fromOnes(Math.max(1, numZ), zEnds.subarray(0, numZEnds)),
      // Like hdt-cpp, predicates use the bits of the largest predicate, and objects the bits of the number of triples
      arrayY: LogArray.fromValues(ys.subarray(0, numY), bitsFor(dictionary.predicates.length), cache),
      arrayZ: LogArray.fromValues(zs.subarray(0, numZ), bitsFor(numZ), cache),
    };
  }

  /**
   * Stably sort an order of triples by the given keys.
   */
  private static countingSort(
    order: Uint32Array<ArrayBuffer>,
    keys: Uint32Array,
    maxKey: number,
  ): Uint32Array<ArrayBuffer> {
    const starts = new Uint32Array(maxKey + 2);
    for (const triple of order) {
      starts[keys[triple] + 1]++;
    }
    for (let key = 1; key < starts.length; key++) {
      starts[key] += starts[key - 1];
    }
    const sorted = new Uint32Array(order.length);
    for (const triple of order) {
      sorted[starts[keys[triple]]++] = triple;
    }
    return sorted;
  }
}
