import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import type { QuadTermName } from './DistinctTerms';
import type { HdtDocument } from './HdtDocument';
import { StepsIterator } from './StepsIterator';
import type { IKeyedBatch, IOrderedBindingsSteps, ISeekableSearch, KeyedSteps } from './SubjectOrderedSearch';
import { appendKeyed, createKeyedBatch, KeyedStepsIterator, lowerBoundKeys } from './SubjectOrderedSearch';
import type { ITripleCount } from './triples/TripleIdBatch';
import { compareTerms } from './util/compareTerms';
import type { ItemSteps } from './util/Steps';

const INITIAL_BATCH_SIZE = 16;
const BATCH_SIZE = 4_096;

/**
 * A union of documents that contain disjoint triples, such as the segments of an updatable dataset,
 * as an extended RDF/JS source for Comunica, like a single document.
 * Since triples are disjoint, they are not deduplicated.
 * Bindings that each document produces in the order of a component are merged in that order,
 * so that they can still be merge-joined.
 */
export class HdtUnion {
  public readonly documents: HdtDocument[];
  public readonly features: {
    quotedTripleFiltering: boolean;
    indexNodes: boolean;
    indexDistinctTerms: boolean;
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
  ) => RDF.Bindings[];

  /**
   * Count the distinct combinations of the given terms, which may be an overestimate.
   * For multiple documents, this is the sum of their counts, since terms can occur in several documents.
   * Only available if all documents are synchronous.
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
   * @param documents The documents, which must not contain the same triples.
   */
  public constructor(documents: HdtDocument[]) {
    this.documents = documents;
    // Nodes and distinct terms of multiple documents would have to be deduplicated
    this.features = documents.length === 1 ?
      documents[0].features :
        { quotedTripleFiltering: true, indexNodes: false, indexDistinctTerms: false };
    this.hasBlankNodes = documents.every(document => document.hasBlankNodes === false) ?
      false :
      documents.some(document => document.hasBlankNodes) || undefined;
    if (documents.every(document => document.getBindings)) {
      this.getBindings = (bindingsFactory, subject, predicate, object, graph) => documents
        .flatMap(document => document.getBindings!(bindingsFactory, subject, predicate, object, graph));
    }
    if (documents.every(document => document.countDistinctTerms)) {
      this.countDistinctTerms = (termNames, filters) => documents
        .reduce((sum, document) => sum + document.countDistinctTerms!(termNames, filters), 0);
    }
    if (documents.length === 1) {
      const [ document ] = documents;
      this.matchDistinctTerms = document.matchDistinctTerms;
      this.countNodes = graph => document.countNodes(graph);
      this.matchNodes = graph => document.matchNodes(graph);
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
    return new StepsIterator(concatSteps(this.documents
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
  ): AsyncIterator<RDF.Bindings> {
    if (this.documents.length === 1) {
      return this.documents[0].matchBindings(bindingsFactory, subject, predicate, object, graph);
    }
    const ordered = this.documents
      .map(document => document.orderedBindingsSteps(bindingsFactory, subject, predicate, object, graph));
    const [ first ] = ordered;
    if (first && ordered.every(steps => steps && steps.order === first.order)) {
      const all = <IOrderedBindingsSteps[]> ordered;
      const merge = new KeyedStepsMerge(all);
      return new KeyedStepsIterator(merge.steps(), first.order, all.every(steps => steps.search) ? merge : undefined);
    }
    for (const steps of ordered) {
      steps?.steps.return();
    }
    return new StepsIterator(concatSteps(this.documents.map(document => () => document
      .bindingsSteps(bindingsFactory, subject, predicate, object, graph))));
  }

  /**
   * Count the triples matching the given pattern.
   * Variables and undefined terms are wildcards.
   */
  public async countTriples(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
  ): Promise<ITripleCount> {
    const counts = await Promise.all(this.documents
      .map(document => document.countTriples(subject, predicate, object)));
    return {
      count: counts.reduce((sum, count) => sum + count.count, 0),
      exact: counts.every(count => count.exact),
    };
  }

  /**
   * Count the quads matching the given pattern, which is an estimate for some patterns.
   * Variables and undefined terms are wildcards.
   */
  public async countQuads(
    subject?: RDF.Term,
    predicate?: RDF.Term,
    object?: RDF.Term,
    graph?: RDF.Term,
  ): Promise<number> {
    const counts = await Promise.all(this.documents
      .map(document => document.countQuads(subject, predicate, object, graph)));
    return counts.reduce((sum, count) => sum + count, 0);
  }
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
