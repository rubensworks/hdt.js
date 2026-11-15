import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDataset } from '../lib/dataset/HdtDataset';
import type { DeferredIterator } from '../lib/dataset/HdtDatasetSource';
import { HdtDatasetSource } from '../lib/dataset/HdtDatasetSource';
import { TermConverter } from '../lib/dictionary/TermConverter';
import { HdtDocument } from '../lib/HdtDocument';
import { HdtUnion } from '../lib/HdtUnion';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const G = DF.defaultGraph();
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');
const knows = DF.namedNode(`${EX}knows`);

// Every person knows two others, so that subjects have several triples
const quads = Array.from({ length: 30 }, (value, i) => [ 1, 2 ].map(offset => DF.quad(
  DF.namedNode(`${EX}person${String(i).padStart(2, '0')}`),
  knows,
  DF.namedNode(`${EX}person${String((i + offset) % 30).padStart(2, '0')}`),
))).flat();

async function documentOf(part: RDF.Quad[]): Promise<HdtDocument> {
  const parts: Uint8Array[] = [];
  for await (const chunk of serializeHdt(part)) {
    parts.push(chunk);
  }
  return HdtDocument.fromBuffer(new Uint8Array(Buffer.concat(parts)));
}

// The test bindings factory represents bindings as objects of terms by variable name
function keys(bindings: RDF.Bindings[]): string[] {
  return bindings.map(item => Object.entries(<Record<string, RDF.Term>> <unknown> item)
    .map(([ variable, term ]) => `${variable}=${TermConverter.termToString(term)}`).sort().join(' ')).sort();
}

function without(bindings: string[], variable: string): string[] {
  return bindings.map(item => item.split(' ').filter(part => !part.startsWith(`${variable}=`)).join(' ')).sort();
}

describe('unused variables', () => {
  let document: HdtDocument;
  let all: string[];

  beforeAll(async() => {
    document = await documentOf(quads);
    all = keys(await document.matchBindings(BF, s, knows, o, G).toArray());
  });

  it('are matched without being bound', async() => {
    const iterator = <KeyedStepsIterator> document.matchBindings(BF, s, knows, o, G, { unusedVariables: [ o ]});
    // Bindings are still ordered on the subject, which is bound
    expect(iterator.resultOrder).toEqual([ 'subject' ]);
    expect(keys(await iterator.toArray())).toEqual(without(all, 'o'));
    expect(keys(document.getBindings!(BF, s, knows, o, G, { unusedVariables: [ o ]}))).toEqual(without(all, 'o'));
    expect(keys(document.getBindings!(BF, s, knows, o, G))).toEqual(all);
  });

  it('are not ordered on', async() => {
    const iterator = <KeyedStepsIterator> <unknown> document
      .matchBindings(BF, s, knows, o, G, { unusedVariables: [ s ]});
    expect(iterator.resultOrder).toBeUndefined();
    expect(keys(await iterator.toArray())).toEqual(without(all, 's'));
    const subject = DF.namedNode(`${EX}person00`);
    expect(document.bindingsOrder(subject, p, o, G)).toBe('predicate');
    expect(document.bindingsOrder(subject, p, o, G, [ p ])).toBeUndefined();
    await expect(document.matchBindings(BF, subject, p, o, G, { unusedVariables: [ p ]}).toArray()).resolves
      .toHaveLength(2);
  });

  it('are bound if they occur more than once, since their occurrences are compared', async() => {
    const person = DF.namedNode(`${EX}person00`);
    const loop = await documentOf([ ...quads, DF.quad(person, knows, person) ]);
    const x = DF.variable('x');
    const options = { unusedVariables: [ x ]};
    const expected = keys(loop.getBindings!(BF, x, knows, x, G));
    expect(expected).toHaveLength(1);
    expect(keys(loop.getBindings!(BF, x, knows, x, G, options))).toEqual(expected);
    expect(keys(await loop.matchBindings(BF, x, knows, x, G, options).toArray())).toEqual(expected);
    expect(loop.bindingsOrder(x, knows, x, G, [ x ])).toBe(loop.bindingsOrder(x, knows, x, G));
    // No predicate is also a subject or object
    expect(loop.getBindings!(BF, x, x, o, G, options)).toEqual([]);
    await expect(loop.matchBindings(BF, s, x, x, G, options).toArray()).resolves.toEqual([]);
  });

  it('are not bound by unions of documents', async() => {
    const union = new HdtUnion(await Promise.all([ 0, 1 ]
      .map(part => documentOf(quads.filter((quad, i) => i % 2 === part)))));
    // Ordered by merging the documents, and unordered by concatenating them
    const ordered = <KeyedStepsIterator> union.matchBindings(BF, s, knows, o, G, { unusedVariables: [ o ]});
    expect(ordered.resultOrder).toEqual([ 'subject' ]);
    expect(keys(await ordered.toArray())).toEqual(without(all, 'o'));
    expect(keys(await union.matchBindings(BF, s, knows, o, G, { unusedVariables: [ s ]}).toArray()))
      .toEqual(without(all, 's'));
    expect(keys(union.getBindings!(BF, s, knows, o, G, { unusedVariables: [ o ]}))).toEqual(without(all, 'o'));
    // Without matching documents, nor any order on an unused variable
    const missing = DF.namedNode(`${EX}missing`);
    const empty = <KeyedStepsIterator> <unknown> union.matchBindings(BF, s, missing, o, G, { unusedVariables: [ s ]});
    expect(empty.resultOrder).toBeUndefined();
    await expect(empty.toArray()).resolves.toEqual([]);
    // A single document produces its own bindings
    const single = new HdtUnion([ document ]);
    expect(keys(await single.matchBindings(BF, s, knows, o, G, { unusedVariables: [ o ]}).toArray()))
      .toEqual(without(all, 'o'));
  });

  it('are not bound by datasets', async() => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-unused-'));
    const writer = await HdtDataset.create(directory, quads);
    const reader = await HdtDataset.open(directory);
    const source = new HdtDatasetSource(reader);
    expect(keys(await source.matchBindings(BF, s, knows, o, G, { unusedVariables: [ o ]}).toArray()))
      .toEqual(without(all, 'o'));
    expect(keys(source.getBindings!(BF, s, knows, o, G, { unusedVariables: [ o ]}))).toEqual(without(all, 'o'));
    // While a newer generation is loaded
    await writer.update({ delete: [ quads[0] ]});
    const iterator = <DeferredIterator<RDF.Bindings>> source
      .matchBindings(BF, s, knows, o, G, { unusedVariables: [ s ]});
    expect(iterator.resultOrder).toBeUndefined();
    await expect(iterator.toArray()).resolves.toHaveLength(quads.length - 1);
    await reader.close();
    await writer.close();
  });
});
