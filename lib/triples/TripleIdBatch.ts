/**
 * A batch of triples as ids.
 * Its arrays may be reused for the next batch of the same search.
 */
export interface ITripleIdBatch {
  subjects: Float64Array;
  predicates: Float64Array;
  objects: Float64Array;
  length: number;
}

/**
 * Create an empty batch with the given capacity.
 */
export function createTripleIdBatch(capacity: number): ITripleIdBatch {
  return {
    subjects: new Float64Array(capacity),
    predicates: new Float64Array(capacity),
    objects: new Float64Array(capacity),
    length: 0,
  };
}

/**
 * A count of triples, which is either exact or an upper bound or estimate.
 */
export interface ITripleCount {
  count: number;
  exact: boolean;
}
