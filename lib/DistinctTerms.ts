import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import { BigSet } from 'big-collections';
import { TripleComponentRole } from './dictionary/FourSectionDictionary';
import { matchesDefaultGraph } from './dictionary/TermConverter';
import type { HdtDocument } from './HdtDocument';
import { PinSet } from './io/PageCache';
import { StepsIterator } from './StepsIterator';
import type { ItemSteps } from './util/Steps';
import { noSteps, runStepsSynchronously } from './util/Steps';

export type QuadTermName = 'subject' | 'predicate' | 'object' | 'graph';

const POSITIONS: QuadTermName[] = [ 'subject', 'predicate', 'object', 'graph' ];
const MAX_CACHED_COUNTS = 10_000;

/**
 * A request for distinct terms, with positions as 0 (subject), 1 (predicate), 2 (object), or 3 (graph).
 */
interface IDistinctQuery {
  positions: number[];
  patterns: [number, number, number][];
  key: string;
}

/**
 * Determines distinct combinations of terms in triples, which must be done synchronously.
 */
export class DistinctTerms {
  private readonly document: HdtDocument;
  private readonly counts = new Map<string, number>();

  public constructor(document: HdtDocument) {
    this.document = document;
  }

  /**
   * Count the distinct combinations of the given terms.
   * Equal literals with different ids, such as "a" and "a"^^xsd:string, are counted separately,
   * so this may be an overestimate.
   * @param termNames The positions of the terms.
   * @param filters Terms to filter on, in the order of subject, predicate, object, and graph.
   */
  public count(termNames: QuadTermName[], filters?: (RDF.Term | undefined)[]): number {
    const query = this.prepare(termNames, filters);
    if (!query) {
      return 0;
    }
    let count = this.counts.get(query.key);
    if (count === undefined) {
      count = this.countUncached(query);
      if (this.counts.size >= MAX_CACHED_COUNTS) {
        this.counts.clear();
      }
      this.counts.set(query.key, count);
    }
    return count;
  }

  /**
   * Produce the distinct combinations of the given terms.
   * @param termNames The positions of the terms.
   * @param filters Terms to filter on, in the order of subject, predicate, object, and graph.
   */
  public match(termNames: QuadTermName[], filters?: (RDF.Term | undefined)[]): AsyncIterator<RDF.Term[]> {
    const query = this.prepare(termNames, filters);
    return new StepsIterator(query ? this.matchSteps(query) : noSteps());
  }

  protected prepare(termNames: QuadTermName[], filters: (RDF.Term | undefined)[] = []): IDistinctQuery | undefined {
    if (!matchesDefaultGraph(filters[3])) {
      return undefined;
    }
    const pins = new PinSet();
    let patterns: [number, number, number][];
    try {
      patterns = runStepsSynchronously(this.document.toIdPatternsSteps(filters[0], filters[1], filters[2], pins));
    } finally {
      pins.release();
    }
    if (patterns.length === 0) {
      return undefined;
    }
    const positions = termNames.map(name => POSITIONS.indexOf(name));
    return { positions, patterns, key: `${positions.join(',')}|${patterns.map(pattern => pattern.join(',')).join('|')}` };
  }

  protected countUncached(query: IDistinctQuery): number {
    const { dictionary, triples } = this.document;
    const positions = query.positions.filter(position => position < 3).sort((a, b) => a - b);
    const [ pattern ] = query.patterns;
    if (query.patterns.length === 1 && pattern.every(id => id === 0) && !this.document.deletions) {
      // Without filters and deletions, the dictionary and triples determine the counts
      switch (positions.join(',')) {
        case '':
          return Math.min(triples.numTriples, 1);
        case '0':
          return dictionary.numSubjects;
        case '1':
          return dictionary.numPredicates;
        case '2':
          return dictionary.numObjects;
        case '0,1':
          return triples.arrayY.length;
        case '0,1,2':
          return triples.numTriples;
      }
    }
    if (query.patterns.length === 1 && pattern[0] === 0 && pattern[1] > 0 && pattern[2] === 0 &&
      positions.includes(0) !== positions.includes(2) && !this.document.deletions) {
      // Distinct subjects or objects of a predicate are counted from the index
      const { searcher } = this.document;
      const count = runStepsSynchronously(positions.includes(0) ?
        searcher.countPredicateSubjectsSteps(pattern[1]) :
        searcher.countPredicateObjectsSteps(pattern[1]));
      if (count !== undefined) {
        return count;
      }
    }
    let count = 0;
    for (const step of this.distinctIdSteps(query)) {
      count += (<number[][]> step).length;
    }
    return count;
  }

  /**
   * Produce distinct tuples of ids for the subject, predicate, and object positions of the query.
   */
  protected* distinctIdSteps(query: IDistinctQuery): ItemSteps<number[]> {
    const positions = query.positions.filter(position => position < 3);
    // Triples are distinct, so projections onto all varying positions are distinct as well
    const varying = [ 0, 1, 2 ].filter(position => query.patterns.some(pattern => pattern[position] === 0));
    const distinct = query.patterns.length === 1 && varying.every(position => positions.includes(position));
    // Tuples are combined into numbers if that is exact, which is faster than strings
    const { numSubjects, numPredicates, numObjects } = this.document.dictionary;
    const sizes = [ numSubjects + 1, numPredicates + 1, numObjects + 1 ];
    const numeric = positions.reduce((product, position) => product * sizes[position], 1) <= Number.MAX_SAFE_INTEGER;
    // Ids of a single position are deduplicated in a bitmap, which is faster than a set
    const bitmap = !distinct && positions.length === 1 ?
      new Uint32Array(Math.ceil(sizes[positions[0]] / 32)) :
      undefined;
    const seen = new BigSet<number | string>();
    for (const [ s, p, o ] of query.patterns) {
      for (const step of this.document.searcher.searchSteps(s, p, o, {
        offset: 0,
        limit: Number.POSITIVE_INFINITY,
        batchSize: 4_096,
      })) {
        const batch = <Exclude<typeof step, Promise<void>>> step;
        const ids = [ batch.subjects, batch.predicates, batch.objects ];
        const tuples: number[][] = [];
        for (let i = 0; i < batch.length; i++) {
          if (bitmap) {
            const id = ids[positions[0]][i];
            const word = Math.floor(id / 32);
            const bit = 1 << (id % 32);
            if ((bitmap[word] & bit) !== 0) {
              continue;
            }
            bitmap[word] |= bit;
          } else if (!distinct) {
            let key: number | string = 0;
            if (numeric) {
              for (const position of positions) {
                key = (key * sizes[position]) + ids[position][i];
              }
            } else {
              key = positions.map(position => ids[position][i]).join(',');
            }
            if (seen.has(key)) {
              continue;
            }
            seen.add(key);
          }
          tuples.push(positions.map(position => ids[position][i]));
        }
        yield tuples;
      }
    }
  }

  protected* matchSteps(query: IDistinctQuery): ItemSteps<RDF.Term[]> {
    const { dictionary, dataFactory } = this.document;
    const positions = query.positions;
    const idPositions = positions.filter(position => position < 3);
    const [ pattern ] = query.patterns;
    if (query.patterns.length === 1 && pattern.every(id => id === 0) && idPositions.length === 1 &&
      !this.document.deletions) {
      // Without filters and deletions, a single position can be produced from the dictionary
      const position = idPositions[0];
      const last = [ dictionary.numSubjects, dictionary.numPredicates, dictionary.numObjects ][position];
      const role = [ TripleComponentRole.subject, TripleComponentRole.predicate, TripleComponentRole.object ][position];
      yield* this.document.termsSteps([[ 1, last, role ]], term => positions
        .map(name => name === 3 ? dataFactory.defaultGraph() : term));
      return;
    }
    // Equal literals can have different ids, so tuples with those are deduplicated
    const objectIndex = idPositions.indexOf(2);
    const seenTwins = new BigSet<string>();
    for (const step of this.distinctIdSteps(query)) {
      const tuples = <number[][]> step;
      const pins = new PinSet();
      const terms: RDF.Term[][] = [];
      for (const [ index, position ] of idPositions.entries()) {
        const ids = tuples.map(tuple => tuple[index]);
        terms.push(yield* this.document.resolveTerms(ids, ids.length, position, pins));
      }
      const items: RDF.Term[][] = [];
      for (const [ i, tuple ] of tuples.entries()) {
        if (objectIndex >= 0) {
          const smallest = yield* this.document.equalLiteralSteps(tuple[objectIndex], terms[objectIndex][i], pins);
          if (smallest > 0) {
            const key = tuple.map((id, index) => index === objectIndex ? smallest : id).join(',');
            if (seenTwins.has(key)) {
              continue;
            }
            seenTwins.add(key);
          }
        }
        items.push(positions.map(position => position === 3 ?
          dataFactory.defaultGraph() :
          terms[idPositions.indexOf(position)][i]));
      }
      pins.release();
      yield items;
    }
  }
}
