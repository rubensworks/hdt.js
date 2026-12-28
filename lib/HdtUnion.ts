import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import type { PfcSection } from './dictionary/PfcSection';
import type { QuadTermName } from './DistinctTerms';
import type { HdtDocument, IMatchBindingsOptions } from './HdtDocument';
import type { IRdfJsSourceExtended } from './IRdfJsSourceExtended';
import { StepsIterator } from './StepsIterator';
import type { IKeyedBatch, IOrderedBindingsSteps, ISeekableSearch, KeyedSteps } from './SubjectOrderedSearch';
import { appendKeyed, createKeyedBatch, KeyedStepsIterator, lowerBoundKeys } from './SubjectOrderedSearch';
import { compareTerms } from './util/compareTerms';
import type { ItemSteps } from './util/Steps';

const INITIAL_BATCH_SIZE = 16;
const BATCH_SIZE = 4_096;
// Documents of at most this many triples get sets of their terms, so that patterns of other terms skip them
const FILTER_MAXIMUM_TRIPLES = 100_000;

/**
 * The dictionary strings of a document per role, in the order subject, predicate, and object.
 */
type TermFilter = [ Set<string>, Set<string>, Set<string> ];

/**
 * A union of documents that contain disjoint triples, such as the segments of an updatable dataset,
 * as an extended RDF/JS source for Comunica, like a single document.
 * Since triples are disjoint, they are not deduplicated.
 * Bindings that each document produces in the order of a component are merged in that order,
 * so that they can still be merge-joined.
 */
export class HdtUnion implements IRdfJsSourceExtended {
  public readonly documents: HdtDocument[];
  public readonly features: {
    quotedTripleFiltering: boolean;
    indexNodes: boolean;
    indexDistinctTerms: boolean;
    // Only for a single document
    indexDistinctSubjectCounts?: boolean;
    indexDistinctObjectCounts?: boolean;
    unusedVariables: boolean;
    offsetLimit: boolean;
    bgp: boolean;
  };

  /**
   * If false, these documents certainly contain no blank nodes.
   */
  public readonly hasBlankNodes: boolean | undefined;

  /**
   * Synchronously get all bindings matching the given pattern.
   * Only available if all documents are synchronous.
   */
  public readonly getBindings?: (
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    options?: IMatchBindingsOptions,
  ) => RDF.Bindings[];

  /**
   * Count the distinct combinations of the given terms, which may be an overestimate.
   * For a single document, this is the `countDistinctTerms` of the document.
   * For multiple documents, this is the sum of their counts, since terms can occur in several documents,
   * which is only available if all documents are synchronous.
   */
  public readonly countDistinctTerms?: (termNames: QuadTermName[], filters?: (RDF.Term | undefined)[]) => number;

  /**
   * Produce the distinct combinations of the given terms, which is only available for a single document.
   */
  public readonly matchDistinctTerms?: (
    termNames: QuadTermName[],
    filters?: (RDF.Term | undefined)[],
  ) => AsyncIterator<RDF.Term[]>;

  /**
   * Count the nodes in the given graph, which is only available for a single document.
   */
  public readonly countNodes?: (graph: RDF.Term) => number;

  /**
   * Produce the nodes in the given graph, which is only available for a single document.
   */
  public readonly matchNodes?: (graph: RDF.Term) => AsyncIterator<[RDF.Term, RDF.Term]>;

  /**
   * Evaluate a basic graph pattern, which is only available for a single document.
   */
  public readonly matchBgp?: (
    patterns: RDF.BaseQuad[],
    projection: RDF.Variable[],
  ) => AsyncIterator<(RDF.Term | undefined)[]> | undefined;

  /**
   * Estimate the number of solutions of a basic graph pattern, which is only available for a single document.
   */
  public readonly countBgp?: (patterns: RDF.BaseQuad[], projection: RDF.Variable[]) => Promise<number>;

  // Per document, the sets of its terms, null if it has none, or undefined if they are not created yet
  private readonly filters: (TermFilter | null | undefined)[];

  /**
   * @param documents The documents, which must not contain the same triples.
   */
  public constructor(documents: HdtDocument[]) {
    this.documents = documents;
    this.filters = Array.from<TermFilter | null | undefined>({ length: documents.length });
    // Nodes and distinct terms of multiple documents would have to be deduplicated,
    // and basic graph patterns would have to be joined across documents
    this.features = documents.length === 1 ?
      documents[0].features :
        // Offsets of several documents would have to be counted over all of them
        {
          quotedTripleFiltering: true,
          indexNodes: false,
          indexDistinctTerms: false,
          unusedVariables: true,
          offsetLimit: false,
          bgp: false,
        };
    this.hasBlankNodes = documents.every(document => document.hasBlankNodes === false) ?
      false :
      documents.some(document => document.hasBlankNodes) || undefined;
    if (documents.every(document => document.getBindings)) {
      this.getBindings = (bindingsFactory, subject, predicate, object, graph, options) => {
        const documents = this.candidates(subject, predicate, object);
        if (documents.length === 1) {
          return documents[0].getBindings!(bindingsFactory, subject, predicate, object, graph, options);
        }
        const unused = { unusedVariables: options?.unusedVariables };
        const all = documents
          .flatMap(document => document.getBindings!(bindingsFactory, subject, predicate, object, graph, unused));
        const offset = options?.offset ?? 0;
        return all.slice(offset, offset + (options?.limit ?? all.length));
      };
    }
    if (documents.length > 1 && documents.every(document => document.features.indexDistinctTerms)) {
      this.countDistinctTerms = (termNames, filters) => documents
        .reduce((sum, document) => sum + document.countDistinctTerms!(termNames, filters), 0);
    }
    if (documents.length === 1) {
      const [ document ] = documents;
      this.countDistinctTerms = document.countDistinctTerms;
      this.matchDistinctTerms = document.matchDistinctTerms;
      this.countNodes = graph => document.countNodes(graph);
      this.matchNodes = graph => document.matchNodes(graph);
      this.matchBgp = (patterns, projection) => document.matchBgp(patterns, projection);
      this.countBgp = (patterns, projection) => document.countBgp(patterns, projection);
    }
  }

  /**
   * Match quads, as an RDF/JS source.
   * Variables and undefined terms are wildcards.
   */
  public match(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
  ): AsyncIterator<RDF.Quad> {
    return new StepsIterator(concatSteps(this.candidates(subject, predicate, object)
      .map(document => () => document.matchSteps(subject, predicate, object, graph))));
  }

  /**
   * Match bindings for the variables in the given pattern, as an extended RDF/JS source for Comunica.
   * A graph variable is bound to the default graph.
   */
  public matchBindings(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    options?: IMatchBindingsOptions,
  ): AsyncIterator<RDF.Bindings> {
    const unused = options?.unusedVariables;
    const documents = this.candidates(subject, predicate, object);
    if (documents.length === 1) {
      return documents[0].matchBindings(bindingsFactory, subject, predicate, object, graph, options);
    }
    if (options?.offset !== undefined || options?.limit !== undefined) {
      // Offsets of several documents are counted over all of them
      return new StepsIterator(concatSteps(documents.map(document => () => document
        .bindingsSteps(bindingsFactory, subject, predicate, object, graph, { unusedVariables: unused }))))
        .transform({ offset: options.offset ?? 0, limit: options.limit ?? Number.POSITIVE_INFINITY });
    }
    // Without matching documents, the bindings are in the order that the documents would produce
    const order = documents.length === 0 ?
      this.documents[0]?.bindingsOrder(subject, predicate, object, graph, unused) :
      undefined;
    if (order) {
      const merge = new KeyedStepsMerge([]);
      return new KeyedStepsIterator(merge.steps(), order, merge);
    }
    const ordered = documents
      .map(document => document.orderedBindingsSteps(bindingsFactory, subject, predicate, object, graph, unused));
    const [ first ] = ordered;
    if (first && ordered.every(steps => steps && steps.order === first.order)) {
      const all = <IOrderedBindingsSteps[]> ordered;
      const merge = new KeyedStepsMerge(all);
      return new KeyedStepsIterator(merge.steps(), first.order, all.every(steps => steps.search) ? merge : undefined);
    }
    for (const steps of ordered) {
      steps?.steps.return();
    }
    return new StepsIterator(concatSteps(documents.map(document => () => document
      .bindingsSteps(bindingsFactory, subject, predicate, object, graph, options))));
  }

  /**
   * Count the quads matching the given pattern, as a cardinality that is exact or an estimate.
   * Variables and undefined terms are wildcards.
   */
  public async countQuadsCardinality(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
  ): Promise<RDF.QueryResultCardinality> {
    const counts = await Promise.all(this.candidates(subject, predicate, object)
      .map(document => document.countQuadsCardinality(subject, predicate, object, graph)));
    return {
      type: counts.every(count => count.type === 'exact') ? 'exact' : 'estimate',
      value: counts.reduce((sum, count) => sum + count.value, 0),
    };
  }

  /**
   * Count the quads matching the given pattern, which is an estimate for some patterns,
   * as `countQuadsCardinality` tells.
   * Variables and undefined terms are wildcards.
   */
  public async countQuads(
    subject?: RDF.Term,
    predicate?: RDF.Term,
    object?: RDF.Term,
    graph?: RDF.Term,
  ): Promise<number> {
    return (await this.countQuadsCardinality(subject, predicate, object, graph)).value;
  }

  /**
   * The documents that may contain triples of the given pattern,
   * leaving out small documents that do not contain all of its terms.
   */
  protected candidates(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
  ): HdtDocument[] {
    if (this.documents.length < 2) {
      return this.documents;
    }
    const { converter } = this.documents[0];
    const strings = [ subject, predicate, object ]
      .map(term => term && term.termType !== 'Variable' ? converter.termToStrings(term) : undefined);
    if (strings.every(variants => !variants)) {
      return this.documents;
    }
    return this.documents.filter((document, i) => {
      const filter = this.filterOf(i);
      return !filter || strings.every((variants, role) => !variants || variants.some(value => filter[role].has(value)));
    });
  }

  /**
   * The sets of terms of a document, which are only created for small synchronous documents.
   */
  protected filterOf(index: number): TermFilter | null {
    let filter = this.filters[index];
    if (filter === undefined) {
      const document = this.documents[index];
      filter = document.synchronous && document.triples.numTriples <= FILTER_MAXIMUM_TRIPLES ?
        createFilter(document) :
        null;
      this.filters[index] = filter;
    }
    return filter;
  }
}

/**
 * Create the sets of the terms of a synchronous document.
 */
function createFilter(document: HdtDocument): TermFilter {
  const { shared, subjects, predicates, objects } = document.dictionary;
  const strings = (section: PfcSection): string[] => {
    const values: string[] = [];
    for (let block = 0; block < section.numBlocks; block++) {
      // Synchronous documents load blocks without waiting, for which this returns no promise
      // eslint-disable-next-line ts/no-floating-promises
      section.ensureBlocks([ block ]);
      const last = Math.min(section.numStrings, (block + 1) * section.blockSize);
      for (let id = (block * section.blockSize) + 1; id <= last; id++) {
        values.push(section.extract(id));
      }
    }
    return values;
  };
  const sharedStrings = strings(shared);
  return [
    new Set([ ...sharedStrings, ...strings(subjects) ]),
    new Set(strings(predicates)),
    new Set([ ...sharedStrings, ...strings(objects) ]),
  ];
}

/**
 * The steps of the given steps one after the other, which are created when they are needed.
 */
function* concatSteps<T>(stepsList: (() => ItemSteps<T>)[]): ItemSteps<T> {
  for (const steps of stepsList) {
    yield* steps();
  }
}

interface IMergeState {
  source: IOrderedBindingsSteps;
  batch: IKeyedBatch;
  index: number;
  done: boolean;
}

/**
 * Merges keyed steps that are each in the term order of their keys into one sequence in that order,
 * which can skip ahead if all of them can.
 */
export class KeyedStepsMerge implements ISeekableSearch {
  private readonly states: IMergeState[];
  private seekTarget: RDF.Term | undefined;
  /**
   * The size of the next produced batch, which grows while bindings are read one after the other.
   */
  private outputSize = INITIAL_BATCH_SIZE;

  public constructor(sources: IOrderedBindingsSteps[]) {
    this.states = sources.map(source => ({ source, batch: createKeyedBatch(), index: 0, done: false }));
  }

  public seek(target: RDF.Term): void {
    if (!this.seekTarget || compareTerms(this.seekTarget, target) < 0) {
      this.seekTarget = target;
    }
    this.skipped();
  }

  public skipped(): void {
    this.outputSize = INITIAL_BATCH_SIZE;
    for (const state of this.states) {
      state.source.search?.skipped();
    }
  }

  /**
   * The merged bindings, as steps.
   */
  public* steps(): KeyedSteps {
    const { states } = this;
    try {
      let output = createKeyedBatch();
      for (;;) {
        if (this.seekTarget) {
          this.applySeek(this.seekTarget);
          this.seekTarget = undefined;
        }

        // Refill exhausted sources, loading their data in parallel
        const loads: Promise<void>[] = [];
        for (const state of states) {
          while (!state.done && state.index >= state.batch.items.length) {
            const step = state.source.steps.next();
            if (step.done) {
              state.done = true;
            } else if (step.value instanceof Promise) {
              loads.push(step.value);
              break;
            } else {
              state.batch = step.value;
              state.index = 0;
            }
          }
        }
        if (loads.length > 0) {
          if (output.items.length > 0) {
            yield output;
            output = createKeyedBatch();
          }
          yield Promise.all(loads).then(() => {});
          continue;
        }

        // Find the source with the first key, and the key that follows it in other sources
        let best: IMergeState | undefined;
        let next: RDF.Term | undefined;
        for (const state of states) {
          if (state.done) {
            continue;
          }
          const key = state.batch.keys[state.index];
          if (!best) {
            best = state;
          } else if (compareTerms(key, best.batch.keys[best.index]) < 0) {
            next = best.batch.keys[best.index];
            best = state;
          } else if (!next || compareTerms(key, next) < 0) {
            next = key;
          }
        }
        if (!best) {
          break;
        }

        // A single remaining source can be passed on as is
        const { batch } = best;
        if (!next && output.items.length === 0 && best.index === 0 && batch.items.length <= this.outputSize) {
          best.index = batch.items.length;
          yield batch;
          continue;
        }
        let i = best.index;
        for (;;) {
          appendKeyed(output, batch, i);
          i++;
          if (i >= batch.items.length || output.items.length >= this.outputSize ||
            (next && compareTerms(batch.keys[i], next) > 0)) {
            break;
          }
        }
        best.index = i;
        if (output.items.length >= this.outputSize) {
          this.outputSize = Math.min(this.outputSize * 4, BATCH_SIZE);
          yield output;
          output = createKeyedBatch();
        }
      }
      if (output.items.length > 0) {
        yield output;
      }
    } finally {
      for (const state of states) {
        state.source.steps.return();
      }
    }
  }

  /**
   * Skip the buffered bindings of all sources ahead to the target, and let sources skip ahead themselves otherwise.
   */
  protected applySeek(target: RDF.Term): void {
    for (const state of this.states) {
      const { keys } = state.batch;
      if (state.done) {
        continue;
      }
      if (state.index < keys.length && compareTerms(keys.at(-1)!, target) >= 0) {
        state.index = lowerBoundKeys(keys, state.index, keys.length, target);
      } else {
        state.index = keys.length;
        state.source.search!.seek(target);
      }
    }
  }
}
