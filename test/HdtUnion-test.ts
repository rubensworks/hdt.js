import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TermConverter } from '../lib/dictionary/TermConverter';
import { HdtDocument } from '../lib/HdtDocument';
import { HdtUnion, KeyedStepsMerge } from '../lib/HdtUnion';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const G = DF.defaultGraph();
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');

async function documentOf(quads: RDF.Quad[], options = {}): Promise<HdtDocument> {
  const parts: Uint8Array[] = [];
  for await (const part of serializeHdt(quads)) {
    parts.push(part);
  }
  return HdtDocument.fromBuffer(new Uint8Array(Buffer.concat(parts)), options);
}

function key(quad: RDF.Quad): string {
  return [ quad.subject, quad.predicate, quad.object ].map(term => TermConverter.termToString(term)).join(' ');
}

// The test bindings factory represents bindings as objects of terms by variable name
function bindingsKey(bindings: RDF.Bindings): string {
  return Object.entries(<Record<string, RDF.Term>> <unknown> bindings)
    .map(([ variable, term ]) => `${variable}=${TermConverter.termToString(term)}`).sort().join(' ');
}

describe('HdtUnion', () => {
  let quads: RDF.Quad[];
  let whole: HdtDocument;
  let union: HdtUnion;
  let patterns: RDF.Term[][];

  beforeAll(async() => {
    // Equal literals of different files, such as "a"@en and "a"@EN, are equal quads, which parts must not share
    const all = await (await HdtDocument.fromBuffer(readAsset('synthetic.hdt'))).match().toArray();
    quads = [ ...new Map(all.map(quad => [ key(quad), quad ])).values() ];
    whole = await documentOf(quads);
    union = new HdtUnion(await Promise.all([ 0, 1, 2 ]
      .map(part => documentOf(quads.filter((quad, i) => i % 3 === part)))));
    patterns = [
      [ s, p, o ],
      ...quads.filter((quad, i) => i % 500 === 0).flatMap(quad => [
        [ quad.subject, p, o ],
        [ s, quad.predicate, o ],
        [ s, p, quad.object ],
        [ s, quad.predicate, quad.object ],
        [ quad.subject, quad.predicate, quad.object ],
      ]),
      [ s, s, o ],
    ];
  });

  it('produces the quads and bindings of all documents', async() => {
    for (const [ subject, predicate, object ] of patterns) {
      expect((await union.match(subject, predicate, object).toArray()).map(key).sort())
        .toEqual((await whole.match(subject, predicate, object).toArray()).map(key).sort());
      expect((await union.matchBindings(BF, subject, predicate, object, G).toArray()).map(bindingsKey).sort())
        .toEqual((await whole.matchBindings(BF, subject, predicate, object, G).toArray()).map(bindingsKey).sort());
      expect(union.getBindings!(BF, subject, predicate, object, G).map(bindingsKey).sort())
        .toEqual(whole.getBindings!(BF, subject, predicate, object, G).map(bindingsKey).sort());
      const count = await union.countQuadsCardinality(subject, predicate, object);
      const wholeCount = await whole.countQuadsCardinality(subject, predicate, object);
      expect(count.type).toBe(wholeCount.type);
      expect(count.type === 'exact' ? count.value : wholeCount.value).toBe(wholeCount.value);
      await expect(union.countQuads(subject, predicate, object, G)).resolves.toBe(count.value);
    }
    await expect(union.countQuads(s, p, o, DF.namedNode(`${EX}g`))).resolves.toBe(0);
    await expect(union.countQuadsCardinality(s, s, o)).resolves.toMatchObject({ type: 'estimate' });
    await expect(union.match(s, p, o, DF.namedNode(`${EX}g`)).toArray()).resolves.toEqual([]);
  });

  it('counts distinct terms as the sum of the documents', () => {
    expect(union.countDistinctTerms!([ 'predicate' ])).toBe(union.documents
      .reduce((sum, document) => sum + document.countDistinctTerms!([ 'predicate' ]), 0));
    expect(union.matchDistinctTerms).toBeUndefined();
    expect(union.countNodes).toBeUndefined();
    expect(union.matchNodes).toBeUndefined();
    expect(union.features)
      .toEqual({
        quotedTripleFiltering: true,
        indexNodes: false,
        indexDistinctTerms: false,
        unusedVariables: true,
        offsetLimit: false,
        bgp: false,
      });
    expect(union.matchBgp).toBeUndefined();
    expect(union.countBgp).toBeUndefined();
  });

  it('behaves like a single document', async() => {
    const single = new HdtUnion([ whole ]);
    expect(single.features).toBe(whole.features);
    expect(single.hasBlankNodes).toBe(whole.hasBlankNodes);
    expect(single.countNodes!(G)).toBe(whole.countNodes(G));
    await expect(single.matchNodes!(G).toArray()).resolves.toHaveLength(whole.countNodes(G));
    await expect(single.matchDistinctTerms!([ 'predicate' ]).toArray()).resolves
      .toHaveLength(whole.countDistinctTerms!([ 'predicate' ]));
    const iterator = <KeyedStepsIterator> single.matchBindings(BF, s, p, o, G);
    expect(iterator.resultOrder).toEqual([ 'subject' ]);
    iterator.destroy();
    const bgp = [ DF.quad(s, p, o), DF.quad(o, DF.variable('q'), DF.variable('x')) ];
    const solutions = await whole.matchBgp(bgp, [ s, o ])!.toArray();
    expect(solutions.length).toBeGreaterThan(0);
    await expect(single.matchBgp!(bgp, [ s, o ])!.toArray()).resolves.toEqual(solutions);
    await expect(single.countBgp!(bgp, [ s, o ])).resolves.toBe(await whole.countBgp(bgp, [ s, o ]));
  });

  it('contains nothing without documents', async() => {
    const empty = new HdtUnion([]);
    expect(empty.hasBlankNodes).toBe(false);
    await expect(empty.match().toArray()).resolves.toEqual([]);
    await expect(empty.matchBindings(BF, s, p, o, G).toArray()).resolves.toEqual([]);
    await expect(empty.countQuadsCardinality()).resolves.toEqual({ type: 'exact', value: 0 });
    expect(empty.getBindings!(BF, s, p, o, G)).toEqual([]);
  });

  it('knows if documents contain blank nodes', async() => {
    const iri = await documentOf([ DF.quad(DF.namedNode(`${EX}a`), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}b`)) ]);
    const blank = await documentOf([ DF.quad(DF.blankNode('a'), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}b`)) ]);
    const unknown = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]));
    expect(new HdtUnion([ iri, iri ]).hasBlankNodes).toBe(false);
    expect(new HdtUnion([ iri, blank ]).hasBlankNodes).toBe(true);
    expect(new HdtUnion([ iri, unknown ]).hasBlankNodes).toBeUndefined();
    // Asynchronous documents can not produce bindings synchronously
    expect(new HdtUnion([ iri, unknown ]).getBindings).toBeUndefined();
    expect(new HdtUnion([ iri, unknown ]).countDistinctTerms).toBeUndefined();
  });

  it('only orders bindings if all documents do', async() => {
    const [ first, second ] = await Promise.all([ 0, 1 ]
      .map(part => documentOf(quads.filter((quad, i) => i % 2 === part), { orderedBindings: part === 0 })));
    const mixed = new HdtUnion([ first, second ]);
    const iterator = mixed.matchBindings(BF, s, p, o, G);
    expect((<KeyedStepsIterator> <unknown> iterator).resultOrder).toBeUndefined();
    expect((await iterator.toArray()).map(bindingsKey).sort())
      .toEqual((await whole.matchBindings(BF, s, p, o, G).toArray()).map(bindingsKey).sort());
  });

  it('can only skip ahead if all documents can', () => {
    const steps = (function* () {})();
    const merge = new KeyedStepsMerge([{ steps, order: 'predicate' }]);
    // Without searches, skipping only resets the batch size
    merge.skipped();
    expect([ ...merge.steps() ]).toEqual([]);
  });

  it('skips ahead after a document is exhausted', async() => {
    const predicate = DF.namedNode(`${EX}p`);
    const first = await documentOf([ DF.quad(DF.namedNode(`${EX}a`), predicate, DF.literal('a')) ]);
    const second = await documentOf(Array.from({ length: 100 }, (value, i) =>
      DF.quad(DF.namedNode(`${EX}b${String(i).padStart(3, '0')}`), predicate, DF.literal('b'))));
    const iterator = <KeyedStepsIterator> new HdtUnion([ first, second ]).matchBindings(BF, s, predicate, o, G);
    const before: RDF.Bindings[] = [];
    while (before.length < 3) {
      const item = iterator.read();
      if (item) {
        before.push(item);
      } else {
        await new Promise(resolve => setImmediate(resolve));
      }
    }
    const target = DF.namedNode(`${EX}b050`);
    iterator.seekTo!('subject', target);
    const after = (await iterator.toArray()).map(item => (<Record<string, RDF.Term>> <unknown> item).s.value);
    expect(after).toContain(target.value);
    expect(after.at(-1)).toBe(`${EX}b099`);
  });

  it('merges views with deletions', async() => {
    const views = await Promise.all(union.documents.map(async(document, part) => {
      const positions = Array.from({ length: document.triples.numTriples }, (value, i) => i)
        .filter(i => i % 4 === part);
      return document.withDeletions(await TripleDeletions.create(document.triples, positions));
    }));
    const remaining: RDF.Quad[] = [];
    for (const view of views) {
      remaining.push(...await view.match().toArray());
    }
    const expected = await documentOf(remaining);
    const deleted = new HdtUnion(views);
    for (const [ subject, predicate, object ] of patterns) {
      expect((await deleted.matchBindings(BF, subject, predicate, object, G).toArray()).map(bindingsKey).sort())
        .toEqual((await expected.matchBindings(BF, subject, predicate, object, G).toArray()).map(bindingsKey).sort());
      const count = await deleted.countQuadsCardinality(subject, predicate, object);
      const expectedCount = await expected.countQuadsCardinality(subject, predicate, object);
      expect(count.type === 'exact' ? count.value : expectedCount.value).toBe(expectedCount.value);
    }
  });
});
