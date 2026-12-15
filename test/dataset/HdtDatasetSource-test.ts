import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { ArrayIterator } from 'asynciterator';
import { DataFactory } from 'rdf-data-factory';
import { HdtDataset } from '../../lib/dataset/HdtDataset';
import { DeferredIterator, HdtDatasetSource } from '../../lib/dataset/HdtDatasetSource';
import { BF } from '../util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const G = DF.defaultGraph();
const s = DF.variable('s');
const o = DF.variable('o');
const p1 = DF.namedNode(`${EX}p1`);

function quad(i: number): RDF.Quad {
  return DF.quad(DF.namedNode(`${EX}s${String(i).padStart(3, '0')}`), p1, DF.literal(`o${i}`));
}

function subjects(bindings: RDF.Bindings[]): string[] {
  return bindings.map(item => (<Record<string, RDF.Term>> <unknown> item).s.value);
}

describe('HdtDatasetSource', () => {
  let directory: string;
  let writer: HdtDataset;
  let reader: HdtDataset;
  let source: HdtDatasetSource;

  beforeEach(async() => {
    directory = mkdtempSync(join(tmpdir(), 'hdt-dataset-'));
    writer = await HdtDataset.create(directory, Array.from({ length: 50 }, (value, i) => quad(i * 2)));
    reader = await HdtDataset.open(directory);
    source = new HdtDatasetSource(reader);
  });

  it('produces the current generation', async() => {
    expect(source.features).toEqual({ quotedTripleFiltering: true, indexNodes: false, indexDistinctTerms: false });
    expect(source.hasBlankNodes).toBeUndefined();
    await expect(source.match().toArray()).resolves.toHaveLength(50);
    expect(subjects(await source.matchBindings(BF, s, p1, o, G).toArray())).toHaveLength(50);
    expect(source.getBindings!(BF, s, p1, o, G)).toHaveLength(50);
    expect(source.countDistinctTerms!([ 'subject' ])).toBe(50);
    await expect(source.countQuads(undefined, p1)).resolves.toBe(50);
    await expect(source.countQuadsCardinality(undefined, p1)).resolves.toEqual({ type: 'exact', value: 50 });
    await expect(source.countTriples(undefined, p1)).resolves.toEqual({ count: 50, exact: true });
  });

  it('produces generations of other writers', async() => {
    await writer.update({ insert: [ quad(1) ], delete: [ quad(0) ]});
    await expect(source.match().toArray()).resolves.toHaveLength(50);
    expect(reader.generation).toBe(writer.generation);

    await writer.update({ insert: [ quad(3) ]});
    const iterator = <DeferredIterator<RDF.Bindings>> source.matchBindings(BF, s, p1, o, G);
    expect(iterator.resultOrder).toEqual([ 'subject' ]);
    const all = subjects(await iterator.toArray());
    expect(all).toHaveLength(51);
    expect(all).toEqual([ ...all ].sort());

    await writer.update({ insert: [ quad(5) ]});
    await expect(source.countQuads(undefined, p1)).resolves.toBe(52);

    await writer.update({ insert: [ quad(7) ]});
    await expect(source.countTriples(undefined, p1)).resolves.toEqual({ count: 53, exact: true });

    // Synchronous searches use the loaded generation, while a newer one is loaded
    await writer.update({ insert: [ quad(9) ]});
    expect(source.getBindings!(BF, s, p1, o, G)).toHaveLength(53);
    await writer.update({ insert: [ quad(11) ]});
    expect(source.countDistinctTerms!([ 'subject' ])).toBeGreaterThanOrEqual(53);
    await reader.refresh();
    expect(source.getBindings!(BF, s, p1, o, G)).toHaveLength(55);
  });

  it('skips ahead in generations that are being loaded', async() => {
    await writer.update({ insert: [ quad(1) ]});
    const iterator = <DeferredIterator<RDF.Bindings>> source.matchBindings(BF, s, p1, o, G);
    iterator.seekTo!('subject', DF.namedNode(`${EX}s050`));
    const all = subjects(await iterator.toArray());
    expect(all).toContain(`${EX}s050`);
    expect(all).not.toContain(`${EX}s001`);
    iterator.seekTo!('subject', DF.namedNode(`${EX}s099`));
  });

  it('does not order patterns that are not ordered', async() => {
    await writer.update({ insert: [ quad(1) ]});
    const iterator = <DeferredIterator<RDF.Bindings>> source
      .matchBindings(BF, DF.namedNode(`${EX}s001`), p1, o, G);
    expect(iterator.resultOrder).toBeUndefined();
    expect(iterator.seekTo).toBeUndefined();
    await expect(iterator.toArray()).resolves.toHaveLength(1);
  });

  it('does not fail synchronous searches if loading a newer generation fails', async() => {
    await writer.update({ insert: [ quad(1) ]});
    const refresh = jest.spyOn(reader, 'refresh').mockRejectedValue(new Error('unreadable'));
    expect(source.getBindings!(BF, s, p1, o, G)).toHaveLength(50);
    await new Promise(setImmediate);
    refresh.mockRestore();
  });

  it('only provides synchronous searches for synchronous segments', async() => {
    const lazy = await HdtDataset.open(directory, { document: { syncReads: false }});
    const lazySource = new HdtDatasetSource(lazy);
    expect(lazySource.getBindings).toBeUndefined();
    expect(lazySource.countDistinctTerms).toBeUndefined();
  });
});

describe('DeferredIterator', () => {
  it('produces the items of the created iterator', async() => {
    const iterator = new DeferredIterator(Promise.resolve(new ArrayIterator([ 1, 2, 3 ])));
    expect(iterator.read()).toBeNull();
    await expect(iterator.toArray()).resolves.toEqual([ 1, 2, 3 ]);
  });

  it('waits for the created iterator to become readable', async() => {
    const later = new DeferredIterator(new Promise<ArrayIterator<number>>((resolve) => {
      setTimeout(() => resolve(new ArrayIterator([ 1, 2 ])), 10);
    }));
    await expect(new DeferredIterator(Promise.resolve(later)).toArray()).resolves.toEqual([ 1, 2 ]);
  });

  it('forwards errors', async() => {
    await expect(new DeferredIterator(Promise.reject(new Error('creation'))).toArray()).rejects.toThrow('creation');
    const inner = new ArrayIterator([ 1 ], { autoStart: false });
    const iterator = new DeferredIterator(Promise.resolve(inner));
    await new Promise(resolve => setImmediate(resolve));
    const failure = new Promise(resolve => iterator.on('error', resolve));
    inner.destroy(new Error('inner'));
    await expect(failure).resolves.toThrow('inner');
  });

  it('destroys iterators that are created after it ended', async() => {
    let resolve: (iterator: ArrayIterator<number>) => void = () => {};
    const iterator = new DeferredIterator(new Promise<ArrayIterator<number>>((done) => {
      resolve = done;
    }));
    iterator.destroy();
    const inner = new ArrayIterator([ 1 ]);
    resolve(inner);
    await new Promise(setImmediate);
    expect(inner.done).toBe(true);
  });

  it('destroys the created iterator', async() => {
    const inner = new ArrayIterator([ 1, 2 ]);
    const iterator = new DeferredIterator(Promise.resolve(inner));
    await new Promise(setImmediate);
    iterator.destroy();
    expect(inner.done).toBe(true);
  });

  it('rejects items of iterators that are not in the expected order', async() => {
    const iterator = new DeferredIterator(Promise.resolve(new ArrayIterator([ 1 ])), 'subject');
    iterator.seekTo!('subject', DF.namedNode('x'));
    await expect(iterator.toArray()).rejects.toThrow('Items are not in the order of the iterator');
  });
});
