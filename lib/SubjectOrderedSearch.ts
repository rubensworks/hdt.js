import type * as RDF from '@rdfjs/types';
import { AsyncIterator } from 'asynciterator';
import type { PfcSection } from './dictionary/PfcSection';
import type { QuadTermName } from './DistinctTerms';
import { PinSet } from './io/PageCache';
import type { IBatchSizer, ISubjectRangeMemo } from './triples/TriplesSearcher';
import { compareTerms, TERM_TYPE_PRIORITY } from './util/compareTerms';
import type { Steps } from './util/Steps';
import { allSteps } from './util/Steps';

/**
 * Bindings with the term that they are ordered on.
 */
/**
 * Bindings, or a function that creates them once they are read,
 * since bindings that are skipped over do not need to be created.
 */
export type LazyBindings = RDF.Bindings | (() => RDF.Bindings);

export interface IKeyedBatch {
  items: LazyBindings[];
  keys: RDF.Term[];
  /**
   * The ids of the keys.
   */
  ids: number[];
}

/**
 * Steps that yield keyed batches, or promises when data must be loaded.
 */
export type KeyedSteps = Generator<IKeyedBatch | Promise<void>, void, undefined>;

/**
 * Subjects of one term type in one dictionary section.
 * Their ids follow the term order, except for literals, which must be sorted.
 */
export interface ISubjectGroup {
  termType: 'NamedNode' | 'BlankNode' | 'Literal';
  section: PfcSection;
  /**
   * Offset of the ids of the section.
   */
  offset: number;
  /**
   * Ranges of ids, start inclusive and end exclusive, in order.
   */
  ranges: [ number, number ][];
}

/**
 * The subjects of a group that match a pattern of ids.
 */
export interface ISubjectRun {
  group: ISubjectGroup;
  predicate: number;
  object: number;
  memo: ISubjectRangeMemo;
  /**
   * The size of batches of the steps of this run.
   */
  sizer: IBatchSizer;
}

interface IRunState {
  run: ISubjectRun;
  steps: KeyedSteps;
  batch: IKeyedBatch;
  index: number;
  done: boolean;
  /**
   * The subject from which the steps search.
   */
  from: number;
  /**
   * The subject after all subjects that the steps produced.
   */
  next: number;
  /**
   * The last key that was taken from this run.
   */
  lastKey: RDF.Term | undefined;
  /**
   * The id of the last key that was taken from this run.
   */
  lastId: number;
}

/**
 * A search of keyed bindings that can skip ahead.
 */
export interface ISeekableSearch {
  /**
   * Skip ahead to keys that are not before the given term, from the next produced batch onwards.
   */
  seek: (target: RDF.Term) => void;
  /**
   * Indicate that produced bindings were skipped, after which batches start small again.
   */
  skipped: () => void;
}

/**
 * The order of the ids of subjects of a document, instead of the term order.
 */
export interface IIdOrder {
  /**
   * Compares terms on their ids, which is the same function for all streams of the document.
   */
  comparator: (left: RDF.Term, right: RDF.Term) => number;
  /**
   * The id of a term in this order.
   */
  idOf: (term: RDF.Term) => number;
  /**
   * The ids of produced keys, which are recorded when bindings are read.
   */
  keyIds: WeakMap<RDF.Term, number>;
}

/**
 * Keyed steps in the term order of the given component, or in the id order if given,
 * which can skip ahead if they have a search.
 */
export interface IOrderedBindingsSteps {
  steps: KeyedSteps;
  order: QuadTermName;
  search?: ISeekableSearch;
  idOrder?: IIdOrder;
}

/**
 * Searches bindings in the term order of their subjects, by merging runs of subjects whose ids follow that order.
 * Ids follow the order of UTF-8 bytes within the subjects of one term type of one dictionary section,
 * which runs must bring into the term order.
 */
export class SubjectOrderedSearch implements ISeekableSearch {
  private readonly runsSteps: () => Steps<ISubjectRun[]>;
  private readonly createSteps: (run: ISubjectRun, from: number) => KeyedSteps;
  private readonly lowerBoundSteps: (group: ISubjectGroup, target: RDF.Term, pins: PinSet) => Steps<number>;
  private readonly batchSize: number;
  private readonly initialBatchSize: number;
  /**
   * The size of the next produced batch, which grows while bindings are read one after the other.
   */
  private outputSize: number;
  private runs: IRunState[] = [];
  private seekTarget: RDF.Term | undefined;
  private seekTargetId = 0;
  /**
   * If keys are merged in the order of their ids rather than in the term order.
   */
  private readonly idOf: ((term: RDF.Term) => number) | undefined;

  /**
   * @param runsSteps Determines the runs to merge.
   * @param createSteps Creates the steps of a run, from a given subject id onwards.
   * @param lowerBoundSteps Finds the first subject id of a group that is not before the given term.
   * @param batchSize Maximum number of bindings per produced batch.
   * @param initialBatchSize Number of bindings of the first produced batch, and of the first after skipping.
   * @param idOf The id of a term, if keys are merged in the order of their ids.
   */
  public constructor(
    runsSteps: () => Steps<ISubjectRun[]>,
    createSteps: (run: ISubjectRun, from: number) => KeyedSteps,
    lowerBoundSteps: (group: ISubjectGroup, target: RDF.Term, pins: PinSet) => Steps<number>,
    batchSize: number,
    initialBatchSize: number,
    idOf?: (term: RDF.Term) => number,
  ) {
    this.idOf = idOf;
    this.runsSteps = runsSteps;
    this.createSteps = createSteps;
    this.lowerBoundSteps = lowerBoundSteps;
    this.batchSize = batchSize;
    this.initialBatchSize = initialBatchSize;
    this.outputSize = initialBatchSize;
  }

  /**
   * Skip ahead to subjects that are not before the given term, from the next produced batch onwards.
   */
  public seek(target: RDF.Term): void {
    if (this.idOf) {
      const id = this.idOf(target);
      if (!this.seekTarget || this.seekTargetId < id) {
        this.seekTarget = target;
        this.seekTargetId = id;
      }
    } else if (!this.seekTarget || compareTerms(this.seekTarget, target) < 0) {
      this.seekTarget = target;
    }
    this.skipped();
  }

  /**
   * Compare two keys in the order that is merged in.
   */
  protected compare(leftKey: RDF.Term, leftId: number, rightKey: RDF.Term, rightId: number): number {
    return this.idOf ? leftId - rightId : compareTerms(leftKey, rightKey);
  }

  /**
   * Indicate that produced bindings were skipped, after which batches start small again,
   * so that later skips can use the index instead of reading many bindings.
   */
  public skipped(): void {
    this.outputSize = this.initialBatchSize;
    for (const state of this.runs) {
      state.run.sizer.size = this.initialBatchSize;
    }
  }

  /**
   * The merged bindings, as steps.
   */
  public* steps(): KeyedSteps {
    const runs: IRunState[] = (yield* this.runsSteps()).map((run): IRunState => ({
      run,
      steps: this.createSteps(run, 0),
      batch: createKeyedBatch(),
      index: 0,
      done: false,
      from: 0,
      next: 0,
      lastKey: undefined,
      lastId: 0,
    }));
    this.runs = runs;
    try {
      let output = createKeyedBatch();
      for (;;) {
        if (this.seekTarget) {
          const target = this.seekTarget;
          this.seekTarget = undefined;
          if (this.idOf) {
            this.seekRunsById(runs, this.seekTargetId);
          } else {
            yield* this.seekRunsSteps(runs, target);
          }
        }

        // Refill exhausted runs, loading their data in parallel
        const loads: Promise<void>[] = [];
        for (const state of runs) {
          while (!state.done && state.index >= state.batch.items.length) {
            const step = state.steps.next();
            if (step.done) {
              state.done = true;
            } else if (step.value instanceof Promise) {
              loads.push(step.value);
              break;
            } else {
              state.batch = step.value;
              state.index = 0;
              for (const id of step.value.ids) {
                state.next = Math.max(state.next, id + 1);
              }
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

        // Find the run with the first key, and the key that follows it in other runs
        let best: IRunState | undefined;
        let next: RDF.Term | undefined;
        let nextId = 0;
        for (const state of runs) {
          if (state.done) {
            continue;
          }
          const key = state.batch.keys[state.index];
          const id = state.batch.ids[state.index];
          if (!best) {
            best = state;
          } else if (this.compare(key, id, best.batch.keys[best.index], best.batch.ids[best.index]) < 0) {
            next = best.batch.keys[best.index];
            nextId = best.batch.ids[best.index];
            best = state;
          } else if (!next || this.compare(key, id, next, nextId) < 0) {
            next = key;
            nextId = id;
          }
        }
        if (!best) {
          break;
        }

        // A single remaining run can be passed on as is
        const { batch } = best;
        if (!next && output.items.length === 0 && best.index === 0 && batch.items.length <= this.outputSize) {
          best.index = batch.items.length;
          best.lastKey = batch.keys.at(-1);
          best.lastId = batch.ids.at(-1)!;
          yield batch;
          continue;
        }
        let i = best.index;
        for (;;) {
          appendKeyed(output, batch, i);
          i++;
          if (i >= batch.items.length || output.items.length >= this.outputSize ||
            (next && this.compare(batch.keys[i], batch.ids[i], next, nextId) > 0)) {
            break;
          }
        }
        best.index = i;
        best.lastKey = batch.keys[i - 1];
        best.lastId = batch.ids[i - 1];
        if (output.items.length >= this.outputSize) {
          this.outputSize = Math.min(this.outputSize * 4, this.batchSize);
          yield output;
          output = createKeyedBatch();
        }
      }
      if (output.items.length > 0) {
        yield output;
      }
    } finally {
      for (const state of runs) {
        state.steps.return();
      }
    }
  }

  /**
   * Skip all runs ahead to subjects of which the id is not before the given one.
   * Ids are the positions of subjects, so this needs no search.
   */
  protected seekRunsById(runs: IRunState[], target: number): void {
    for (const state of runs) {
      if (state.done || (state.lastKey && state.lastId >= target)) {
        continue;
      }
      const { ids } = state.batch;
      if (state.index < ids.length && ids.at(-1)! >= target) {
        const index = lowerBoundIds(ids, state.index, ids.length, target);
        if (index > state.index) {
          state.run.sizer.size = this.initialBatchSize;
        }
        state.index = index;
        continue;
      }
      // Subjects that were produced are not produced again
      const position = Math.max(state.from, state.next);
      const from = Math.max(position, target);
      if (from === position) {
        state.index = state.batch.items.length;
        state.run.sizer.size = this.initialBatchSize;
        continue;
      }
      this.restart(state, from);
    }
  }

  /**
   * Skip all runs ahead to subjects that are not before the given term.
   */
  protected* seekRunsSteps(runs: IRunState[], target: RDF.Term): Steps<void> {
    const priority = TERM_TYPE_PRIORITY[target.termType];
    const restarts: IRunState[] = [];
    for (const state of runs) {
      const runPriority = TERM_TYPE_PRIORITY[state.run.group.termType];
      if (state.done || runPriority > priority || (state.lastKey && compareTerms(state.lastKey, target) >= 0)) {
        continue;
      }
      if (runPriority < priority) {
        // All subjects of this run come before the target
        state.steps.return();
        state.done = true;
        continue;
      }
      const { keys } = state.batch;
      if (state.index < keys.length && compareTerms(keys.at(-1)!, target) >= 0) {
        const index = lowerBoundKeys(keys, state.index, keys.length, target);
        if (index > state.index) {
          state.run.sizer.size = this.initialBatchSize;
        }
        state.index = index;
        continue;
      }
      // Literals are sorted in memory, so their ids can not be skipped to
      if (state.run.group.termType !== 'Literal') {
        restarts.push(state);
      }
    }
    if (restarts.length === 0) {
      return;
    }

    // Runs of the same group share their lower bound
    const groups = [ ...new Set(restarts.map(state => state.run.group)) ];
    const pins = new PinSet();
    let bounds: number[];
    try {
      bounds = yield* allSteps(groups.map(group => this.lowerBoundSteps(group, target, pins)));
    } finally {
      pins.release();
    }
    for (const state of restarts) {
      // Subjects that were produced are not produced again
      const position = Math.max(state.from, state.next);
      const from = Math.max(position, bounds[groups.indexOf(state.run.group)]);
      if (from === position) {
        // The steps are already there, but continue with small batches
        state.index = state.batch.items.length;
        state.run.sizer.size = this.initialBatchSize;
        continue;
      }
      this.restart(state, from);
    }
  }

  /**
   * Restart the steps of a run from the given subject.
   */
  protected restart(state: IRunState, from: number): void {
    state.steps.return();
    state.steps = this.createSteps(state.run, from);
    state.from = from;
    state.batch = createKeyedBatch();
    state.index = 0;
    state.lastKey = undefined;
    state.lastId = 0;
    state.run.sizer.size = this.initialBatchSize;
  }
}

/**
 * The first position in a sorted range of ids that is not before the target.
 */
export function lowerBoundIds(ids: number[], from: number, to: number, target: number): number {
  let low = from;
  let high = to;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (ids[mid] < target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * The first position in a sorted range of keys that is not before the target.
 */
export function lowerBoundKeys(keys: RDF.Term[], from: number, to: number, target: RDF.Term): number {
  let low = from;
  let high = to;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (compareTerms(keys[mid], target) < 0) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * Matches strings with a code unit from U+D800, of which UTF-8 bytes and UTF-16 code units can sort differently.
 */
export const HIGH_CODE_UNIT = /[\uD800-\u{10FFFF}]/u;

/**
 * Bring keyed batches that are in the order of the UTF-8 bytes of their keys into the term order,
 * which compares UTF-16 code units.
 * Two keys that these orders compare differently both contain a code unit from U+D800,
 * and so do all keys between them, so it suffices to sort each sequence of such keys.
 */
export function* termOrderSteps(steps: KeyedSteps): KeyedSteps {
  let segment = createKeyedBatch();
  for (const step of steps) {
    if (step instanceof Promise) {
      yield step;
      continue;
    }
    const { keys } = step;
    if (segment.items.length === 0 && !keys.some(key => HIGH_CODE_UNIT.test(key.value))) {
      yield step;
      continue;
    }
    const output = createKeyedBatch();
    for (const [ i, key ] of keys.entries()) {
      if (HIGH_CODE_UNIT.test(key.value)) {
        appendKeyed(segment, step, i);
        continue;
      }
      if (segment.items.length > 0) {
        appendSorted(output, segment);
        segment = createKeyedBatch();
      }
      appendKeyed(output, step, i);
    }
    if (output.items.length > 0) {
      yield output;
    }
  }
  if (segment.items.length > 0) {
    const output = createKeyedBatch();
    appendSorted(output, segment);
    yield output;
  }
}

/**
 * Create an empty keyed batch with ids.
 */
export function createKeyedBatch(): IKeyedBatch {
  return { items: [], keys: [], ids: []};
}

/**
 * Append the bindings at the given position of a batch to another batch.
 */
export function appendKeyed(batch: IKeyedBatch, from: IKeyedBatch, i: number): void {
  batch.items.push(from.items[i]);
  batch.keys.push(from.keys[i]);
  batch.ids.push(from.ids[i]);
}

/**
 * Append keyed bindings to a batch in the term order of their keys.
 */
export function appendSorted(batch: IKeyedBatch, unsorted: IKeyedBatch): void {
  const order = unsorted.keys.map((key, i) => i)
    .sort((left, right) => compareTerms(unsorted.keys[left], unsorted.keys[right]));
  for (const i of order) {
    appendKeyed(batch, unsorted, i);
  }
}

/**
 * An async iterator over keyed steps, which knows the order of its bindings, and can skip ahead in it.
 */
export class KeyedStepsIterator extends AsyncIterator<RDF.Bindings> {
  public readonly resultOrder: QuadTermName[];
  /**
   * Skip ahead to the first bindings of which the given component is not before the given term.
   * Bindings that are produced may still come before it.
   * This is bound to this iterator, since it may be called as a detached function.
   */
  public readonly seekTo?: (component: QuadTermName, term: RDF.Term) => void;
  /**
   * The order of the keys if it is not the term order, for Comunica.
   */
  public readonly termComparator?: (left: RDF.Term, right: RDF.Term) => number;
  private steps: KeyedSteps | undefined;
  private items: LazyBindings[] = [];
  private keys: RDF.Term[] = [];
  private ids: number[] = [];
  private index = 0;
  private waiting = false;
  private readonly keyIds: WeakMap<RDF.Term, number> | undefined;

  /**
   * @param steps The steps.
   * @param resultOrder The component that the keys are of.
   * @param search The search of the steps, if they can skip ahead.
   * @param idOrder The order of ids that the keys are in, if not the term order.
   */
  public constructor(steps: KeyedSteps, resultOrder: QuadTermName, search?: ISeekableSearch, idOrder?: IIdOrder) {
    super();
    this.steps = steps;
    this.resultOrder = [ resultOrder ];
    if (idOrder) {
      this.termComparator = idOrder.comparator;
      this.keyIds = idOrder.keyIds;
    }
    if (search && idOrder) {
      this.seekTo = (component, term) => {
        if (!this.steps || component !== this.resultOrder[0]) {
          return;
        }
        const target = idOrder.idOf(term);
        if (this.index < this.items.length && this.ids.at(-1)! >= target) {
          const index = lowerBoundIds(this.ids, this.index, this.ids.length, target);
          if (index > this.index) {
            search.skipped();
          }
          this.index = index;
          return;
        }
        this.index = this.items.length;
        search.seek(term);
      };
    } else if (search) {
      this.seekTo = (component, term) => {
        if (!this.steps || component !== this.resultOrder[0]) {
          return;
        }
        if (this.index < this.items.length && compareTerms(this.keys.at(-1)!, term) >= 0) {
          const index = lowerBoundKeys(this.keys, this.index, this.keys.length, term);
          if (index > this.index) {
            search.skipped();
          }
          this.index = index;
          return;
        }
        this.index = this.items.length;
        search.seek(term);
      };
    }
    this.readable = true;
  }

  public override read(): RDF.Bindings | null {
    while (this.index >= this.items.length) {
      if (!this.steps || this.waiting) {
        return null;
      }
      let step: IteratorResult<IKeyedBatch | Promise<void>, void>;
      try {
        step = this.steps.next();
      } catch (error: unknown) {
        this.steps = undefined;
        this.destroy(<Error> error);
        return null;
      }
      if (step.done) {
        this.steps = undefined;
        this.close();
        return null;
      }
      if (step.value instanceof Promise) {
        // The steps may only continue once the data is loaded
        this.waiting = true;
        this.readable = false;
        step.value.then(() => {
          this.waiting = false;
          this.readable = true;
        }, (error: Error) => this.destroy(error));
        return null;
      }
      this.items = step.value.items;
      this.keys = step.value.keys;
      this.ids = step.value.ids;
      this.index = 0;
    }
    // Comparisons in the order of ids find the ids of keys that were read
    this.keyIds?.set(this.keys[this.index], this.ids[this.index]);
    const item = this.items[this.index++];
    return typeof item === 'function' ? item() : item;
  }

  // eslint-disable-next-line ts/naming-convention
  protected override _destroy(cause: Error | undefined, callback: (error?: Error) => void): void {
    // Release resources that the steps hold, such as pinned pages
    this.steps?.return();
    this.steps = undefined;
    callback();
  }
}
