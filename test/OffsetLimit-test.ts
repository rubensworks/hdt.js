import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDataset } from '../lib/dataset/HdtDataset';
import type { DeferredIterator } from '../lib/dataset/HdtDatasetSource';
import { HdtDatasetSource } from '../lib/dataset/HdtDatasetSource';
import { TermConverter } from '../lib/dictionary/TermConverter';
import type { IMatchBindingsOptions } from '../lib/HdtDocument';
import { HdtDocument } from '../lib/HdtDocument';
import { HdtUnion } from '../lib/HdtUnion';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const G = DF.defaultGraph();
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');
const x = DF.variable('x');
const knows = DF.namedNode(`${EX}knows`);
const likes = DF.namedNode(`${EX}likes`);
const person = (i: number): RDF.NamedNode => DF.namedNode(`${EX}person${String(i % 30).padStart(2, '0')}`);

// Every person knows two others and likes one, and some know themselves
const quads = Array.from({ length: 30 }, (value, i) => [
  DF.quad(person(i), knows, person(i + 1)),
  DF.quad(person(i), knows, person(i + (i % 3 === 0 ? 0 : 2))),
  DF.quad(person(i), likes, person(i + 5)),
]).flat();

async function bytesOf(part: RDF.Quad[]): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of serializeHdt(part)) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

// The test bindings factory represents bindings as objects of terms by variable name
function keys(bindings: RDF.Bindings[]): string[] {
  return bindings.map(item => Object.entries(<Record<string, RDF.Term>> <unknown> item)
    .map(([ variable, term ]) => `${variable}=${TermConverter.termToString(term)}`).sort().join(' '));
}

const patterns: [string, RDF.Term, RDF.Term, RDF.Term][] = [
  [ '?s ?p ?o', s, p, o ],
  [ '?s <knows> ?o', s, knows, o ],
  [ '<person03> ?p ?o', person(3), p, o ],
  [ '<person03> <knows> ?o', person(3), knows, o ],
  [ '?s ?p <person05>', s, p, person(5) ],
  [ '?s <knows> <person05>', s, knows, person(5) ],
  [ '<person03> ?p <person04>', person(3), p, person(4) ],
  [ '?x <knows> ?x', x, knows, x ],
  [ '?s <missing> ?o', s, DF.namedNode(`${EX}missing`), o ],
];

const slices: IMatchBindingsOptions[] = [
  { offset: 0 },
  { offset: 1 },
  { offset: 7, limit: 5 },
  { limit: 0 },
  { limit: 3 },
  { offset: 29, limit: 2 },
  { offset: 89 },
  { offset: 90 },
  { offset: 1000, limit: 1 },
];

function slice<T>(all: T[], options: IMatchBindingsOptions): T[] {
  const offset = options.offset ?? 0;
  return all.slice(offset, offset + (options.limit ?? all.length));
}

describe('offsets and limits of bindings', () => {
  let bytes: Uint8Array<ArrayBuffer>;
  let document: HdtDocument;
  let plain: HdtDocument;

  beforeAll(async() => {
    bytes = await bytesOf(quads);
    document = await HdtDocument.fromBuffer(bytes);
    // Bindings that are not ordered are in the order in which offsets skip them
    plain = await HdtDocument.fromBuffer(bytes, { orderedBindings: false });
  });

  it('are a feature of documents and single documents, but not of unions of several', async() => {
    expect(document.features.offsetLimit).toBe(true);
    expect(new HdtUnion([ document ]).features.offsetLimit).toBe(true);
    expect(new HdtUnion([ document, plain ]).features.offsetLimit).toBe(false);
  });

  describe.each(patterns)('of %s', (_, subject, predicate, object) => {
    let all: string[];

    beforeAll(async() => {
      all = keys(await plain.matchBindings(BF, subject, predicate, object, G).toArray());
    });

    it.each(slices)('skip and limit the bindings in their unordered order with %j', async(options) => {
      const iterator = <KeyedStepsIterator> <unknown> document
        .matchBindings(BF, subject, predicate, object, G, options);
      expect(iterator.resultOrder).toBeUndefined();
      expect(keys(await iterator.toArray())).toEqual(slice(all, options));
      expect(keys(document.getBindings!(BF, subject, predicate, object, G, options))).toEqual(slice(all, options));
    });
  });

  it('page through all bindings, of which a repeated variable leaves out some', async() => {
    const all = keys(await plain.matchBindings(BF, x, knows, x, G).toArray());
    expect(all).toHaveLength(10);
    const pages: string[] = [];
    for (let offset = 0; offset < 12; offset += 3) {
      pages.push(...keys(await document.matchBindings(BF, x, knows, x, G, { offset, limit: 3 }).toArray()));
    }
    expect(pages).toEqual(all);
  });

  it('combine with unused variables', async() => {
    const all = keys(await plain.matchBindings(BF, s, knows, o, G, { unusedVariables: [ o ]}).toArray());
    const options = { unusedVariables: [ o ], offset: 10, limit: 4 };
    expect(keys(await document.matchBindings(BF, s, knows, o, G, options).toArray())).toEqual(slice(all, options));
    expect(keys(document.getBindings!(BF, s, knows, o, G, options))).toEqual(slice(all, options));
  });

  it('skip deleted triples', async() => {
    const view = document.withDeletions(await TripleDeletions.create(document.triples, [ 0, 3, 10, 11, 12, 40 ]));
    for (const [ , subject, predicate, object ] of patterns) {
      const all = keys(await view.matchBindings(BF, subject, predicate, object, G, { offset: 0 }).toArray());
      expect(all.length).toBeLessThanOrEqual(keys(await plain
        .matchBindings(BF, subject, predicate, object, G).toArray()).length);
      for (const options of slices) {
        expect(keys(await view.matchBindings(BF, subject, predicate, object, G, options).toArray()))
          .toEqual(slice(all, options));
      }
    }
  });

  it('apply to documents that load their data asynchronously', async() => {
    const blob = await HdtDocument.fromBlob(new Blob([ bytes ]));
    const all = keys(await plain.matchBindings(BF, s, p, o, G).toArray());
    expect(blob.features.offsetLimit).toBe(true);
    expect(blob.getBindings).toBeUndefined();
    expect(keys(await blob.matchBindings(BF, s, p, o, G, { offset: 40, limit: 6 }).toArray()))
      .toEqual(all.slice(40, 46));
  });

  it('apply over all documents of a union', async() => {
    const union = new HdtUnion(await Promise.all([ 0, 1 ]
      .map(async part => HdtDocument.fromBuffer(await bytesOf(quads.filter((quad, i) => i % 2 === part))))));
    const all = keys(await union.matchBindings(BF, s, knows, o, G, { offset: 0 }).toArray());
    expect([ ...all ].sort()).toEqual(keys(await plain.matchBindings(BF, s, knows, o, G).toArray()).sort());
    for (const options of slices) {
      expect(keys(await union.matchBindings(BF, s, knows, o, G, options).toArray())).toEqual(slice(all, options));
      expect(keys(union.getBindings!(BF, s, knows, o, G, options))).toEqual(slice(all, options));
    }
    // A single matching document applies them itself
    expect(keys(await union.matchBindings(BF, person(2), knows, o, G, { limit: 1 }).toArray())).toHaveLength(1);
    expect(keys(union.getBindings!(BF, person(2), knows, o, G, { limit: 1 }))).toHaveLength(1);
  });

  it('apply to datasets', async() => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-offset-limit-'));
    const writer = await HdtDataset.create(directory, quads);
    const reader = await HdtDataset.open(directory);
    const source = new HdtDatasetSource(reader);
    const all = keys(await source.matchBindings(BF, s, knows, o, G, { offset: 0 }).toArray());
    expect(all).toHaveLength(60);
    expect(keys(await source.matchBindings(BF, s, knows, o, G, { offset: 5, limit: 2 }).toArray()))
      .toEqual(all.slice(5, 7));
    expect(keys(source.getBindings!(BF, s, knows, o, G, { offset: 5, limit: 2 }))).toEqual(all.slice(5, 7));

    // While a newer generation loads, no order is predicted for sliced bindings
    const stale = jest.spyOn(reader, 'isStale').mockReturnValue(true);
    const refresh = jest.spyOn(reader, 'refresh').mockResolvedValue(false);
    for (const options of [{ offset: 5, limit: 2 }, { limit: 2 }]) {
      const iterator = <DeferredIterator<RDF.Bindings>> source.matchBindings(BF, s, knows, o, G, options);
      expect(iterator.resultOrder).toBeUndefined();
      expect(keys(await iterator.toArray())).toEqual(slice(all, options));
    }
    stale.mockRestore();
    refresh.mockRestore();
    await reader.close();
    await writer.close();
  });
});
