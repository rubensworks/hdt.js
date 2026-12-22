import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TermConverter } from '../lib/dictionary/TermConverter';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBlob } from '../lib/io/ByteSourceBlob';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { compareTerms } from '../lib/util/compareTerms';
import { catHdt } from '../lib/write/catHdt';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const G = DF.defaultGraph();
const issued = new Date('2026-01-01T00:00:00Z');

let seed = 11;
function random(n: number): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed % n;
}

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

function key(quad: RDF.Quad): string {
  return [ quad.subject, quad.predicate, quad.object ].map(term => TermConverter.termToString(term)).join(' ');
}

/**
 * Quads with many objects per predicate, popular objects, literals of which the strings sort differently,
 * and blank nodes, so that all search paths are taken.
 */
function createQuads(): RDF.Quad[] {
  const quads: RDF.Quad[] = [];
  const objects = [
    ...Array.from({ length: 20 }, (value, i) => DF.namedNode(`${EX}s${i}`)),
    DF.literal('a'),
    DF.literal('a', 'en'),
    DF.literal('a', DF.namedNode(`${EX}dt`)),
    DF.blankNode('b1'),
    DF.namedNode(`${EX}popular`),
  ];
  for (let i = 0; i < 40; i++) {
    const subject = i % 10 === 0 ? DF.blankNode(`b${i}`) : DF.namedNode(`${EX}s${i}`);
    for (let j = 0; j < 1 + random(8); j++) {
      quads.push(DF.quad(subject, DF.namedNode(`${EX}p${random(4)}`), objects[random(objects.length)]));
    }
    quads.push(DF.quad(subject, DF.namedNode(`${EX}p0`), DF.namedNode(`${EX}popular`)));
  }
  return quads;
}

async function documentOf(quads: RDF.Quad[]): Promise<HdtDocument> {
  return HdtDocument.fromBuffer(await collect(serializeHdt(quads, { issued })));
}

/**
 * Patterns of the given quads with each combination of bound and variable terms, and patterns of unknown terms.
 */
function patternsOf(quads: RDF.Quad[]): RDF.Term[][] {
  const variables = [ DF.variable('s'), DF.variable('p'), DF.variable('o') ];
  const patterns: RDF.Term[][] = [];
  for (const quad of quads) {
    const terms = [ quad.subject, quad.predicate, quad.object ];
    for (let mask = 0; mask < 8; mask++) {
      patterns.push(terms.map((term, i) => (mask & (1 << i)) === 0 ? variables[i] : term));
    }
  }
  patterns.push([ variables[0], DF.namedNode(`${EX}unknown`), variables[2] ]);
  patterns.push([ variables[0], variables[0], variables[2] ]);
  patterns.push([ variables[0], variables[1], variables[0] ]);
  return patterns;
}

async function bindingsOf(document: HdtDocument, pattern: RDF.Term[]): Promise<RDF.Bindings[]> {
  return document.matchBindings(BF, pattern[0], pattern[1], pattern[2], G).toArray();
}

// The test bindings factory represents bindings as objects of terms by variable name
function bindingsKey(bindings: RDF.Bindings): string {
  return Object.entries(<Record<string, RDF.Term>> <unknown> bindings)
    .map(([ variable, term ]) => `${variable}=${TermConverter.termToString(term)}`).sort().join(' ');
}

async function expectEquivalent(view: HdtDocument, expected: HdtDocument, patterns: RDF.Term[][]): Promise<void> {
  for (const pattern of patterns) {
    const [ subject, predicate, object ] = pattern;
    const actualQuads = (await view.match(subject, predicate, object).toArray()).map(key).sort();
    expect(actualQuads).toEqual((await expected.match(subject, predicate, object).toArray()).map(key).sort());

    const count = await view.countQuadsCardinality(subject, predicate, object);
    if (count.type === 'exact') {
      expect(count.value).toBe(actualQuads.length);
    }

    const bindings = await bindingsOf(view, pattern);
    expect(bindings.map(bindingsKey).sort()).toEqual((await bindingsOf(expected, pattern)).map(bindingsKey).sort());
    const stream = <KeyedStepsIterator> view.matchBindings(BF, subject, predicate, object, G);
    const order = (<{ resultOrder?: string[] }> stream).resultOrder;
    if (order && order.length > 0) {
      const variable = <RDF.Variable> pattern[[ 'subject', 'predicate', 'object' ].indexOf(order[0])];
      const keys = (await stream.toArray())
        .map(item => (<Record<string, RDF.Term>> <unknown> item)[variable.value]);
      for (let i = 1; i < keys.length; i++) {
        expect(compareTerms(keys[i - 1], keys[i])).toBeLessThanOrEqual(0);
      }
    } else {
      stream.destroy();
    }

    expect(view.getBindings!(BF, subject, predicate, object, G).map(bindingsKey).sort())
      .toEqual(expected.getBindings!(BF, subject, predicate, object, G).map(bindingsKey).sort());

    // Offsets and limits only count triples that are not deleted
    const all: string[] = [];
    for await (const batch of view.matchQuadBatches(subject, predicate, object)) {
      all.push(...batch.map(key));
    }
    for (const [ offset, limit ] of [[ 1, 2 ], [ 3, 100 ], [ 0, 1 ]]) {
      const page: string[] = [];
      for await (const batch of view.matchQuadBatches(subject, predicate, object, undefined, { offset, limit })) {
        page.push(...batch.map(key));
      }
      expect(page).toEqual(all.slice(offset, offset + limit));
    }
  }

  for (const names of [[ 'subject' ], [ 'predicate' ], [ 'object' ], [ 'subject', 'predicate' ], []]) {
    const termNames = <('subject' | 'predicate' | 'object')[]> names;
    expect(view.countDistinctTerms!(termNames)).toBe(expected.countDistinctTerms!(termNames));
    const actual = (await view.matchDistinctTerms!(termNames).toArray())
      .map(terms => terms.map(term => TermConverter.termToString(term)).join(' ')).sort();
    const wanted = (await expected.matchDistinctTerms!(termNames).toArray())
      .map(terms => terms.map(term => TermConverter.termToString(term)).join(' ')).sort();
    expect(actual).toEqual(wanted);
  }
}

describe('Deletions of triples', () => {
  const datasets: [string, () => Promise<RDF.Quad[]>][] = [
    [ 'generated', async() => createQuads() ],
    ...[ 'edge', 'lists', 'writer', 'synthetic' ].map((name): [string, () => Promise<RDF.Quad[]>] => [
      name,
      async() => (await HdtDocument.fromBuffer(readAsset(`${name}.hdt`))).match().toArray(),
    ]),
  ];

  it.each(datasets)('make views of %s equal to files without the deleted triples', async(name, quadsOf) => {
    const document = await documentOf(await quadsOf());
    // The quads of a document are produced in the order of their positions
    const quads = await document.match().toArray();
    const all = quads.map((quad, i) => i);
    const selections = [
      all.filter(i => i % 3 === 0),
      all.filter(() => random(10) < 3),
      all.slice(0, Math.floor(quads.length / 2)),
      all,
    ];
    const sample = quads.filter(() => random(quads.length) < Math.min(40, 15_000 / quads.length));
    for (const positions of selections) {
      const deleted = new Set(positions);
      const view = document.withDeletions(await TripleDeletions.create(document.triples, positions));
      const remaining = quads.filter((quad, i) => !deleted.has(i));
      const expected = await documentOf(remaining);
      expect(view.features.indexNodes).toBe(false);
      await expectEquivalent(view, expected, patternsOf(sample));
      // Merging a view merges its remaining triples
      await expect(collect(catHdt([ view ], { issued }))).resolves
        .toEqual(await collect(serializeHdt(remaining, { issued })));
    }
  }, 60_000);

  it('make views of lazily loaded documents equal to files without the deleted triples', async() => {
    const quads = createQuads();
    const bytes = await collect(serializeHdt(quads, { issued }));
    const loaded = await HdtDocument.fromBuffer(bytes);
    const index = await collect(loaded.serializeIndex());
    const all = await loaded.match().toArray();
    // Nothing is loaded yet when the deletions are created, and the index is read lazily as well
    const document = await HdtDocument.fromBlob(new Blob([ bytes ]), {
      pageSize: 64,
      dictionaryPageSize: 64,
      cacheSize: 1_024,
      index: new ByteSourceBlob(new Blob([ index ])),
    });
    const positions = all.map((quad, i) => i).filter(i => i % 4 === 1);
    const deleted = new Set(positions);
    const view = document.withDeletions(await TripleDeletions.create(document.triples, positions));
    const expected = await documentOf(all.filter((quad, i) => !deleted.has(i)));
    // An object of many subjects, whose predicates are not loaded yet, with the same deletions of the loaded file
    const popular = DF.namedNode(`${EX}popular`);
    const fresh = (await HdtDocument.fromBlob(new Blob([ bytes ]), {
      pageSize: 64,
      dictionaryPageSize: 64,
      cacheSize: 1_024,
      index: new ByteSourceBlob(new Blob([ index ])),
    })).withDeletions(await TripleDeletions.create(loaded.triples, positions));
    expect((await fresh.match(undefined, undefined, popular).toArray()).map(key).sort())
      .toEqual((await expected.match(undefined, undefined, popular).toArray()).map(key).sort());
    for (const pattern of patternsOf(all.filter((quad, i) => i % 7 === 0))) {
      const [ subject, predicate, object ] = pattern;
      expect((await view.match(subject, predicate, object).toArray()).map(key).sort())
        .toEqual((await expected.match(subject, predicate, object).toArray()).map(key).sort());
      const count = await view.countQuadsCardinality(subject, predicate, object);
      const expectedCount = (await expected.countQuadsCardinality(subject, predicate, object)).value;
      // Estimates are not compared
      expect(count.type === 'exact' ? count.value : expectedCount).toBe(expectedCount);
    }
  });

  it('share the data and index of the document', async() => {
    const document = await documentOf(createQuads());
    const deletions = await TripleDeletions.create(document.triples, [ 0, 1 ]);
    const view = document.withDeletions(deletions);
    expect(view.deletions).toBe(deletions);
    expect(view.triples).toBe(document.triples);
    await expect(view.getIndex()).resolves.toBe(await document.getIndex());
    const nested = view.withDeletions(undefined);
    expect(nested.deletions).toBeUndefined();
    expect(nested.features.indexNodes).toBe(true);
    await expect(nested.getIndex()).resolves.toBe(await document.getIndex());
    // Deletions of no triples are no deletions
    expect(document.withDeletions(TripleDeletions.empty(document.triples)).deletions).toBeUndefined();
    await expect(nested.countQuadsCardinality()).resolves
      .toEqual({ type: 'exact', value: document.triples.numTriples });
    await expect(view.countQuadsCardinality()).resolves
      .toEqual({ type: 'exact', value: document.triples.numTriples - 2 });
  });

  it('count triples that are deleted in a document without index', async() => {
    const document = await HdtDocument.fromBuffer(await collect(serializeHdt(createQuads())), { generateIndex: false });
    const view = document.withDeletions(await TripleDeletions.create(document.triples, [ 0 ]));
    await expect(view.countQuadsCardinality(undefined, DF.namedNode(`${EX}p1`))).resolves
      .toEqual({ type: 'estimate', value: document.triples.numTriples - 1 });
  });
});

describe('TripleDeletions', () => {
  it('keeps the positions and counts of deleted triples', async() => {
    const document = await documentOf(createQuads());
    const { triples } = document;
    const empty = TripleDeletions.empty(triples);
    expect(empty.count).toBe(0);
    expect([ ...empty.positions() ]).toEqual([]);
    const deletions = await empty.with(triples, [ 5, 2, 5 ]);
    expect(deletions.count).toBe(2);
    expect([ ...deletions.positions() ]).toEqual([ 2, 5 ]);
    expect(deletions.has(2)).toBe(true);
    expect(deletions.has(3)).toBe(false);
    expect(deletions.next(3)).toBe(5);
    expect(deletions.next(6)).toBe(triples.numTriples);
    expect(deletions.countIn(0, 3)).toBe(1);
    expect(deletions.countIn(3, 6)).toBe(1);
    expect(deletions.countIn(3, 3)).toBe(0);
    expect(empty.count).toBe(0);
    // Adding deleted positions changes nothing
    await expect(deletions.with(triples, [ 2 ])).resolves.toBe(deletions);
    const quads = await document.match().toArray();
    const predicate = (await document.termToIds(quads[2].predicate, 1))![0];
    const object = (await document.termToIds(quads[2].object, 2))![0];
    expect(deletions.countPredicate(predicate)).toBeGreaterThanOrEqual(1);
    expect(deletions.countObject(object, 0)).toBeGreaterThanOrEqual(1);
    expect(deletions.countObject(object, predicate)).toBeGreaterThanOrEqual(1);
    expect(deletions.countObject(object, triples.numTriples + 1)).toBe(0);
    expect(deletions.hasObject(0, triples.numTriples + 1)).toBe(false);
  });

  it('keeps sparse deletions in sorted arrays and dense ones in bitmaps, which behave the same', async() => {
    const document = await documentOf(createQuads());
    const { triples } = document;
    const total = triples.numTriples;
    // One deleted triple is sparse
    expect(total).toBeGreaterThan(64);
    const expectSame = (deletions: TripleDeletions, positions: Set<number>): void => {
      expect(deletions.count).toBe(positions.size);
      expect([ ...deletions.positions() ]).toEqual([ ...positions ].sort((left, right) => left - right));
      for (let position = 0; position < total; position++) {
        expect(deletions.has(position)).toBe(positions.has(position));
        const next = [ ...positions ].filter(deleted => deleted >= position).sort((left, right) => left - right)[0];
        expect(deletions.next(position)).toBe(next ?? total);
      }
      for (const [ from, to ] of [[ 0, total ], [ 1, 7 ], [ 3, total - 2 ]]) {
        expect(deletions.countIn(from, to)).toBe([ ...positions ].filter(p => p >= from && p < to).length);
      }
    };
    const sparse = await TripleDeletions.create(triples, [ 1 ]);
    expectSame(sparse, new Set([ 1 ]));
    // More than 1 in 64 triples are deleted
    const many = Array.from({ length: Math.ceil(total / 32) }, (_, i) => i * 3);
    const dense = await sparse.with(triples, many);
    expectSame(dense, new Set([ 1, ...many ]));
    const denser = await dense.with(triples, [ total - 1 ]);
    expectSame(denser, new Set([ 1, ...many, total - 1 ]));
    expectSame(await TripleDeletions.create(triples, many), new Set(many));
  });

  it('merges sparse deletions in order', async() => {
    const quads = Array.from({ length: 1_000 }, (_, i) => DF.quad(
      DF.namedNode(`${EX}s${Math.floor(i / 10)}`),
      DF.namedNode(`${EX}p`),
      DF.literal(String(i)),
    ));
    const { triples } = await documentOf(quads);
    const deletions = await (await TripleDeletions.create(triples, [ 10, 500 ])).with(triples, [ 900, 5, 300 ]);
    expect([ ...deletions.positions() ]).toEqual([ 5, 10, 300, 500, 900 ]);
    expect(deletions.countIn(6, 501)).toBe(3);
  });

  it.each([ -1, 1.5, Number.POSITIVE_INFINITY ])('rejects invalid position %d', async(position) => {
    const document = await documentOf(createQuads());
    await expect(TripleDeletions.create(document.triples, [ position ])).rejects.toThrow('Invalid triple position');
  });

  it('rejects positions after the last triple', async() => {
    const document = await documentOf(createQuads());
    await expect(TripleDeletions.create(document.triples, [ document.triples.numTriples ])).rejects
      .toThrow('Invalid triple position');
  });
});
