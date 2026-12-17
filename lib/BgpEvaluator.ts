import type * as RDF from '@rdfjs/types';
import { TripleComponentRole } from './dictionary/FourSectionDictionary';
import type { HdtDocument } from './HdtDocument';
import { PinSet } from './io/PageCache';
import type { PagedRegion } from './io/PagedRegion';
import type { IBitmap } from './structure/Bitmap';
import type { LogArray } from './structure/LogArray';
import { PagedBitmap } from './structure/PagedBitmap';
import type { ITripleIdBatch } from './triples/TripleIdBatch';
import type { TriplesIndex } from './triples/TriplesIndex';
import type { ItemSteps, Steps } from './util/Steps';
import { allSteps, valueSteps } from './util/Steps';

// Triples of a predicate that are read to estimate its number of distinct objects
const SAMPLE_SIZE = 256;
const UNBOUNDED = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: 4_096 };
// Without a read cost, patterns are semi-joined if they have at most this many times as many triples as lookups
const SEMI_JOIN_FACTOR = 4;
// Round trips that lookups of subjects take, and that semi-joins take at most
const LOOKUP_ROUNDS = 4;
const SEMI_JOIN_ROUNDS = 2;

/**
 * Options for evaluating basic graph patterns.
 */
export interface IBgpOptions {
  /**
   * Number of bindings of which the lookups of a pattern are done together.
   * Defaults to 4096 for documents that load synchronously, and 65536 otherwise.
   */
  batchSize?: number;
  /**
   * If patterns of which the other variables occur nowhere else and are not projected are counted
   * instead of enumerated. Defaults to true.
   */
  countDangling?: boolean;
  /**
   * Maximum number of Z values of a subject that are loaded along with its Y values. Defaults to 0.
   */
  subjectPrefetch?: number;
  /**
   * If triples of constant objects are counted per predicate when planning, instead of bounded by all their triples.
   * Defaults to true.
   */
  exactObjectCounts?: boolean;
  /**
   * If patterns with a bound subject and a constant predicate and object are semi-joined,
   * by reading their subjects via the object index once, instead of looking up each bound subject.
   * By default, they are if that is expected to read fewer bytes, counting the round trips it saves as reads,
   * or, for sources without a read cost, if they have at most 4 times as many triples as there are lookups.
   */
  semiJoins?: boolean;
  /**
   * Receives the statistics of each stage of the plan once evaluation ends.
   */
  onStats?: (stages: IBgpStageStats[]) => void;
}

/**
 * Statistics of a stage of a plan.
 */
export interface IBgpStageStats {
  pattern: string;
  kind: 'scan' | 'join' | 'count';
  estimate: number;
  inputRows: number;
  outputRows: number;
  lookups: number;
  batches: number;
}

/**
 * A triple pattern of terms, of which variables are RDF/JS variables.
 */
export type BgpPattern = [ RDF.Term, RDF.Term, RDF.Term ];

// Bindings as ids, one column per variable in row-major order, with a multiplicity per row
interface IRows {
  ids: Float64Array;
  weights: Float64Array;
  length: number;
}

type RowSteps = Generator<IRows | Promise<void>, void, undefined>;

interface IPattern {
  terms: BgpPattern;
  // Variable per position, or -1 for constants
  vars: number[];
  // Ids of constants per position, empty for variables
  constants: number[][];
  // Triples matching the constants
  count: number;
  // Distinct subjects and estimated distinct objects of the predicate
  subjects: number;
  objects: number;
}

interface IStage {
  pattern: IPattern;
  kind: 'scan' | 'join' | 'count';
  // Per position: variable bound before this stage, or -1
  inputs: number[];
  // Per position: variable that this stage binds and keeps, or -1
  outputs: number[];
  // Per position: position earlier in the pattern with the same new variable, or -1
  repeats: number[];
  stats: IBgpStageStats;
  // Per predicate and object, the subjects of a pattern that is semi-joined instead of looked up
  subjects?: Map<string, Set<number>>;
}

interface ILookup {
  length: number;
  columns: Float64Array[];
}

/**
 * Evaluates basic graph patterns over a document in id space,
 * as bind joins of which the lookups of batches of bindings load their data together.
 * Only projected variables are converted to terms.
 */
export class BgpEvaluator {
  private readonly document: HdtDocument;
  private readonly batchSize: number;
  private readonly countDangling: boolean;
  private readonly onStats: ((stages: IBgpStageStats[]) => void) | undefined;
  private readonly subjectPrefetch: number;
  private readonly exactObjectCounts: boolean;
  private readonly semiJoins: boolean | undefined;
  private readonly numShared: number;
  private width = 0;
  // Role of the ids of each variable
  private roles: TripleComponentRole[] = [];

  public constructor(document: HdtDocument, options: IBgpOptions = {}) {
    this.document = document;
    // Remote documents need fewer round trips with larger batches
    this.batchSize = options.batchSize ?? (document.synchronous ? 4_096 : 65_536);
    this.countDangling = options.countDangling ?? true;
    this.onStats = options.onStats;
    this.subjectPrefetch = options.subjectPrefetch ?? 0;
    this.exactObjectCounts = options.exactObjectCounts ?? true;
    this.semiJoins = options.semiJoins;
    this.numShared = document.dictionary.numShared;
  }

  /**
   * The solutions of the patterns as rows of terms of the projected variables, as steps.
   * Variables that are not in the patterns are undefined.
   */
  public* evaluateSteps(patterns: BgpPattern[], projection: RDF.Variable[]): ItemSteps<(RDF.Term | undefined)[]> {
    const { prepared, names, dangling } = yield* this.prepareAllSteps(patterns, projection);
    if (prepared.length === 0) {
      yield [ Array.from<undefined>({ length: projection.length }) ];
      return;
    }
    const stages = this.plan(prepared, dangling);
    let steps = this.scanSteps(stages[0]);
    for (const stage of stages.slice(1)) {
      steps = this.joinSteps(stage, steps);
    }
    try {
      yield* this.decodeSteps(steps, projection.map(variable => names.get(variable.value) ?? -1));
    } finally {
      this.onStats?.(stages.map(stage => stage.stats));
    }
  }

  /**
   * The estimated number of solutions of the patterns, as planned,
   * which is only 0 if a pattern has no triples, since patterns that match may well be correlated.
   */
  public* estimateSteps(patterns: BgpPattern[], projection: RDF.Variable[]): Steps<number> {
    const { prepared, dangling } = yield* this.prepareAllSteps(patterns, projection);
    if (prepared.some(pattern => pattern.count === 0)) {
      return 0;
    }
    if (prepared.length === 0) {
      return 1;
    }
    const stages = this.plan(prepared, dangling);
    return Math.max(1, stages.at(-1)!.stats.estimate);
  }

  /**
   * If the patterns can be evaluated, which is not the case if a variable is both a predicate and a subject or object.
   */
  public static supports(patterns: BgpPattern[]): boolean {
    const predicates = new Set<string>();
    const others = new Set<string>();
    for (const [ subject, predicate, object ] of patterns) {
      if (predicate.termType === 'Variable') {
        predicates.add(predicate.value);
      }
      for (const term of [ subject, object ]) {
        if (term.termType === 'Variable') {
          others.add(term.value);
        }
      }
    }
    return ![ ...predicates ].some(name => others.has(name));
  }

  /**
   * Look up the constants and the cardinalities of the patterns.
   */
  protected* prepareAllSteps(patterns: BgpPattern[], projection: RDF.Variable[]): Steps<{
    prepared: IPattern[];
    names: Map<string, number>;
    dangling: boolean[];
  }> {
    const names = new Map<string, number>();
    const occurrences: number[] = [];
    const prepared: IPattern[] = patterns.map((terms) => {
      const vars = terms.map((term) => {
        if (term.termType !== 'Variable') {
          return -1;
        }
        if (!names.has(term.value)) {
          names.set(term.value, names.size);
          occurrences.push(0);
        }
        const index = names.get(term.value)!;
        occurrences[index]++;
        return index;
      });
      return { terms, vars, constants: [[], [], []], count: 0, subjects: 1, objects: 1 };
    });
    // Predicate ids and subject or object ids can not be compared
    for (const [ name, index ] of names) {
      const inPredicate = prepared.some(({ vars }) => vars[1] === index);
      const inOther = prepared.some(({ vars }) => vars[0] === index || vars[2] === index);
      if (inPredicate && inOther) {
        throw new Error(`Variable ?${name} in predicate and subject or object positions is not supported`);
      }
    }
    this.width = names.size;
    this.roles = Array.from({ length: names.size }, () => TripleComponentRole.subject);
    const projected = new Set(projection.map(variable => names.get(variable.value)));
    const dangling = occurrences.map((count, index) => this.countDangling && count === 1 && !projected.has(index));
    const shared = occurrences.map(count => count > 1);

    const pins = new PinSet();
    try {
      // The index loads while constants are looked up
      yield* allSteps<unknown>([
        allSteps(prepared.map(pattern => this.constantsSteps(pattern, pins))),
        ...prepared.some(({ vars }) => vars[0] >= 0) ? [ this.document.indexSteps() ] : [],
      ]);
      yield* allSteps(prepared.map(pattern => this.prepareSteps(pattern, shared, pins)));
    } finally {
      pins.release();
    }
    return { prepared, names, dangling };
  }

  /**
   * Look up the constants of a pattern.
   */
  protected* constantsSteps(pattern: IPattern, pins: PinSet): Steps<void> {
    const { terms, vars } = pattern;
    const ids = yield* allSteps(terms.map((term, position) => vars[position] < 0 ?
      this.document.termToIdsSteps(term, position, pins) :
      valueSteps<number[] | undefined>([])));
    pattern.constants = ids.map(values => values ?? []);
  }

  /**
   * Estimate the cardinalities of a pattern of which the constants are looked up.
   */
  protected* prepareSteps(pattern: IPattern, shared: boolean[], pins: PinSet): Steps<void> {
    const { document } = this;
    const { vars } = pattern;
    const combinations = this.combinations(pattern);
    if (combinations.length === 0) {
      pattern.count = 0;
      return;
    }
    const needsIndex = vars[0] >= 0;
    const index = needsIndex ? yield* document.indexSteps() : undefined;
    // Patterns of which the object variable may be bound before the subject need distinct objects
    const sampled = vars[0] >= 0 && vars[2] >= 0 && shared[vars[2]] && vars[1] < 0;
    const [ counts, distinctSubjects, samples ] = yield* allSteps<number[]>([
      // Triples of a constant object bound those with its predicate, and need no searches of predicates
      allSteps(combinations.map(([ s, p, o ]) => s === 0 && o > 0 && !this.exactObjectCounts ?
        this.countSteps(0, 0, o, pins) :
        this.countSteps(s, p, o, pins))),
      vars[0] >= 0 && vars[1] < 0 && index ?
        allSteps(pattern.constants[1].map(p => this.distinctSubjectsSteps(index, p, pins))) :
        valueSteps([ document.dictionary.numSubjects ]),
      sampled ?
        allSteps(pattern.constants[1].map(p => this.distinctObjectsSteps(p))) :
        valueSteps([ vars[0] < 0 ? Number.POSITIVE_INFINITY : document.dictionary.numObjects ]),
    ]);
    pattern.count = sum(counts);
    pattern.subjects = sum(distinctSubjects);
    pattern.objects = Math.min(pattern.count, sum(samples));
  }

  /**
   * The number of subjects of a predicate, which is its number of entries in the predicate index.
   */
  protected* distinctSubjectsSteps(index: TriplesIndex, predicate: number, pins: PinSet): Steps<number> {
    const [ from, to ] = yield* this.predicateRangeSteps(index, predicate, pins);
    return to - from;
  }

  /**
   * Estimate the number of distinct objects of a predicate from the objects of its first triples,
   * with the Chao1 estimator.
   */
  protected* distinctObjectsSteps(predicate: number): Steps<number> {
    const frequencies = new Map<number, number>();
    let total = 0;
    for (const step of this.document.searcher
      .searchSteps(0, predicate, 0, { offset: 0, limit: SAMPLE_SIZE, batchSize: SAMPLE_SIZE })) {
      if (step instanceof Promise) {
        yield step;
        continue;
      }
      for (let i = 0; i < step.length; i++) {
        frequencies.set(step.objects[i], (frequencies.get(step.objects[i]) ?? 0) + 1);
      }
      total += step.length;
    }
    if (total < SAMPLE_SIZE) {
      return frequencies.size;
    }
    let once = 0;
    let twice = 0;
    for (const frequency of frequencies.values()) {
      once += frequency === 1 ? 1 : 0;
      twice += frequency === 2 ? 1 : 0;
    }
    return frequencies.size + (twice > 0 ? (once * once) / (2 * twice) : (once * (once - 1)) / 2);
  }

  /**
   * Count the triples of a pattern of ids exactly.
   */
  protected* countSteps(s: number, p: number, o: number, pins: PinSet): Steps<number> {
    const { count, exact } = yield* this.document.searcher.countSteps(s, p, o, pins);
    if (exact) {
      return count;
    }
    let total = 0;
    for (const step of this.document.searcher.searchSteps(s, p, o, UNBOUNDED)) {
      if (step instanceof Promise) {
        yield step;
      } else {
        total += step.length;
      }
    }
    return total;
  }

  /**
   * The patterns of ids of the constants of a pattern, with 0 for variables.
   */
  protected combinations(pattern: IPattern): number[][] {
    let combinations: number[][] = [[]];
    for (let position = 0; position < 3; position++) {
      const ids = pattern.vars[position] < 0 ? pattern.constants[position] : [ 0 ];
      combinations = combinations.flatMap(prefix => ids.map(id => [ ...prefix, id ]));
    }
    return combinations;
  }

  /**
   * Order the patterns greedily by their estimated number of resulting bindings.
   * Estimates assume that the values of a variable are contained in those of the pattern with fewer distinct values.
   */
  protected plan(patterns: IPattern[], dangling: boolean[]): IStage[] {
    const bound = new Set<number>();
    // Estimated distinct values per variable
    const domains = new Map<number, number>();
    const remaining = [ ...patterns ];
    const stages: IStage[] = [];
    let rows = 1;
    while (remaining.length > 0) {
      let best = -1;
      let bestEstimate = Number.POSITIVE_INFINITY;
      let bestRank = 0;
      let bestKind: IStage['kind'] = 'scan';
      for (const [ i, pattern ] of remaining.entries()) {
        const { kind, estimate } = this.estimate(pattern, stages.length === 0, bound, domains, dangling, rows);
        // Counts and lookups by subject are cheaper, so they win ties
        const rank = kind === 'count' ? 0 : (pattern.vars[0] >= 0 && bound.has(pattern.vars[0]) ? 1 : 2);
        if (best < 0 || estimate < bestEstimate * 0.999 || (estimate <= bestEstimate * 1.001 && rank < bestRank)) {
          best = i;
          bestEstimate = estimate;
          bestRank = rank;
          bestKind = kind;
        }
      }
      const [ pattern ] = remaining.splice(best, 1);
      const { vars } = pattern;
      const inputs = vars.map(v => v >= 0 && bound.has(v) ? v : -1);
      const first = vars.map((v, position) => v >= 0 && !bound.has(v) && vars.indexOf(v) === position);
      const outputs = vars.map((v, position) => first[position] && !dangling[v] ? v : -1);
      const repeats = vars.map((v, position) => v >= 0 && !bound.has(v) && !first[position] ? vars.indexOf(v) : -1);
      for (const [ position, v ] of vars.entries()) {
        if (v >= 0) {
          if (first[position]) {
            this.roles[v] = position;
          }
          domains.set(v, Math.min(
            domains.get(v) ?? Number.POSITIVE_INFINITY,
            this.distinct(pattern, position),
            Math.max(1, bestEstimate),
          ));
        }
      }
      for (const v of vars) {
        if (v >= 0) {
          bound.add(v);
        }
      }
      rows = Math.max(bestEstimate, 1e-3);
      stages.push({
        pattern,
        kind: bestKind,
        inputs,
        outputs,
        repeats,
        stats: {
          pattern: pattern.terms.map(term => term.termType === 'Variable' ? `?${term.value}` : `<${term.value}>`)
            .join(' '),
          kind: bestKind,
          estimate: Math.round(bestEstimate),
          inputRows: 0,
          outputRows: 0,
          lookups: 0,
          batches: 0,
        },
      });
    }
    return stages;
  }

  /**
   * The estimated number of distinct values at a position of a pattern.
   */
  protected distinct(pattern: IPattern, position: number): number {
    const values = position === 0 ? pattern.subjects : (position === 2 ? pattern.objects : pattern.count);
    return Math.max(1, Math.min(pattern.count, values));
  }

  /**
   * Estimate the bindings after a pattern.
   */
  protected estimate(
    pattern: IPattern,
    first: boolean,
    bound: Set<number>,
    domains: Map<number, number>,
    dangling: boolean[],
    rows: number,
  ): { kind: IStage['kind']; estimate: number } {
    const { vars } = pattern;
    let estimate = rows * pattern.count;
    let existing = rows;
    for (const position of [ 0, 2 ]) {
      const v = vars[position];
      if (v >= 0 && bound.has(v)) {
        // Distinct values of the predicate, of which the values of the variable are assumed to be part
        const values = Math.max(1, position === 0 ? pattern.subjects : pattern.objects);
        const domain = domains.get(v)!;
        estimate /= Math.max(domain, values);
        existing *= Math.min(1, this.distinct(pattern, position) / domain);
      }
    }
    if (first) {
      return { kind: 'scan', estimate };
    }
    // Patterns that bind no kept variables only change the multiplicity of bindings
    const counted = vars.every((v, position) => v < 0 || bound.has(v) ||
      (dangling[v] && vars.indexOf(v) === position));
    if (counted) {
      const hasDangling = vars.some(v => v >= 0 && !bound.has(v));
      return { kind: 'count', estimate: Math.min(rows, hasDangling ? existing : estimate) };
    }
    return { kind: 'join', estimate };
  }

  /**
   * Produce the bindings of the first pattern.
   */
  protected* scanSteps(stage: IStage): RowSteps {
    const { vars } = stage.pattern;
    if (vars[0] >= 0 && vars[1] < 0 && vars[2] >= 0 && stage.outputs[0] >= 0 && stage.outputs[2] < 0 &&
      stage.repeats[2] < 0 && !this.document.deletions) {
      const index = yield* this.document.indexSteps();
      if (index) {
        yield* this.subjectsScanSteps(stage, index);
        return;
      }
    }
    const out = new RowBuffer(this.width, 16);
    for (const [ s, p, o ] of this.combinations(stage.pattern)) {
      stage.stats.lookups++;
      for (const step of this.document.searcher.searchSteps(s, p, o, UNBOUNDED)) {
        if (step instanceof Promise) {
          yield step;
          continue;
        }
        this.appendScan(stage, step, out);
        if (out.length >= this.batchSize) {
          stage.stats.outputRows += out.length;
          yield out.take();
        }
      }
    }
    if (out.length > 0) {
      stage.stats.outputRows += out.length;
      yield out.take();
    }
  }

  /**
   * Produce the subjects of a predicate with their number of objects, via the predicate index,
   * for a pattern of which the object variable is only counted.
   */
  protected* subjectsScanSteps(stage: IStage, index: TriplesIndex): RowSteps {
    const { triples } = this.document;
    const subject = stage.outputs[0];
    const width = this.width;
    for (const predicate of stage.pattern.constants[1]) {
      stage.stats.lookups++;
      const pins = new PinSet();
      let from: number;
      let to: number;
      try {
        [ from, to ] = yield* this.predicateRangeSteps(index, predicate, pins);
      } finally {
        pins.release();
      }
      for (let start = from; start < to; start += this.batchSize) {
        const end = Math.min(to, start + this.batchSize);
        const chunkPins = new PinSet();
        try {
          const loading = index.predicateArray.ensure(start, end, chunkPins);
          if (loading) {
            yield loading;
          }
          const ys = new Float64Array(end - start);
          index.predicateArray.decode(start, end, ys, 0);
          const loadingBits = both(
            triples.ensureSubjects(ys, 0, ys.length, chunkPins),
            triples.ensureZRanges(ys, 0, ys.length, chunkPins),
          );
          if (loadingBits) {
            yield loadingBits;
          }
          const out = new RowBuffer(width, ys.length);
          for (const y of ys) {
            const zFrom = triples.zStart(y);
            out.ids[(out.length * width) + subject] = triples.subjectOfY(y);
            out.weights[out.length++] = triples.zRangeEnd(y, y + 1, zFrom) - zFrom;
          }
          stage.stats.outputRows += out.length;
          yield out.take();
        } finally {
          chunkPins.release();
        }
      }
    }
  }

  /**
   * The range of a predicate in the predicate index.
   */
  protected* predicateRangeSteps(index: TriplesIndex, predicate: number, pins: PinSet): Steps<[number, number]> {
    const bitmap = index.predicateBitmap;
    if (predicate > bitmap.ones) {
      return [ 0, 0 ];
    }
    const loading = both(
      predicate > 1 ? bitmap.ensureSelect(predicate - 1, pins) : undefined,
      bitmap.ensureSelect(predicate, pins),
    );
    if (loading) {
      yield loading;
    }
    return [ predicate === 1 ? 0 : bitmap.select1(predicate - 1) + 1, bitmap.select1(predicate) + 1 ];
  }

  // Hot loops are kept out of generators, which V8 optimizes less well
  protected appendScan(stage: IStage, batch: ITripleIdBatch, out: RowBuffer): void {
    const { outputs, repeats } = stage;
    const columns = [ batch.subjects, batch.predicates, batch.objects ];
    const width = this.width;
    // Consecutive triples that only differ in uncounted variables are merged
    const merging = stage.pattern.vars.some((v, position) => v >= 0 && outputs[position] < 0 && repeats[position] < 0);
    out.ensure(out.length + batch.length);
    const { ids, weights } = out;
    for (let i = 0; i < batch.length; i++) {
      if (!this.repeatsMatch(repeats, columns, i)) {
        continue;
      }
      const row = out.length * width;
      for (let position = 0; position < 3; position++) {
        if (outputs[position] >= 0) {
          ids[row + outputs[position]] = columns[position][i];
        }
      }
      if (merging && out.length > 0 && sameRow(ids, row - width, row, width)) {
        weights[out.length - 1]++;
      } else {
        weights[out.length++] = 1;
      }
    }
  }

  /**
   * If positions of a repeated variable have the same ids.
   */
  protected repeatsMatch(repeats: number[], columns: Float64Array[], i: number): boolean {
    for (let position = 1; position < 3; position++) {
      const other = repeats[position];
      if (other >= 0 && (columns[position][i] !== columns[other][i] ||
        (other !== 1 && columns[position][i] > this.numShared && position !== other))) {
        return false;
      }
    }
    return true;
  }

  /**
   * Join a pattern to the given bindings.
   */
  protected* joinSteps(stage: IStage, input: RowSteps): RowSteps {
    for (const item of input) {
      if (item instanceof Promise) {
        yield item;
        continue;
      }
      stage.stats.inputRows += item.length;
      stage.stats.batches++;
      yield* this.joinBatchSteps(stage, item);
    }
  }

  protected* joinBatchSteps(stage: IStage, rows: IRows): RowSteps {
    const { keys, lookupOf } = this.lookupKeys(stage, rows);
    const counting = stage.kind === 'count';
    let results: (ILookup | number)[];
    const { vars } = stage.pattern;
    if (stage.subjects ?? (yield* this.semiJoinsSteps(stage, keys.length))) {
      stage.subjects ??= yield* this.subjectsOfSteps(stage);
      const { subjects } = stage;
      results = keys.map(([ s, p, o ]) => subjects.get(`${p} ${o}`)!.has(s) ? 1 : 0);
    } else {
      stage.stats.lookups += keys.length;
      const pins = new PinSet();
      const bySubject = (vars[0] < 0 || stage.inputs[0] >= 0) && vars[1] < 0 && !this.document.deletions;
      try {
        results = bySubject ?
          yield* this.subjectLookupsSteps(keys, stage, counting, pins) :
          yield* allSteps<ILookup | number>(keys.map(([ s, p, o ]) => counting ?
            this.countSteps(s, p, o, pins) :
            this.collectSteps(s, p, o, stage)));
      } finally {
        pins.release();
      }
    }
    const combinations = lookupOf.length / Math.max(1, rows.length);
    const cursor = { row: 0, combination: 0, offset: 0 };
    while (cursor.row < rows.length) {
      const out = new RowBuffer(this.width, Math.min(this.batchSize, rows.length));
      if (counting) {
        this.emitCounted(rows, lookupOf, combinations, <number[]> results, out, cursor);
      } else {
        this.emitJoined(stage, rows, lookupOf, combinations, <ILookup[]> results, out, cursor);
      }
      if (out.length > 0) {
        stage.stats.outputRows += out.length;
        yield out.take();
      }
    }
  }

  /**
   * If a pattern with a bound subject and a constant predicate and object is semi-joined,
   * by reading its subjects via the object index once, instead of looking up each subject.
   * Lookups of subjects take 4 rounds of reads, while the subjects of the pattern take at most 2,
   * since counting it found its range in the object index.
   */
  protected* semiJoinsSteps(stage: IStage, lookups: number): Steps<boolean> {
    const { vars, count } = stage.pattern;
    if (this.semiJoins === false || stage.kind !== 'count' || vars[0] < 0 || stage.inputs[0] < 0 || vars[1] >= 0 ||
      vars[2] >= 0) {
      return false;
    }
    const index = yield* this.document.indexSteps();
    if (!index) {
      return false;
    }
    if (this.semiJoins) {
      return true;
    }
    const { bitmapY, arrayY, bitmapZ, arrayZ } = this.document.triples;
    const cost = arrayZ.region.source.readCost;
    if (!cost) {
      return count <= SEMI_JOIN_FACTOR * lookups;
    }
    // Each lookup reads a position of each part of the triples, and each subject of the pattern one of bitmapY
    const lookupBytes = [ regionOf(bitmapY), arrayY.region, regionOf(bitmapZ), arrayZ.region ]
      .reduce((total, region) => total + spreadBytes(region, lookups), 0);
    const semiJoinBytes = ((count * index.objectArray.bits) / 8) + spreadBytes(regionOf(bitmapY), count);
    return semiJoinBytes <= lookupBytes + ((LOOKUP_ROUNDS - SEMI_JOIN_ROUNDS) * cost);
  }

  /**
   * The subjects of a pattern with a constant predicate and object, per predicate and object.
   */
  protected* subjectsOfSteps(stage: IStage): Steps<Map<string, Set<number>>> {
    const options = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: Math.max(1, stage.pattern.count) };
    const combinations = this.combinations(stage.pattern);
    const subjects = yield* allSteps(combinations.map(([ , p, o ]) => this.collectSubjectsSteps(p, o, options)));
    stage.stats.lookups += combinations.length;
    return new Map(combinations.map(([ , p, o ], i) => [ `${p} ${o}`, subjects[i] ]));
  }

  /**
   * The subjects of the triples of a predicate and object, read in one batch.
   */
  protected* collectSubjectsSteps(p: number, o: number, options: typeof UNBOUNDED): Steps<Set<number>> {
    const subjects = new Set<number>();
    for (const step of this.document.searcher.searchSteps(0, p, o, options)) {
      if (step instanceof Promise) {
        yield step;
        continue;
      }
      for (let i = 0; i < step.length; i++) {
        subjects.add(step.subjects[i]);
      }
    }
    return subjects;
  }

  /**
   * The distinct lookups of a batch of bindings, and the lookup of each binding and combination of constants,
   * or -1 if the binding can not match.
   */
  protected lookupKeys(stage: IStage, rows: IRows): { keys: number[][]; lookupOf: Int32Array } {
    const { inputs } = stage;
    const combinations = this.combinations(stage.pattern);
    const keys: number[][] = [];
    const lookupOf = new Int32Array(rows.length * combinations.length);
    const indexes = new Map<string | number, number>();
    const varying = inputs.filter(v => v >= 0).length;
    const width = this.width;
    for (let r = 0; r < rows.length; r++) {
      for (const [ c, combination ] of combinations.entries()) {
        const key = [ ...combination ];
        let valid = true;
        for (let position = 0; position < 3; position++) {
          const v = inputs[position];
          if (v >= 0) {
            const id = rows.ids[(r * width) + v];
            // Subject and object ids only match if they are shared
            if (position !== this.roles[v] && id > this.numShared) {
              valid = false;
            }
            key[position] = id;
          }
        }
        if (!valid) {
          lookupOf[(r * combinations.length) + c] = -1;
          continue;
        }
        const mapKey = varying === 1 && combinations.length === 1 ?
          key[inputs.findIndex(v => v >= 0)] :
          key.join(' ');
        let index = indexes.get(mapKey);
        if (index === undefined) {
          index = keys.length;
          indexes.set(mapKey, index);
          keys.push(key);
        }
        lookupOf[(r * combinations.length) + c] = index;
      }
    }
    return { keys, lookupOf };
  }

  /**
   * Look up the triples of known subjects and predicates together:
   * the Y lists of all subjects are loaded at once, and then only the Z lists that are needed.
   * @return Counts if counting, or otherwise the objects if the object is not known.
   */
  protected* subjectLookupsSteps(
    keys: number[][],
    stage: IStage,
    counting: boolean,
    pins: PinSet,
  ): Steps<(ILookup | number)[]> {
    const { triples } = this.document;
    const { bitmapY, bitmapZ, arrayY, arrayZ } = triples;
    const n = keys.length;
    const objectKnown = stage.pattern.vars[2] < 0 || stage.inputs[2] >= 0;
    // Subjects are constants or bound to subjects, so they are valid subject ids, which have triples
    const subjects = Float64Array.from(keys, key => key[0]);
    const loadingY = both(
      bitmapY.ensureSelects(subjects, 0, n, -1, pins),
      bitmapY.ensureSelects(subjects, 0, n, 0, pins),
    );
    if (loadingY) {
      yield loadingY;
    }
    const yRanges: number[] = [];
    for (const subject of subjects) {
      const yFrom = triples.yStart(subject);
      yRanges.push(yFrom, triples.yRangeEnd(subject, subject + 1, yFrom));
    }
    // Z values of small subjects are loaded along with their Y values if their range is known,
    // since they are usually in the same pages as the needed ones
    const wantsZ = !(counting && !objectKnown);
    const subjectZRanges: number[] = [];
    if (wantsZ && !triples.paged && this.subjectPrefetch > 0) {
      for (let i = 0; i < n; i++) {
        const zFrom = triples.zStart(yRanges[2 * i]);
        const zTo = triples.zStart(yRanges[(2 * i) + 1]);
        if (zTo - zFrom <= this.subjectPrefetch) {
          subjectZRanges.push(zFrom, zTo);
        }
      }
    }
    const loadingArrayY = all([
      arrayY.ensureRanges(yRanges, pins),
      subjectZRanges.length > 0 ? arrayZ.ensureRanges(subjectZRanges, pins) : undefined,
      triples.paged ? bitmapZ.ensureSelects(yRanges, 0, yRanges.length, 0, pins) : undefined,
    ]);
    if (loadingArrayY) {
      yield loadingArrayY;
    }
    // Y positions of the predicate, and their Z ranges
    const ys = new Float64Array(n).fill(-1);
    const found: number[] = [];
    for (let i = 0; i < n; i++) {
      ys[i] = findLoaded(arrayY, keys[i][1], yRanges[2 * i], yRanges[(2 * i) + 1]);
      if (ys[i] >= 0) {
        found.push(ys[i]);
      }
    }
    const loadingZ = both(
      bitmapZ.ensureSelects(found, 0, found.length, 0, pins),
      bitmapZ.ensureSelects(found, 0, found.length, 1, pins),
    );
    if (loadingZ) {
      yield loadingZ;
    }
    const zRanges: number[] = [];
    for (let i = 0; i < n; i++) {
      if (ys[i] >= 0) {
        const zFrom = triples.zStart(ys[i]);
        zRanges.push(zFrom, triples.zRangeEnd(ys[i], ys[i] + 1, zFrom));
      } else {
        zRanges.push(0, 0);
      }
    }
    if (counting && !objectKnown) {
      return keys.map((key, i) => zRanges[(2 * i) + 1] - zRanges[2 * i]);
    }
    const loadingArrayZ = arrayZ.ensureRanges(nonEmpty(zRanges), pins);
    if (loadingArrayZ) {
      yield loadingArrayZ;
    }
    return keys.map((key, i): ILookup | number => {
      const zFrom = zRanges[2 * i];
      const zTo = zRanges[(2 * i) + 1];
      // Patterns of which the object is known bind no variables, so they are counted
      if (objectKnown) {
        return zTo > zFrom && findLoaded(arrayZ, key[2], zFrom, zTo) >= 0 ? 1 : 0;
      }
      const objects = new Float64Array(zTo - zFrom);
      if (zTo > zFrom) {
        arrayZ.decode(zFrom, zTo, objects, 0);
      }
      return { length: zTo - zFrom, columns: [ EMPTY, EMPTY, objects ]};
    });
  }

  /**
   * Collect the ids of the new variables of the triples of a pattern of ids.
   */
  protected* collectSteps(s: number, p: number, o: number, stage: IStage): Steps<ILookup> {
    const wanted = stage.pattern.vars.map((v, position) => v >= 0 && stage.inputs[position] < 0);
    let columns = [ 0, 1, 2 ].map(position => new Float64Array(wanted[position] ? 16 : 0));
    let length = 0;
    for (const step of this.document.searcher.searchSteps(s, p, o, UNBOUNDED)) {
      if (step instanceof Promise) {
        yield step;
        continue;
      }
      if (length + step.length > columns[0].length) {
        const capacity = Math.max(length + step.length, length * 2, 16);
        columns = columns.map((column, position) => {
          if (!wanted[position]) {
            return column;
          }
          const grown = new Float64Array(capacity);
          grown.set(column.subarray(0, length));
          return grown;
        });
      }
      const sources = [ step.subjects, step.predicates, step.objects ];
      for (let position = 0; position < 3; position++) {
        if (wanted[position]) {
          columns[position].set(sources[position].subarray(0, step.length), length);
        }
      }
      length += step.length;
    }
    // Columns that are not wanted stay empty, so that the length is kept separately
    if (!wanted[0]) {
      columns[0] = new Float64Array(0);
    }
    return { length, columns };
  }

  protected emitCounted(
    rows: IRows,
    lookupOf: Int32Array,
    combinations: number,
    counts: number[],
    out: RowBuffer,
    cursor: { row: number; combination: number; offset: number },
  ): void {
    const width = this.width;
    for (; cursor.row < rows.length && out.length < this.batchSize; cursor.row++) {
      let weight = 0;
      for (let c = 0; c < combinations; c++) {
        const index = lookupOf[(cursor.row * combinations) + c];
        weight += index < 0 ? 0 : counts[index];
      }
      if (weight > 0) {
        out.ensure(out.length + 1);
        out.ids.set(rows.ids.subarray(cursor.row * width, (cursor.row + 1) * width), out.length * width);
        out.weights[out.length++] = rows.weights[cursor.row] * weight;
      }
    }
  }

  protected emitJoined(
    stage: IStage,
    rows: IRows,
    lookupOf: Int32Array,
    combinations: number,
    results: ILookup[],
    out: RowBuffer,
    cursor: { row: number; combination: number; offset: number },
  ): void {
    const { outputs, repeats } = stage;
    const width = this.width;
    while (cursor.row < rows.length && out.length < this.batchSize) {
      const index = lookupOf[(cursor.row * combinations) + cursor.combination];
      const result = index >= 0 ? results[index] : undefined;
      if (!result || cursor.offset >= result.length) {
        cursor.offset = 0;
        if (++cursor.combination >= combinations) {
          cursor.combination = 0;
          cursor.row++;
        }
        continue;
      }
      const base = cursor.row * width;
      const weight = rows.weights[cursor.row];
      const { columns } = result;
      const end = Math.min(result.length, cursor.offset + this.batchSize - out.length);
      out.ensure(out.length + end - cursor.offset);
      for (let j = cursor.offset; j < end; j++) {
        if (!this.repeatsMatch(repeats, columns, j)) {
          continue;
        }
        const row = out.length * width;
        out.ids.set(rows.ids.subarray(base, base + width), row);
        for (let position = 0; position < 3; position++) {
          if (outputs[position] >= 0) {
            out.ids[row + outputs[position]] = columns[position][j];
          }
        }
        out.weights[out.length++] = weight;
      }
      cursor.offset = end;
    }
  }

  /**
   * Convert the projected variables of bindings into terms.
   */
  protected* decodeSteps(input: RowSteps, projection: number[]): ItemSteps<(RDF.Term | undefined)[]> {
    const width = this.width;
    for (const item of input) {
      if (item instanceof Promise) {
        yield item;
        continue;
      }
      const pins = new PinSet();
      let columns: RDF.Term[][];
      try {
        columns = yield* allSteps(projection.map((v) => {
          if (v < 0) {
            return valueSteps<RDF.Term[]>([]);
          }
          const ids = new Float64Array(item.length);
          for (let r = 0; r < item.length; r++) {
            ids[r] = item.ids[(r * width) + v];
          }
          return this.document.resolveTerms(ids, item.length, this.roles[v], pins);
        }));
      } finally {
        pins.release();
      }
      yield toRows(columns, item, projection.length);
    }
  }
}

/**
 * A growing batch of bindings.
 */
class RowBuffer {
  public ids: Float64Array;
  public weights: Float64Array;
  public length = 0;
  private readonly width: number;

  public constructor(width: number, capacity: number) {
    this.width = width;
    this.ids = new Float64Array(Math.max(1, width) * capacity);
    this.weights = new Float64Array(capacity);
  }

  public ensure(capacity: number): void {
    if (capacity > this.weights.length) {
      const size = Math.max(capacity, this.weights.length * 2);
      const ids = new Float64Array(Math.max(1, this.width) * size);
      ids.set(this.ids);
      const weights = new Float64Array(size);
      weights.set(this.weights);
      this.ids = ids;
      this.weights = weights;
    }
  }

  public take(): IRows {
    const rows = { ids: this.ids, weights: this.weights, length: this.length };
    this.ids = new Float64Array(Math.max(1, this.width) * 16);
    this.weights = new Float64Array(16);
    this.length = 0;
    return rows;
  }
}

const EMPTY = new Float64Array(0);

function regionOf(bitmap: IBitmap): PagedRegion | undefined {
  return bitmap instanceof PagedBitmap ? bitmap.region : undefined;
}

/**
 * The expected number of bytes to load for the given number of random positions in a region.
 */
function spreadBytes(region: PagedRegion | undefined, positions: number): number {
  if (!region) {
    return 0;
  }
  const pages = Math.max(1, region.pages.length);
  return pages * (1 - Math.exp(-positions / pages)) * (region.missing / pages) * region.pageSize;
}

/**
 * The index of a value in a sorted, loaded range of an array, or -1.
 */
function findLoaded(array: LogArray, value: number, from: number, to: number): number {
  let low = from;
  let high = to - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const current = array.get(mid);
    if (current < value) {
      low = mid + 1;
    } else if (current > value) {
      high = mid - 1;
    } else {
      return mid;
    }
  }
  return -1;
}

/**
 * The ranges, as consecutive start and end pairs, that are not empty.
 */
function nonEmpty(ranges: number[]): number[] {
  const result: number[] = [];
  for (let r = 0; r < ranges.length; r += 2) {
    if (ranges[r] < ranges[r + 1]) {
      result.push(ranges[r], ranges[r + 1]);
    }
  }
  return result;
}

/**
 * A promise of all given loads, if any.
 */
function all(loads: (Promise<void> | undefined)[]): Promise<void> | undefined {
  const pending = loads.filter(Boolean);
  return pending.length > 0 ? Promise.all(pending).then(() => {}) : undefined;
}

/**
 * A promise of two loads, if any.
 */
function both(first: Promise<void> | undefined, second: Promise<void> | undefined): Promise<void> | undefined {
  return first ?? second ? Promise.all([ first, second ]).then(() => {}) : undefined;
}

function sameRow(ids: Float64Array, a: number, b: number, width: number): boolean {
  for (let k = 0; k < width; k++) {
    if (ids[a + k] !== ids[b + k]) {
      return false;
    }
  }
  return true;
}

function toRows(columns: RDF.Term[][], rows: IRows, width: number): (RDF.Term | undefined)[][] {
  const result: (RDF.Term | undefined)[][] = [];
  for (let r = 0; r < rows.length; r++) {
    const row: (RDF.Term | undefined)[] = [];
    for (let k = 0; k < width; k++) {
      row.push(columns[k][r]);
    }
    for (let w = 0; w < rows.weights[r]; w++) {
      result.push(row);
    }
  }
  return result;
}

function sum(values: number[]): number {
  let total = 0;
  for (const value of values) {
    total += value;
  }
  return total;
}
