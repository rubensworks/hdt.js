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

// Below this length, insertion sort is faster than a native sort, and most subjects have fewer triples
const INSERTION_SORT_LENGTH = 16;

/**
 * Sort numbers in a range of an array.
 */
function sortRange(values: Float64Array, start: number, end: number): void {
  if (end - start > INSERTION_SORT_LENGTH) {
    values.subarray(start, end).sort();
    return;
  }
  for (let i = start + 1; i < end; i++) {
    const value = values[i];
    let j = i - 1;
    while (j >= start && values[j] > value) {
      values[j + 1] = values[j];
      j--;
    }
    values[j + 1] = value;
  }
}

/**
 * Writes triples in SPO order as bitmap triples, skipping duplicates.
 */
class BitmapTriplesWriter {
  // Lists of predicates per subject (Y) and of objects per subject and predicate (Z), ending at one-bits
  private readonly ys: Uint32Array;
  private readonly zs: Uint32Array;
  private readonly yEnds: Float64Array;
  private readonly zEnds: Float64Array;
  private numY = 0;
  private numZ = 0;
  private numYEnds = 0;
  private numZEnds = 0;
  private lastS = 0;
  private lastP = 0;
  private lastO = 0;

  public constructor(
    length: number,
    private readonly numPredicates: number,
    private readonly numObjects: number,
  ) {
    this.ys = new Uint32Array(length);
    this.zs = new Uint32Array(length);
    this.yEnds = new Float64Array(Math.max(1, length));
    this.zEnds = new Float64Array(Math.max(1, length));
  }

  public add(s: number, p: number, o: number): void {
    if (s === this.lastS && p === this.lastP && o === this.lastO) {
      // Duplicate
      return;
    }
    if (s !== this.lastS || p !== this.lastP) {
      if (s !== this.lastS && this.numY > 0) {
        this.yEnds[this.numYEnds++] = this.numY - 1;
      }
      if (this.numZ > 0) {
        this.zEnds[this.numZEnds++] = this.numZ - 1;
      }
      this.ys[this.numY++] = p;
    }
    this.zs[this.numZ++] = o;
    this.lastS = s;
    this.lastP = p;
    this.lastO = o;
  }

  public build(): IBitmapTriplesParts {
    const { numY, numZ } = this;
    // Like hdt-cpp, the bitmaps end with a one-bit, even without triples
    this.yEnds[this.numYEnds++] = Math.max(0, numY - 1);
    this.zEnds[this.numZEnds++] = Math.max(0, numZ - 1);
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    return {
      numTriples: numZ,
      bitmapY: Bitmap.fromOnes(Math.max(1, numY), this.yEnds.subarray(0, this.numYEnds)),
      bitmapZ: Bitmap.fromOnes(Math.max(1, numZ), this.zEnds.subarray(0, this.numZEnds)),
      // Predicates and objects use the bits of the largest id
      arrayY: LogArray.fromValues(this.ys.subarray(0, numY), bitsFor(this.numPredicates), cache),
      arrayZ: LogArray.fromValues(this.zs.subarray(0, numZ), bitsFor(this.numObjects), cache),
    };
  }
}

/**
 * Triples as the ids of their terms in arrays, of which the given length is used.
 */
export interface ITripleIds {
  subjects: Uint32Array;
  predicates: Uint32Array;
  objects: Uint32Array;
  length: number;
}

/**
 * Collects triples of temporary ids, and converts them into bitmap triples in SPO order.
 */
export class TriplesBuilder {
  /**
   * The largest number up to which pairs of a predicate and an object are sorted as one number,
   * beyond which it would be inexact.
   */
  public static maxExactKey = 2 ** 53;
  /**
   * The number of collected triples, including duplicates.
   */
  public length = 0;
  private subjects: Uint32Array = new Uint32Array(1_024);
  private predicates: Uint32Array = new Uint32Array(1_024);
  private objects: Uint32Array = new Uint32Array(1_024);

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

  /**
   * A builder of the given triples.
   */
  public static of(triples: ITripleIds): TriplesBuilder {
    const builder = new TriplesBuilder();
    builder.subjects = triples.subjects;
    builder.predicates = triples.predicates;
    builder.objects = triples.objects;
    builder.length = triples.length;
    return builder;
  }

  private static grow(array: Uint32Array): Uint32Array {
    const grown = new Uint32Array(array.length * 2);
    grown.set(array);
    return grown;
  }

  /**
   * Convert the collected triples into bitmap triples, given the final ids of the dictionary.
   */
  public build(dictionary: IDictionarySections): IBitmapTriplesParts {
    const { length, subjects, predicates, objects } = this;
    const { subjectIds, predicateIds, objectIds } = dictionary;
    const numShared = dictionary.shared.numStrings;
    const numSubjects = numShared + dictionary.subjects.numStrings;
    const writer = new BitmapTriplesWriter(
      length,
      dictionary.predicates.numStrings,
      numShared + dictionary.objects.numStrings,
    );

    // Count the triples per subject, which consecutive triples usually share, so that this reads mostly in order
    const starts = new Uint32Array(numSubjects + 2);
    for (let i = 0; i < length; i++) {
      starts[subjectIds[subjects[i]] + 1]++;
    }
    for (let subject = 1; subject < starts.length; subject++) {
      starts[subject] += starts[subject - 1];
    }
    // After the triples are put in place by subject, the triples of a subject end where the next subject starts
    // A power of two above all object ids, so that dividing by it is exact
    const objectRange = 2 ** bitsFor(numShared + dictionary.objects.numStrings);
    if ((dictionary.predicates.numStrings + 1) * objectRange <= TriplesBuilder.maxExactKey) {
      // The predicate and object of each triple in one number, which orders them like the pair
      const keys = new Float64Array(length);
      for (let i = 0; i < length; i++) {
        keys[starts[subjectIds[subjects[i]]]++] = (predicateIds[predicates[i]] * objectRange) + objectIds[objects[i]];
      }
      for (let subject = 1; subject <= numSubjects; subject++) {
        const end = starts[subject];
        sortRange(keys, starts[subject - 1], end);
        for (let i = starts[subject - 1]; i < end; i++) {
          const predicate = Math.floor(keys[i] / objectRange);
          writer.add(subject, predicate, keys[i] - (predicate * objectRange));
        }
      }
    } else {
      const order = new Uint32Array(length);
      for (let i = 0; i < length; i++) {
        order[starts[subjectIds[subjects[i]]]++] = i;
      }
      const predicateOf = (triple: number): number => predicateIds[predicates[triple]];
      const objectOf = (triple: number): number => objectIds[objects[triple]];
      for (let subject = 1; subject <= numSubjects; subject++) {
        const triples = order.subarray(starts[subject - 1], starts[subject])
          .sort((a, b) => (predicateOf(a) - predicateOf(b)) || (objectOf(a) - objectOf(b)));
        for (const triple of triples) {
          writer.add(subject, predicateOf(triple), objectOf(triple));
        }
      }
    }
    return writer.build();
  }
}
