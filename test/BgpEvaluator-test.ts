import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import type { BgpPattern, IBgpOptions, IBgpStageStats } from '../lib/BgpEvaluator';
import { BgpEvaluator } from '../lib/BgpEvaluator';
import { TripleComponentRole } from '../lib/dictionary/FourSectionDictionary';
import { TermConverter } from '../lib/dictionary/TermConverter';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBlob } from '../lib/io/ByteSourceBlob';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { PinSet } from '../lib/io/PageCache';
import { StepsIterator } from '../lib/StepsIterator';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import type { Steps } from '../lib/util/Steps';
import { runSteps } from '../lib/util/Steps';
import { serializeHdt } from '../lib/write/serializeHdt';
import { createFetch, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const issued = new Date('2026-01-01T00:00:00Z');

let seed = 7;
function random(): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed / 2_147_483_648;
}
function pick<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)];
}

const nodes = Array.from({ length: 12 }, (value, i) => DF.namedNode(`${EX}n${i}`));
const blanks = [ DF.blankNode('b0'), DF.blankNode('b1') ];
const literals = [
  DF.literal('x'),
  DF.literal('y'),
  DF.literal('1', DF.namedNode('http://www.w3.org/2001/XMLSchema#integer')),
  DF.literal('hi', 'en'),
];
const predicates = Array.from({ length: 4 }, (value, i) => DF.namedNode(`${EX}p${i}`));
const variables = [ 'a', 'b', 'c', 'd' ].map(name => DF.variable(name));
const predicateVariable = DF.variable('p');

/**
 * Random triples over few terms, so that patterns join, and of which nodes are both subjects and objects.
 */
function createQuads(): RDF.Quad[] {
  const quads = new Map<string, RDF.Quad>();
  for (let i = 0; i < 80; i++) {
    const quad = DF.quad(
      pick([ ...nodes, ...blanks ]),
      pick(predicates),
      random() < 0.3 ? pick(literals) : pick([ ...nodes, ...blanks ]),
    );
    quads.set(key([ quad.subject, quad.predicate, quad.object ]), quad);
  }
  return [ ...quads.values() ];
}

/**
 * Random patterns with repeated variables, variable predicates, constants and cross products.
 * Variables of predicates occur in no other position.
 */
function createPatterns(): BgpPattern[] {
  const term = (position: number): RDF.Term => {
    if (position === 1) {
      return random() < 0.25 ? predicateVariable : pick(predicates);
    }
    if (random() < 0.65) {
      return pick(variables);
    }
    return position === 2 && random() < 0.5 ? pick(literals) : pick([ ...nodes, ...blanks ]);
  };
  return Array.from({ length: 1 + Math.floor(random() * 3) }, (): BgpPattern => [ term(0), term(1), term(2) ]);
}

/**
 * Random triples over more terms, of which some predicates have more triples than are sampled when planning,
 * one with distinct objects and others with repeated objects.
 */
function createLargeQuads(): RDF.Quad[] {
  const node = (i: number): RDF.NamedNode => DF.namedNode(`${EX}n${i}`);
  const quads = new Map<string, RDF.Quad>();
  const add = (quad: RDF.Quad): void => {
    quads.set(key([ quad.subject, quad.predicate, quad.object ]), quad);
  };
  for (let i = 0; i < 3_000; i++) {
    add(DF.quad(
      node(Math.floor(random() * 400)),
      pick(predicates),
      random() < 0.2 ? DF.literal(`v${Math.floor(random() * 50)}`) : node(Math.floor(random() * 400)),
    ));
  }
  for (let i = 0; i < 300; i++) {
    add(DF.quad(node(i), DF.namedNode(`${EX}unique`), DF.namedNode(`${EX}m${i}`)));
  }
  return [ ...quads.values() ];
}

function variablesOf(patterns: BgpPattern[]): RDF.Variable[] {
  const variables = patterns.flat().filter((term): term is RDF.Variable => term.termType === 'Variable');
  return [ ...new Map(variables.map(variable => [ variable.value, variable ])).values() ];
}

function key(terms: (RDF.Term | undefined)[]): string {
  return terms.map(term => term ? TermConverter.termToString(term) : '-').join(' ');
}

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

/**
 * The solutions of nested loops over all quads, projected.
 */
function naive(quads: RDF.Quad[], patterns: BgpPattern[], projection: RDF.Variable[]): string[] {
  let solutions = [ new Map<string, RDF.Term>() ];
  for (const pattern of patterns) {
    solutions = solutions.flatMap(solution => quads.flatMap((quad) => {
      const extended = new Map(solution);
      const matches = [ quad.subject, quad.predicate, quad.object ].every((value, i) => {
        const term = pattern[i];
        if (term.termType !== 'Variable') {
          return term.equals(value);
        }
        const bound = extended.get(term.value);
        extended.set(term.value, value);
        return !bound || bound.equals(value);
      });
      return matches ? [ extended ] : [];
    }));
  }
  return solutions.map(solution => key(projection.map(variable => solution.get(variable.value)))).sort();
}

/**
 * The solutions of nested loops of matches of the patterns with the terms bound so far, projected.
 */
async function naiveMatch(
  document: HdtDocument,
  patterns: BgpPattern[],
  projection: RDF.Variable[],
): Promise<string[]> {
  let solutions = [ new Map<string, RDF.Term>() ];
  for (const pattern of patterns) {
    const next: Map<string, RDF.Term>[] = [];
    for (const solution of solutions) {
      const [ subject, predicate, object ] = pattern
        .map(term => term.termType === 'Variable' ? solution.get(term.value) ?? term : term);
      for (const quad of await document.match(subject, predicate, object).toArray()) {
        const extended = new Map(solution);
        const values = [ quad.subject, quad.predicate, quad.object ];
        // Repeated variables of a pattern match the same terms
        const matches = pattern.every((term, i) => {
          if (term.termType !== 'Variable') {
            return true;
          }
          const bound = extended.get(term.value);
          extended.set(term.value, values[i]);
          return !bound || bound.equals(values[i]);
        });
        if (matches) {
          next.push(extended);
        }
      }
    }
    solutions = next;
  }
  return solutions.map(solution => key(projection.map(variable => solution.get(variable.value)))).sort();
}

// Data is loaded in pages that do not fit in the cache, so that evaluation waits for data
async function pagedBlob(bytes: Uint8Array<ArrayBuffer>, cacheSize: number): Promise<HdtDocument> {
  const index = await collect((await HdtDocument.fromBuffer(bytes)).serializeIndex());
  return HdtDocument.fromBlob(new Blob([ bytes ]), {
    pageSize: 64,
    dictionaryPageSize: 64,
    cacheSize,
    residentSize: 0,
    index: new ByteSourceBlob(new Blob([ index ])),
  });
}

/**
 * Open a document over HTTP with rank directories, so that bitmaps are not read when opening and stay paged,
 * and with a cache that evicts pages as soon as they are released.
 * Without ranks files, bitmaps up to the resident size are read when opening.
 */
async function httpDocument(
  bytes: Uint8Array<ArrayBuffer>,
  readCost?: number,
  { ranks = true, residentSize = 0 } = {},
): Promise<HdtDocument> {
  const index = await collect((await HdtDocument.fromBuffer(bytes)).serializeIndex());
  const resident = await HdtDocument.fromBuffer(bytes, { index: new ByteSourceBuffer(index) });
  const url = 'http://example.org/data.hdt';
  return HdtDocument.fromUrl(url, {
    pageSize: 64,
    cacheSize: 0,
    residentSize,
    readCost,
    fetch: createFetch({
      [url]: bytes,
      [`${url}.index.v1-1`]: index,
      ...ranks ?
          {
            [`${url}.ranks`]: await resident.serializeRanks({ sampleSpan: 64 }),
            [`${url}.index.v1-1.ranks`]: await resident.serializeIndexRanks(),
          } :
          {},
    }),
  });
}

async function evaluate(
  document: HdtDocument,
  patterns: BgpPattern[],
  projection: RDF.Variable[],
  options?: IBgpOptions,
): Promise<string[]> {
  return (await document.queryBgp(patterns, projection, options).toArray()).map(key).sort();
}

describe('BgpEvaluator', () => {
  const modes: Record<string, (bytes: Uint8Array<ArrayBuffer>) => Promise<HdtDocument>> = {
    memory: bytes => HdtDocument.fromBuffer(bytes),
    'memory without index': bytes => HdtDocument.fromBuffer(bytes, { generateIndex: false }),
    'paged blob': bytes => pagedBlob(bytes, 1_024),
    // Pages are evicted as soon as they are released
    'paged blob with a tiny cache': bytes => pagedBlob(bytes, 0),
    'http with rank directories and a tiny cache': bytes => httpDocument(bytes),
  };

  const optionSets: IBgpOptions[] = [
    {},
    { batchSize: 1 },
    { batchSize: 3, countDangling: false },
    { exactObjectCounts: false },
    { subjectPrefetch: 2 },
    { subjectPrefetch: 1_000 },
    { semiJoins: true },
    { semiJoins: true, batchSize: 2 },
    { semiJoins: false },
  ];

  it.each(Object.keys(modes))('produces the solutions of nested loops for random patterns, from %s', async(mode) => {
    // Pairs of estimates and solutions of single patterns without repeated variables, which are estimated exactly
    const estimates: [number, number][] = [];
    for (let iteration = 0; iteration < 40; iteration++) {
      const quads = createQuads();
      const document = await modes[mode](await collect(serializeHdt(quads, { issued })));
      const patterns = createPatterns();
      const used = variablesOf(patterns);
      const projection = used.filter(() => random() < 0.6);
      const expected = naive(quads, patterns, projection);
      for (const options of optionSets) {
        await expect(evaluate(document, patterns, projection, options)).resolves.toEqual(expected);
      }
      if (patterns.length === 1 && used.length === patterns[0].filter(term => term.termType === 'Variable').length) {
        estimates.push([ await runEstimate(document, patterns, projection), expected.length ]);
      }
    }
    expect(estimates.length).toBeGreaterThan(0);
    expect(estimates.map(([ estimate ]) => estimate)).toEqual(estimates.map(([ , count ]) => count));
  }, 60_000);

  it.each(Object.keys(modes))('produces the solutions of nested loops over more data, from %s', async(mode) => {
    const bytes = await collect(serializeHdt(createLargeQuads(), { issued }));
    const document = await modes[mode](bytes);
    const reference = await HdtDocument.fromBuffer(bytes);
    const [ a, b, c, d ] = variables;
    const [ p0, p1, p2, p3 ] = predicates;
    const unique = DF.namedNode(`${EX}unique`);
    const queries: [BgpPattern[], RDF.Variable[]][] = [
      [[[ a, p0, b ], [ b, p1, c ]], [ a, b, c ]],
      [[[ a, p0, b ], [ b, p1, c ]], [ a ]],
      [[[ a, unique, b ], [ c, p0, b ]], [ a, c ]],
      [[[ a, unique, b ], [ a, p0, c ]], [ b ]],
      [[[ a, p0, b ], [ a, p1, c ], [ a, p2, d ]], [ a, d ]],
      [[[ a, p0, b ], [ b, p3, DF.literal('v1') ]], [ a ]],
      [[[ a, p0, b ], [ b, p0, c ], [ c, p1, d ]], [ a, d ]],
    ];
    for (const [ patterns, projection ] of queries) {
      const expected = await naiveMatch(reference, patterns, projection);
      for (const options of optionSets) {
        await expect(evaluate(document, patterns, projection, options)).resolves.toEqual(expected);
      }
    }
  }, 60_000);

  it('produces the solutions of nested loops of matches for constants with several ids', async() => {
    // A string literal is stored both with and without its datatype
    const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    const [ s, p, o, b ] = [ 's', 'p', 'o', 'b' ].map(name => DF.variable(name));
    const [ p2, p3 ] = [ 'p2', 'p3' ].map(name => DF.namedNode(`${EX}${name}`));
    const x = DF.literal('x');
    const queries: [BgpPattern[], RDF.Variable[]][] = [
      [[[ s, p3, b ], [ s, p, x ]], [ s, p ]],
      [[[ s, p3, b ], [ s, p3, x ]], [ b ]],
      [[[ s, p2, x ], [ s, p2, o ]], [ s, o ]],
    ];
    for (const [ patterns, projection ] of queries) {
      const expected = await naiveMatch(document, patterns, projection);
      expect(expected.length).toBeGreaterThan(0);
      for (const options of optionSets) {
        await expect(evaluate(document, patterns, projection, options)).resolves.toEqual(expected);
      }
    }
  });

  it('finds no triples of predicates beyond those of the predicate index', async() => {
    const document = await HdtDocument.fromBuffer(await collect(serializeHdt(createQuads(), { issued })));
    const index = (await runSteps(document.indexSteps()))!;
    const evaluator = <any> new BgpEvaluator(document);
    await expect(runSteps(evaluator.predicateRangeSteps(index, index.predicateBitmap.ones + 1, new PinSet())))
      .resolves.toEqual([ 0, 0 ]);
  });

  it('loads the pages of bitmaps that subject lookups need over HTTP', async() => {
    // Bitmaps have pages of 65,536 bits. The scanned subject comes last and the looked up one first,
    // and the objects of the looked up subject span three pages, so lookups need pages that the scan did not load
    const quads = [ DF.quad(DF.namedNode(`${EX}zz`), DF.namedNode(`${EX}r`), DF.namedNode(`${EX}z`)) ];
    for (let i = 0; i < 65_535; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}m${String(i).padStart(5, '0')}`), DF.namedNode(`${EX}q`), DF.literal(`${i}`)));
    }
    for (let i = 0; i < 65_538; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}z`), DF.namedNode(`${EX}p${i < 2 ? 1 : 2}`), DF.literal(`${i}`)));
    }
    // Requests that cost little keep small bitmaps from being read completely
    const document = await httpDocument(await collect(serializeHdt(quads, { issued })), 1);
    const [ x, o ] = [ DF.variable('x'), DF.variable('o') ];
    const stats: IBgpStageStats[][] = [];
    await expect(evaluate(document, [
      [ DF.namedNode(`${EX}zz`), DF.namedNode(`${EX}r`), x ],
      [ x, DF.namedNode(`${EX}p1`), o ],
    ], [ o ], { onStats: stages => stats.push(stages) })).resolves.toEqual([ '"0"', '"1"' ]);
    expect(stats[0].map(stage => stage.kind)).toEqual([ 'scan', 'join' ]);
  });

  describe('with patterns of a constant object of which the subjects are bound', () => {
    const [ type, link, T ] = [ DF.namedNode(`${EX}type`), DF.namedNode(`${EX}link`), DF.namedNode(`${EX}T`) ];
    const x = DF.variable('x');

    // Subjects of which every fourth has type T, and two subjects that link to many or few of them
    async function createDocument(subjects: number, open: (bytes: Uint8Array<ArrayBuffer>) => Promise<HdtDocument>):
    Promise<HdtDocument> {
      const quads: RDF.Quad[] = [];
      for (let i = 0; i < subjects; i++) {
        quads.push(DF.quad(DF.namedNode(`${EX}s${i}`), type, DF.namedNode(`${EX}${i % 4 === 0 ? 'T' : 'U'}`)));
      }
      for (let i = 0; i < 200; i++) {
        quads.push(DF.quad(DF.namedNode(`${EX}many`), link, DF.namedNode(`${EX}s${i * 10}`)));
      }
      for (let i = 0; i < 3; i++) {
        quads.push(DF.quad(DF.namedNode(`${EX}few`), link, DF.namedNode(`${EX}s${i * 4}`)));
      }
      return open(await collect(serializeHdt(quads, { issued })));
    }

    // A semi-join looks up the pattern once
    async function lookups(document: HdtDocument, linking: string, expected: number): Promise<number> {
      const stats: IBgpStageStats[][] = [];
      await expect(evaluate(document, [[ DF.namedNode(`${EX}${linking}`), link, x ], [ x, type, T ]], [ x ], {
        onStats: stages => stats.push(stages),
      })).resolves.toHaveLength(expected);
      return stats[0][1].lookups;
    }

    it('semi-joins them over HTTP if that reads fewer bytes, counting saved round trips as reads', async() => {
      const cheap = await createDocument(2_000, bytes => httpDocument(bytes, 1));
      await expect(lookups(cheap, 'many', 100)).resolves.toBe(1);
      await expect(lookups(cheap, 'few', 3)).resolves.toBe(3);
      const costly = await createDocument(2_000, bytes => httpDocument(bytes, 1_000_000));
      await expect(lookups(costly, 'few', 3)).resolves.toBe(1);
    });

    it('counts the bytes of paged bitmaps that are not loaded when deciding to semi-join over HTTP', async() => {
      // Before evaluation, the bitmaps of a document with rank directories are paged and not loaded
      const document = await createDocument(20_000, bytes => httpDocument(bytes, 1));
      const evaluator = <any> new BgpEvaluator(document);
      const stage = { kind: 'count', inputs: [ 0, -1, -1 ], pattern: { vars: [ 0, -1, -1 ], count: 5_000 }};
      await expect(runSteps(evaluator.semiJoinsSteps(stage, 200))).resolves.toBe(true);
      await expect(runSteps(evaluator.semiJoinsSteps(stage, 3))).resolves.toBe(false);
      // Bitmaps that are read when opening cost nothing
      const resident = await createDocument(20_000, bytes =>
        httpDocument(bytes, 1, { ranks: false, residentSize: 1_000_000 }));
      await expect(runSteps((<any> new BgpEvaluator(resident)).semiJoinsSteps(stage, 3))).resolves.toBe(false);
    });

    it('semi-joins them without a read cost if they have few triples per lookup', async() => {
      const document = await createDocument(2_000, bytes => HdtDocument.fromBuffer(bytes));
      await expect(lookups(document, 'many', 100)).resolves.toBe(1);
      await expect(lookups(document, 'few', 3)).resolves.toBe(3);
    });
  });

  describe('with an object of many triples of several predicates', () => {
    const [ a, b, c, link, type, O, T ] = [ 'a', 'b', 'c', 'link', 'type', 'O', 'T' ]
      .map(local => DF.namedNode(`${EX}${local}`));
    const [ x, y ] = [ DF.variable('x'), DF.variable('y') ];
    const source = DF.namedNode(`${EX}source`);

    // Subjects of which the first, second and third thousand link to O with a, b and c, all of type T,
    // and a subject that links to every tenth of them
    async function createDocument(open: (bytes: Uint8Array<ArrayBuffer>) => Promise<HdtDocument>):
    Promise<HdtDocument> {
      const quads: RDF.Quad[] = [];
      for (let i = 0; i < 3_000; i++) {
        const subject = DF.namedNode(`${EX}s${String(i).padStart(4, '0')}`);
        quads.push(DF.quad(subject, [ a, b, c ][Math.floor(i / 1_000)], O), DF.quad(subject, type, T));
        if (i % 10 === 0) {
          quads.push(DF.quad(source, link, subject));
        }
      }
      return open(await collect(serializeHdt(quads, { issued })));
    }

    it('counts the triples of a predicate and the object within a tolerance over HTTP', async() => {
      // Requests that cost little keep the predicates of all triples of the object from being read at once
      const document = await createDocument(bytes => httpDocument(bytes, 1));
      const [ p ] = (await document.termToIds(b, TripleComponentRole.predicate))!;
      const [ o ] = (await document.termToIds(O, TripleComponentRole.object))!;
      const pins = new PinSet();
      const estimated = await runSteps(document.searcher.countSteps(0, p, o, pins, 0.25));
      expect(estimated.exact).toBe(false);
      expect(estimated.count).toBeGreaterThan(800);
      expect(estimated.count).toBeLessThan(1_250);
      await expect(runSteps(document.searcher.countSteps(0, p, o, pins)))
        .resolves.toEqual({ count: 1_000, exact: true });
      pins.release();
      const stats: IBgpStageStats[][] = [];
      const remote = await createDocument(bytes => httpDocument(bytes, 1));
      await expect(evaluate(remote, [[ x, b, O ], [ x, type, T ]], [ x ], { onStats: stages => stats.push(stages) }))
        .resolves.toHaveLength(1_000);
      expect(stats[0][0].pattern).toBe(`?x <${EX}b> <${EX}O>`);
      expect(stats[0][0].estimate).not.toBe(1_000);
    });

    it('semi-joins patterns of inexact counts in the background over HTTP', async() => {
      for (const options of [{ semiJoins: true }, {}]) {
        const document = await createDocument(bytes => httpDocument(bytes, 1));
        const stats: IBgpStageStats[][] = [];
        await expect(evaluate(document, [[ source, link, x ], [ x, b, O ], [ x, type, T ], [ x, link, y ]], [ x ], {
          ...options,
          onStats: stages => stats.push(stages),
        })).resolves.toEqual([]);
        await expect(evaluate(document, [[ source, link, x ], [ x, b, O ]], [ x ], options)).resolves.toHaveLength(100);
      }
    });

    it('emits errors of semi-joins in the background once they are needed', async() => {
      const document = await createDocument(bytes => httpDocument(bytes, 1));
      const evaluator = <any> new BgpEvaluator(document, { semiJoins: true });
      // eslint-disable-next-line require-yield
      evaluator.subjectsOfSteps = function* (): Steps<never> {
        throw new Error('fail');
      };
      await expect(new StepsIterator(evaluator.evaluateSteps([[ source, link, x ], [ x, b, O ]], [ x ])).toArray())
        .rejects.toThrow('fail');
    });

    it('emits errors of counting without statistics of stages', async() => {
      const onStats = jest.fn();
      const evaluator = <any> new BgpEvaluator(await createDocument(bytes => httpDocument(bytes, 1)), { onStats });
      // eslint-disable-next-line require-yield
      evaluator.countsSteps = function* (): Steps<never> {
        throw new Error('fail');
      };
      await expect(new StepsIterator(evaluator.evaluateSteps([[ source, link, x ], [ x, b, O ]], [ x ])).toArray())
        .rejects.toThrow('fail');
      expect(onStats).not.toHaveBeenCalled();
    });
  });

  it('estimates joins of patterns that match as at least one solution', async() => {
    // A subject of a rare type and a rare feature, among many subjects of other types and features
    const [ type, feature ] = [ DF.namedNode(`${EX}type`), DF.namedNode(`${EX}feature`) ];
    const quads = [
      DF.quad(DF.namedNode(`${EX}a`), type, DF.namedNode(`${EX}T`)),
      DF.quad(DF.namedNode(`${EX}a`), feature, DF.namedNode(`${EX}F`)),
    ];
    for (let i = 0; i < 1_000; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}b${i}`), type, DF.namedNode(`${EX}U`)));
      quads.push(DF.quad(DF.namedNode(`${EX}c${i}`), feature, DF.namedNode(`${EX}G`)));
    }
    const document = await HdtDocument.fromBuffer(await collect(serializeHdt(quads, { issued })));
    const x = DF.variable('x');
    const correlated: BgpPattern[] = [[ x, feature, DF.namedNode(`${EX}F`) ], [ x, type, DF.namedNode(`${EX}T`) ]];
    const stats: IBgpStageStats[][] = [];
    await expect(evaluate(document, correlated, [ x ], { onStats: stages => stats.push(stages) })).resolves
      .toEqual([ `${EX}a` ]);
    expect(stats[0].at(-1)!.estimate).toBe(0);
    await expect(runEstimate(document, correlated, [ x ])).resolves.toBe(1);
    await expect(runEstimate(document, [ ...correlated, [ x, type, DF.namedNode(`${EX}F`) ]], [ x ])).resolves.toBe(0);
  });

  it('produces the solutions of nested loops over views with deletions', async() => {
    for (let iteration = 0; iteration < 30; iteration++) {
      const document = await HdtDocument.fromBuffer(await collect(serializeHdt(createQuads(), { issued })));
      // The quads of a document are produced in the order of their positions
      const quads = await document.match().toArray();
      const positions = quads.map((quad, i) => i).filter(() => random() < 0.3);
      const deleted = new Set(positions);
      const view = document.withDeletions(await TripleDeletions.create(document.triples, positions));
      const remaining = quads.filter((quad, i) => !deleted.has(i));
      const patterns = createPatterns();
      const used = variablesOf(patterns);
      for (const projection of [ used, used.slice(0, 1) ]) {
        await expect(evaluate(view, patterns, projection, { batchSize: 3 })).resolves
          .toEqual(naive(remaining, patterns, projection));
      }
    }
  }, 60_000);

  describe('on a fixed document', () => {
    const [ s1, s2, s3 ] = [ 1, 2, 3 ].map(i => DF.namedNode(`${EX}s${i}`));
    const [ knows, name ] = [ 'knows', 'name' ].map(local => DF.namedNode(`${EX}${local}`));
    const [ x, y, n, p ] = [ 'x', 'y', 'n', 'p' ].map(variable => DF.variable(variable));
    let bytes: Uint8Array<ArrayBuffer>;
    let document: HdtDocument;

    beforeAll(async() => {
      bytes = await collect(serializeHdt([
        DF.quad(s1, knows, s2),
        DF.quad(s1, knows, s3),
        DF.quad(s2, knows, s3),
        DF.quad(s1, name, DF.literal('one')),
        DF.quad(s2, name, DF.literal('two')),
      ], { issued }));
      document = await HdtDocument.fromBuffer(bytes);
    });

    it('produces one empty solution for no patterns', async() => {
      await expect(document.queryBgp([], [ x ]).toArray()).resolves.toEqual([[ undefined ]]);
      await expect(runEstimate(document, [], [])).resolves.toBe(1);
    });

    it('produces undefined for projected variables that are not in the patterns', async() => {
      await expect(evaluate(document, [[ x, name, n ]], [ n, y ])).resolves.toEqual([ '"one" -', '"two" -' ]);
    });

    it('produces nothing for unknown constants', async() => {
      await expect(evaluate(document, [[ x, DF.namedNode(`${EX}unknown`), y ]], [ x ])).resolves.toEqual([]);
      await expect(evaluate(document, [[ x, knows, y ], [ y, name, DF.literal('three') ]], [ x ])).resolves
        .toEqual([]);
      await expect(runEstimate(document, [[ x, DF.namedNode(`${EX}unknown`), y ]], [ x ])).resolves.toBe(0);
      // Terms that can not be in triples
      await expect(evaluate(document, [[ x, knows, DF.defaultGraph() ]], [ x ])).resolves.toEqual([]);
    });

    it('counts the solutions of dangling variables without producing their terms', async() => {
      const stages: IBgpStageStats[][] = [];
      const rows = await evaluate(document, [[ x, name, n ], [ x, knows, y ]], [ n ], {
        onStats: stats => stages.push(stats),
      });
      expect(rows).toEqual([ '"one"', '"one"', '"two"' ]);
      expect(stages).toHaveLength(1);
      expect(stages[0].map(stage => stage.kind)).toContain('count');
    });

    it('estimates single patterns exactly', async() => {
      await expect(runEstimate(document, [[ x, knows, y ]], [ x, y ])).resolves.toBe(3);
      await expect(runEstimate(document, [[ s1, p, y ]], [ p, y ])).resolves.toBe(3);
    });

    it('estimates single patterns exactly without an index, by searching them while their data is loaded', async() => {
      const paged = await HdtDocument.fromBlob(new Blob([ bytes ]), {
        pageSize: 64,
        residentSize: 0,
        index: false,
        generateIndex: false,
      });
      await expect(runEstimate(paged, [[ x, knows, y ]], [ x, y ])).resolves.toBe(3);
      await expect(runEstimate(paged, [[ x, name, DF.literal('two') ]], [ x ])).resolves.toBe(1);
      await paged.close();
    });

    it('rejects variables that are both predicates and subjects or objects', async() => {
      expect(BgpEvaluator.supports([[ x, p, y ], [ p, name, n ]])).toBe(false);
      expect(BgpEvaluator.supports([[ x, p, y ], [ x, p, n ]])).toBe(true);
      await expect(document.queryBgp([[ x, p, y ], [ y, name, p ]], [ x ]).toArray()).rejects
        .toThrow('Variable ?p in predicate and subject or object positions is not supported');
    });

    it('matches quad patterns of the default graph', async() => {
      const rows = await document.matchBgp([ DF.quad(x, knows, y), DF.quad(y, name, n) ], [ x, n ])!.toArray();
      expect(rows.map(key)).toEqual([ `${EX}s1 "two"` ]);
      await expect(document.countBgp([ DF.quad(x, knows, y) ], [ x, y ])).resolves.toBe(3);
    });

    it('does not match unsupported quad patterns', async() => {
      const graph = DF.namedNode(`${EX}g`);
      expect(document.matchBgp([ DF.quad(x, knows, y, graph) ], [ x ])).toBeUndefined();
      expect(document.matchBgp([ DF.quad(x, p, y), DF.quad(p, name, n) ], [ x ])).toBeUndefined();
      await expect(document.countBgp([ DF.quad(x, knows, y, graph) ], [ x ])).rejects
        .toThrow('Unsupported basic graph pattern');
    });
  });
});

async function runEstimate(document: HdtDocument, patterns: BgpPattern[], projection: RDF.Variable[]): Promise<number> {
  return document.countBgp(patterns.map(([ subject, predicate, object ]) =>
    DF.quad(<RDF.Quad_Subject> subject, <RDF.Quad_Predicate> predicate, <RDF.Quad_Object> object)), projection);
}
