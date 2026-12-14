import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../lib/HdtDocument';
import { HdtUnion } from '../lib/HdtUnion';
import type { ISubjectGroup, ISubjectRun, KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { SubjectOrderedSearch } from '../lib/SubjectOrderedSearch';
import { compareTerms } from '../lib/util/compareTerms';
import { serializeHdt } from '../lib/write/serializeHdt';
import { ASSETS, BF } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');
const G = DF.defaultGraph();

let seed = 7;
function random(n: number): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed % n;
}

/**
 * Subjects of all groups: IRIs that are also objects or not, on both sides of the blank nodes,
 * blank nodes that are also objects or not, and literals, whose strings do not sort as their terms.
 */
// Characters of which UTF-8 bytes sort differently from UTF-16 code units
const high = [ '\uE000', '\uFF21', '\uFFFD', '\u{1F600}', '\u{20000}' ];

const shared = [
  ...Array.from({ length: 30 }, (_, i) => DF.namedNode(`${EX}a/${i}`)),
  ...high.map(character => DF.namedNode(`${EX}x/${character}`)),
  ...high.map(character => DF.blankNode(`x${character}`)),
  ...Array.from({ length: 5 }, (_, i) => DF.namedNode(`Z:shared/${i}`)),
  DF.blankNode('shared1'),
  DF.blankNode('shared2'),
  DF.literal('lit shared'),
];
const subjectsOnly = [
  ...Array.from({ length: 30 }, (_, i) => DF.namedNode(`${EX}b/${i}`)),
  ...Array.from({ length: 5 }, (_, i) => DF.namedNode(`A:upper/${i}`)),
  DF.namedNode(`${EX}é`),
  DF.namedNode(`${EX}中`),
  DF.namedNode(`${EX}\u{1F600}`),
  ...high.flatMap(character => [ DF.namedNode(`${EX}x/${character}a`), DF.namedNode(`${EX}x/${character}${character}`) ]),
  DF.namedNode(`${EX}x/a`),
  DF.namedNode(`${EX}x/\uD7FF`),
  ...high.map(character => DF.blankNode(`y${character}`)),
  DF.blankNode('b1'),
  DF.blankNode('b2'),
  DF.literal('a'),
  DF.literal('a b'),
  DF.literal('a', 'en'),
  DF.literal('a', DF.namedNode(`${EX}dt`)),
];
const predicates = [ 1, 2, 3, 4 ].map(i => DF.namedNode(`${EX}p${i}`));
const highPredicates = high.map(character => DF.namedNode(`${EX}p${character}`));
const objects = [ ...shared, DF.literal('x'), DF.literal('y', 'en'), DF.blankNode('o1'), DF.namedNode(`${EX}obj`) ];

function createQuads(): RDF.Quad[] {
  const quads: RDF.Quad[] = [];
  for (const subject of [ ...shared, ...subjectsOnly ]) {
    for (let i = 0; i < 1 + random(6); i++) {
      quads.push(DF.quad(<RDF.Quad_Subject> subject, predicates[random(4)], objects[random(objects.length)]));
    }
  }
  // Shared terms must also be objects
  for (const object of shared) {
    quads.push(DF.quad(DF.namedNode(`${EX}a/0`), predicates[0], object));
  }
  // An object of many subjects
  for (const subject of [ ...shared, ...subjectsOnly ]) {
    quads.push(DF.quad(<RDF.Quad_Subject> subject, predicates[3], DF.namedNode(`${EX}popular`)));
  }
  for (const predicate of highPredicates) {
    quads.push(DF.quad(DF.namedNode(`${EX}a/0`), predicate, DF.literal('x')));
    quads.push(DF.quad(DF.namedNode(`${EX}a/1`), predicate, DF.literal('x')));
  }
  return quads;
}

async function createHdt(quads = createQuads()): Promise<Uint8Array<ArrayBuffer>> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of serializeHdt(quads)) {
    chunks.push(chunk);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

/**
 * Disjoint parts of the quads, as separate files.
 */
async function createParts(quads: RDF.Quad[]): Promise<Uint8Array<ArrayBuffer>[]> {
  // A union requires parts that do not contain the same triples
  const unique = [ ...new Map(quads.map(quad => [ JSON.stringify(quad), quad ])).values() ];
  return Promise.all([ 0, 1, 2 ].map(part => createHdt(unique.filter((quad, i) => i % 3 === part))));
}

function bindingsString(bindings: RDF.Bindings): string {
  return JSON.stringify(Object.entries(<Record<string, RDF.Term>> <unknown> bindings)
    .map(([ key, term ]) => [
      key,
      term.termType,
      term.value,
      (<RDF.Literal> term).language ?? '',
      (<RDF.Literal> term).datatype?.value ?? '',
    ]));
}

function sorted(bindings: RDF.Bindings[]): string[] {
  return bindings.map(bindingsString).sort();
}

function term(bindings: RDF.Bindings, variable: RDF.Variable): RDF.Term {
  return (<Record<string, RDF.Term>> <unknown> bindings)[variable.value];
}

function expectOrdered(bindings: RDF.Bindings[], variable: RDF.Variable): void {
  for (let i = 1; i < bindings.length; i++) {
    expect(compareTerms(term(bindings[i - 1], variable), term(bindings[i], variable))).toBeLessThanOrEqual(0);
  }
}

/**
 * Read up to the given number of bindings.
 */
async function read(iterator: AsyncIterator<RDF.Bindings>, count: number): Promise<RDF.Bindings[]> {
  const bindings: RDF.Bindings[] = [];
  while (bindings.length < count) {
    const item = iterator.read();
    if (item !== null) {
      bindings.push(item);
    } else if (iterator.done) {
      break;
    } else {
      await new Promise(resolve => setImmediate(resolve));
    }
  }
  return bindings;
}

describe('ordered bindings', () => {
  let data: Uint8Array<ArrayBuffer>;
  let parts: Uint8Array<ArrayBuffer>[];
  let plain: HdtDocument;
  const documents: [string, () => Promise<Pick<HdtDocument, 'matchBindings'>>][] = [
    [ 'in memory', () => HdtDocument.fromBuffer(data) ],
    [ 'without index', () => HdtDocument.fromBuffer(data, { generateIndex: false }) ],
    [ 'lazily loaded', () => HdtDocument.fromBlob(new Blob([ data ]), {
      orderedBindings: true,
      pageSize: 64,
      dictionaryPageSize: 64,
      cacheSize: 4_096,
      batchSize: 7,
    }) ],
    // Bitmap pages are larger than the cache, so that they are loaded again by each search
    [ 'lazily loaded with paged bitmaps', () => HdtDocument.fromBlob(new Blob([ data ]), {
      orderedBindings: true,
      pageSize: 64,
      dictionaryPageSize: 64,
      cacheSize: 4_096,
      batchSize: 7,
      residentSize: 0,
    }) ],
    [ 'a union of parts', async() => new HdtUnion(await Promise.all(parts.map(part => HdtDocument.fromBuffer(part)))) ],
    [ 'a union of lazily loaded parts', async() => new HdtUnion(await Promise.all(parts
      .map(part => HdtDocument.fromBlob(new Blob([ part ]), {
        orderedBindings: true,
        pageSize: 64,
        dictionaryPageSize: 64,
        cacheSize: 4_096,
        batchSize: 7,
      })))) ],
  ];

  beforeAll(async() => {
    const quads = createQuads();
    parts = await createParts(quads);
    data = await createHdt(quads);
    plain = await HdtDocument.fromBuffer(data, { orderedBindings: false });
  });

  const subjectPatterns: [string, RDF.Term, RDF.Term][] = [
    [ '?s ?p ?o', p, o ],
    ...predicates.map((predicate, i): [string, RDF.Term, RDF.Term] => [ `?s <p${i + 1}> ?o`, predicate, o ]),
    [ '?s <p1> <a/1>', predicates[0], shared[1] ],
    [ '?s <p2> "x"', predicates[1], DF.literal('x') ],
    [ '?s <p4> <popular>', predicates[3], DF.namedNode(`${EX}popular`) ],
    [ '?s <p1> ?s', predicates[0], s ],
    [ '?s ?s ?o', s, o ],
    [ '?s <unknown> ?o', DF.namedNode(`${EX}unknown`), o ],
  ];

  describe.each(documents)('%s', (_name, open) => {
    let document: Pick<HdtDocument, 'matchBindings'>;

    beforeAll(async() => {
      document = await open();
    });

    it.each(subjectPatterns)('produces %s in the order of subjects', async(_pattern, predicate, object) => {
      const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicate, object, G);
      expect(iterator.resultOrder).toEqual([ 'subject' ]);
      const bindings = await iterator.toArray();
      expectOrdered(bindings, s);
      expect(sorted(bindings)).toEqual(sorted(await plain.matchBindings(BF, s, predicate, object, G).toArray()));
    });

    // Bindings before the target may still be produced, but none after it may be missed
    it.each(subjectPatterns)('skips ahead in %s', async(_pattern, predicate, object) => {
      const all = await document.matchBindings(BF, s, predicate, object, G).toArray();
      const subjects = all.map(bindings => term(bindings, s));
      const targets = [
        ...subjects.filter((_, i) => i % Math.ceil(subjects.length / 40) === 0),
        DF.namedNode(''),
        DF.namedNode(`${EX}a/15x`),
        DF.namedNode(`${EX}zzz`),
        DF.namedNode('_:x'),
        DF.blankNode('b'),
        DF.blankNode('zzz'),
        DF.literal('a'),
        DF.literal('a c'),
        DF.literal('zzz'),
        DF.namedNode(`${EX}obj`),
        ...high.flatMap(character => [
          DF.namedNode(`${EX}x/${character}`),
          DF.namedNode(`${EX}x/${character}b`),
          DF.blankNode(`y${character}`),
        ]),
      ];
      for (const target of targets) {
        for (const before of [ 0, 3, Math.floor(all.length / 2) ]) {
          const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicate, object, G);
          const first = await read(iterator, before);
          iterator.seekTo!('subject', target);
          // Seeking twice is no different
          iterator.seekTo!('subject', target);
          const rest = await iterator.toArray();
          expectOrdered([ ...first, ...rest ], s);
          // No bindings are produced more often than they exist
          const counts = new Map<string, number>();
          for (const bindings of all) {
            counts.set(bindingsString(bindings), (counts.get(bindingsString(bindings)) ?? 0) + 1);
          }
          for (const bindings of [ ...first, ...rest ]) {
            const key = bindingsString(bindings);
            counts.set(key, counts.get(key)! - 1);
            expect(counts.get(key)).toBeGreaterThanOrEqual(0);
          }
          const expected = all.slice(first.length).filter(bindings => compareTerms(term(bindings, s), target) >= 0);
          expect(sorted(rest.filter(bindings => compareTerms(term(bindings, s), target) >= 0)))
            .toEqual(sorted(expected));
        }
      }
    }, 60_000);

    it('skips ahead repeatedly', async() => {
      const all = await document.matchBindings(BF, s, predicates[1], o, G).toArray();
      const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicates[1], o, G);
      const produced: RDF.Bindings[] = [];
      for (let i = 0; i < all.length; i += 4) {
        iterator.seekTo!('subject', term(all[i], s));
        produced.push(...await read(iterator, 2));
      }
      expectOrdered(produced, s);
      for (const bindings of produced) {
        expect(sorted(all)).toContain(bindingsString(bindings));
      }
    });

    it('ignores seeks on other components and after the end', async() => {
      const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicates[0], o, G);
      iterator.seekTo!('object', DF.namedNode(`${EX}zzz`));
      const all = await iterator.toArray();
      expect(sorted(all)).toEqual(sorted(await plain.matchBindings(BF, s, predicates[0], o, G).toArray()));
      iterator.seekTo!('subject', DF.namedNode(`${EX}a/1`));
      expect(iterator.read()).toBeNull();
    });

    it('produces bindings of a subject in the order of predicates', async() => {
      for (const subject of [ shared[0], shared[1], subjectsOnly[0], DF.blankNode('b1') ]) {
        // A repeated variable leaves out bindings
        for (const object of [ o, objects[0], s, p ]) {
          const iterator = document.matchBindings(BF, subject, p, object, G);
          expect((<KeyedStepsIterator> <unknown> iterator).resultOrder).toEqual([ 'predicate' ]);
          expect((<KeyedStepsIterator> <unknown> iterator).seekTo).toBeUndefined();
          const bindings = await iterator.toArray();
          expectOrdered(bindings, p);
          expect(sorted(bindings)).toEqual(sorted(await plain.matchBindings(BF, subject, p, object, G).toArray()));
        }
      }
    });

    it('does not order other patterns', async() => {
      for (const [ subject, predicate, object, graph ] of [
        [ s, p, objects[0], G ],
        [ DF.literal('a'), p, o, G ],
        [ shared[0], p, DF.literal('x'), G ],
        [ shared[0], predicates[0], o, G ],
        [ s, p, o, DF.namedNode(`${EX}g`) ],
        [ s, p, o, s ],
      ]) {
        const iterator = document.matchBindings(BF, subject, predicate, object, graph);
        expect((<KeyedStepsIterator> <unknown> iterator).resultOrder).toBeUndefined();
        expect(sorted(await iterator.toArray()))
          .toEqual(sorted(await plain.matchBindings(BF, subject, predicate, object, graph).toArray()));
      }
    });

    it('binds graph variables', async() => {
      const g = DF.variable('g');
      const bindings = await document.matchBindings(BF, s, predicates[0], o, g).toArray();
      expect(bindings.length).toBeGreaterThan(0);
      expect(bindings.every(entry => term(entry, g).termType === 'DefaultGraph')).toBe(true);
      const predicateBindings = await document.matchBindings(BF, shared[0], p, o, g).toArray();
      expect(predicateBindings.length).toBeGreaterThan(0);
      expect(predicateBindings.every(entry => term(entry, g).termType === 'DefaultGraph')).toBe(true);
    });
  });

  it('produces the same bindings with a lazily loaded index', async() => {
    const file = join(ASSETS, 'synthetic.hdt');
    const document = await HdtDocument.fromFile(file, {
      orderedBindings: true,
      syncReads: false,
      pageSize: 64,
      dictionaryPageSize: 64,
      cacheSize: 4_096,
    });
    const unordered = await HdtDocument.fromFile(file, { orderedBindings: false });
    const predicate = (await unordered.match().toArray())[0].predicate;
    for (const [ subject, object ] of [[ s, o ], [ s, DF.literal('nothing') ]]) {
      const bindings = await document.matchBindings(BF, subject, predicate, object, G).toArray();
      expectOrdered(bindings, s);
      expect(sorted(bindings))
        .toEqual(sorted(await unordered.matchBindings(BF, subject, predicate, object, G).toArray()));
    }
    await document.close();
    await unordered.close();
  });

  it('produces bindings of a subject in the order of predicates with lazily loaded data', async() => {
    const document = await HdtDocument.fromBlob(new Blob([ data ]), {
      orderedBindings: true,
      pageSize: 64,
      dictionaryPageSize: 64,
    });
    const bindings = await document.matchBindings(BF, shared[0], p, o, G).toArray();
    expectOrdered(bindings, p);
    expect(sorted(bindings)).toEqual(sorted(await plain.matchBindings(BF, shared[0], p, o, G).toArray()));
  });

  it('is only enabled by default for documents that can be read synchronously', async() => {
    const blob = await HdtDocument.fromBlob(new Blob([ data ]));
    expect((<KeyedStepsIterator> <unknown> blob.matchBindings(BF, s, p, o, G)).resultOrder).toBeUndefined();
    const buffer = await HdtDocument.fromBuffer(data);
    expect((<KeyedStepsIterator> <unknown> buffer.matchBindings(BF, s, p, o, G)).resultOrder).toEqual([ 'subject' ]);
  });

  it('can be disabled', async() => {
    expect((<KeyedStepsIterator> <unknown> plain.matchBindings(BF, s, p, o, G)).resultOrder).toBeUndefined();
  });

  it('passes errors on', async() => {
    const document = await HdtDocument.fromBlob(new Blob([ data ]), {
      orderedBindings: true,
      pageSize: 64,
      dictionaryPageSize: 64,
    });
    jest.spyOn(document.source, 'read').mockRejectedValue(new Error('read failed'));
    await expect(document.matchBindings(BF, s, predicates[0], o, G).toArray()).rejects.toThrow('read failed');
  });

  it('passes synchronous errors on', async() => {
    const document = await HdtDocument.fromBuffer(data);
    jest.spyOn(document.searcher, 'searchSubjectRangeSteps').mockImplementation(() => {
      throw new Error('search failed');
    });
    await expect(document.matchBindings(BF, s, predicates[0], o, G).toArray()).rejects.toThrow('search failed');
  });

  it('releases runs when destroyed', async() => {
    const document = await HdtDocument.fromBlob(new Blob([ data ]), {
      orderedBindings: true,
      pageSize: 64,
      dictionaryPageSize: 64,
    });
    const iterator = document.matchBindings(BF, s, p, o, G);
    await read(iterator, 3);
    iterator.destroy();
    expect(iterator.done).toBe(true);
  });
});

describe('bindings in the order of ids', () => {
  let data: Uint8Array<ArrayBuffer>;
  let parts: Uint8Array<ArrayBuffer>[];
  let plain: HdtDocument;
  let document: HdtDocument;

  beforeAll(async() => {
    const quads = createQuads();
    parts = await createParts(quads);
    data = await createHdt(quads);
    plain = await HdtDocument.fromBuffer(data, { orderedBindings: false });
    document = await HdtDocument.fromBuffer(data, { orderedBindings: 'ids', batchSize: 7 });
  });

  function expectIdOrdered(bindings: RDF.Bindings[], comparator: (left: RDF.Term, right: RDF.Term) => number): void {
    for (let i = 1; i < bindings.length; i++) {
      expect(comparator(term(bindings[i - 1], s), term(bindings[i], s))).toBeLessThanOrEqual(0);
    }
  }

  const patterns: [string, RDF.Term, RDF.Term][] = [
    [ '?s ?p ?o', p, o ],
    [ '?s <p1> ?o', predicates[0], o ],
    [ '?s <p2> "x"', predicates[1], DF.literal('x') ],
    [ '?s <p4> <popular>', predicates[3], DF.namedNode(`${EX}popular`) ],
    [ '?s <p1> ?s', predicates[0], s ],
  ];

  it.each(patterns)('produces %s in the order of subject ids, with their comparator', async(_, predicate, object) => {
    const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicate, object, G);
    expect(iterator.resultOrder).toEqual([ 'subject' ]);
    expect(iterator.termComparator).toBe(document.getIdOrder().comparator);
    const bindings = await iterator.toArray();
    expectIdOrdered(bindings, document.getIdOrder().comparator);
    expect(sorted(bindings)).toEqual(sorted(await plain.matchBindings(BF, s, predicate, object, G).toArray()));
  });

  it.each(patterns)('skips ahead in %s', async(_, predicate, object) => {
    const { comparator } = document.getIdOrder();
    const all = await document.matchBindings(BF, s, predicate, object, G).toArray();
    const targets = [
      ...all.filter((__, i) => i % 5 === 0).map(bindings => term(bindings, s)),
      // Objects that are not subjects, and terms that are not in the document
      DF.literal('y', 'en'),
      DF.namedNode(`${EX}obj`),
      DF.namedNode(`${EX}zzz`),
    ];
    for (const target of targets) {
      for (const before of [ 0, 2, Math.floor(all.length / 2) ]) {
        const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicate, object, G);
        const first = await read(iterator, before);
        iterator.seekTo!('subject', target);
        iterator.seekTo!('subject', target);
        const rest = await iterator.toArray();
        expectIdOrdered([ ...first, ...rest ], comparator);
        const expected = all.slice(first.length).filter(bindings => comparator(term(bindings, s), target) >= 0);
        expect(sorted(rest.filter(bindings => comparator(term(bindings, s), target) >= 0)))
          .toEqual(sorted(expected));
      }
    }
  });

  it('skips ahead repeatedly, also to subjects without bindings', async() => {
    const { comparator } = document.getIdOrder();
    const all = await document.matchBindings(BF, s, predicates[1], DF.literal('x'), G).toArray();
    const targets = [ ...shared, ...subjectsOnly ].sort(comparator);
    const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicates[1], DF.literal('x'), G);
    const produced: RDF.Bindings[] = [];
    for (const target of targets) {
      iterator.seekTo!('subject', target);
      produced.push(...await read(iterator, 1));
    }
    expectIdOrdered(produced, comparator);
    expect(sorted(produced)).toEqual(sorted(all));
  });

  it('skips ahead within the batches of several runs', () => {
    const runIds = [[ 1, 2, 3, 4, 5, 6, 7, 8 ], [ 10, 11 ]];
    const runs: ISubjectRun[] = runIds.map(() => ({
      group: <ISubjectGroup> {},
      predicate: 0,
      object: 0,
      memo: { positions: new Map() },
      sizer: { size: 2 },
    }));
    const search = new SubjectOrderedSearch(
      // eslint-disable-next-line require-yield
      function* () {
        return runs;
      },
      function* (run, from) {
        const ids = runIds[runs.indexOf(run)].filter(id => id >= from);
        yield { items: ids.map(id => () => BF.bindings([[ s, DF.namedNode(`${id}`) ]])), keys: [], ids };
      },
      () => {
        throw new Error('Not needed in the order of ids');
      },
      100,
      2,
      key => Number(key.value),
    );
    const steps = search.steps();
    const ids: number[] = [];
    let step = steps.next();
    ids.push(...(<{ ids: number[] }> step.value).ids);
    search.seek(DF.namedNode('5'));
    for (step = steps.next(); !step.done; step = steps.next()) {
      ids.push(...(<{ ids: number[] }> step.value).ids);
    }
    expect(ids).toEqual([ 1, 2, 5, 6, 7, 8, 10, 11 ]);
    expect(runs[0].sizer.size).toBe(2);
  });

  it('skips ahead to earlier targets without effect', async() => {
    const all = await document.matchBindings(BF, s, predicates[0], o, G).toArray();
    const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, predicates[0], o, G);
    iterator.seekTo!('subject', term(all.at(-1)!, s));
    iterator.seekTo!('subject', term(all[0], s));
    iterator.seekTo!('object', term(all[0], s));
    const rest = await iterator.toArray();
    expect(rest.map(bindings => bindingsString(bindings))).toContain(bindingsString(all.at(-1)!));
    expect(rest.length).toBeLessThan(all.length);
    iterator.seekTo!('subject', term(all[0], s));
    expect(iterator.read()).toBeNull();
  });

  it('orders terms on their ids, with terms that are not in the document last', () => {
    const { comparator, idOf } = document.getIdOrder();
    const unknown = [ DF.namedNode(`${EX}zzz`), DF.namedNode(`${EX}aaa`) ];
    expect(idOf(shared[0])).toBeLessThan(idOf(subjectsOnly[0]));
    expect(idOf(subjectsOnly[0])).toBeLessThan(idOf(DF.namedNode(`${EX}popular`)));
    expect(idOf(DF.namedNode(`${EX}popular`))).toBeLessThan(Number.POSITIVE_INFINITY);
    expect(idOf(unknown[0])).toBe(Number.POSITIVE_INFINITY);
    expect(comparator(shared[0], shared[0])).toBe(0);
    expect(comparator(shared[0], subjectsOnly[0])).toBe(-1);
    expect(comparator(unknown[0], shared[0])).toBe(1);
    expect(comparator(unknown[0], unknown[1])).toBeGreaterThan(0);
    expect(comparator(unknown[0], DF.namedNode(`${EX}zzz`))).toBe(0);
  });

  it('shares the order with views of the document', () => {
    expect(document.withDeletions(undefined).getIdOrder()).toBe(document.getIdOrder());
  });

  it('orders unions of one matching document on its ids, and of several on terms or not at all', async() => {
    const documents = await Promise.all(parts.map(part => HdtDocument.fromBuffer(part, { orderedBindings: 'ids' })));
    const union = new HdtUnion(documents);
    const several = <KeyedStepsIterator> union.matchBindings(BF, s, predicates[0], o, G);
    expect(several.termComparator).toBeUndefined();
    expect(sorted(await several.toArray()))
      .toEqual(sorted(await plain.matchBindings(BF, s, predicates[0], o, G).toArray()));
    const single = new HdtUnion([ documents[0] ]);
    expect((<KeyedStepsIterator> single.matchBindings(BF, s, predicates[0], o, G)).termComparator)
      .toBe(documents[0].getIdOrder().comparator);
  });

  it('orders asynchronous documents on terms', async() => {
    const blob = await HdtDocument.fromBlob(new Blob([ data ]), { orderedBindings: 'ids' });
    const iterator = <KeyedStepsIterator> blob.matchBindings(BF, s, predicates[0], o, G);
    expect(iterator.resultOrder).toEqual([ 'subject' ]);
    expect(iterator.termComparator).toBeUndefined();
    expectOrdered(await iterator.toArray(), s);
  });

  it('keeps bindings of a subject in the term order of predicates', async() => {
    const iterator = <KeyedStepsIterator> document.matchBindings(BF, shared[0], p, o, G);
    expect(iterator.resultOrder).toEqual([ 'predicate' ]);
    expect(iterator.termComparator).toBeUndefined();
    expectOrdered(await iterator.toArray(), p);
  });
});
