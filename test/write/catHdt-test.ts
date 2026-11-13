import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache } from '../../lib/io/PageCache';
import { Bitmap } from '../../lib/structure/Bitmap';
import { LogArray } from '../../lib/structure/LogArray';
import { BitmapWriter, catHdt, createIdMap, LogArrayWriter, TriplesOutput } from '../../lib/write/catHdt';
import { serializeHdt } from '../../lib/write/serializeHdt';
import { readAsset } from '../util';

const DF = new DataFactory();
const issued = new Date('2026-01-01T00:00:00Z');

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

async function quadsOf(name: string): Promise<RDF.Quad[]> {
  return (await HdtDocument.fromBuffer(readAsset(`${name}.hdt`))).match().toArray();
}

describe('catHdt', () => {
  it.each([ 'edge', 'lists', 'writer', 'synthetic' ])('merges parts of %s like writing them at once', async(name) => {
    const quads = await quadsOf(name);
    const expected = await collect(serializeHdt(quads, { issued }));
    const splits: RDF.Quad[][][] = [
      [ quads ],
      [ quads.slice(0, quads.length / 2), quads.slice(quads.length / 2) ],
      // Interleaved, so that subjects and objects are spread over parts
      [ 0, 1, 2 ].map(part => quads.filter((quad, i) => i % 3 === part)),
      // Overlapping, so that triples must be deduplicated
      [ quads.slice(0, (quads.length * 2) / 3), quads.slice(quads.length / 3) ],
      // With empty parts
      [[], quads, []],
    ];
    for (const parts of splits) {
      const documents = await Promise.all(parts.map(async part =>
        HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
      await expect(collect(catHdt(documents, { issued }))).resolves.toEqual(expected);
    }
  });

  it('merges lazily loaded documents', async() => {
    const quads = await quadsOf('synthetic');
    const expected = await collect(serializeHdt(quads, { issued }));
    const documents = await Promise.all([ 0, 1, 2 ].map(async(part) => {
      const hdt = await collect(serializeHdt(quads.filter((quad, i) => i % 3 === part), { issued }));
      return HdtDocument.fromBlob(new Blob([ hdt ]), { pageSize: 64, dictionaryPageSize: 64, cacheSize: 1_024 });
    }));
    await expect(collect(catHdt(documents, { issued }))).resolves.toEqual(expected);
  });

  it('merges lazily loaded documents with many terms', async() => {
    const p = DF.namedNode('http://ex.org/p');
    const quads = Array.from({ length: 10_000 }, (value, i) =>
      DF.quad(DF.namedNode(`http://ex.org/s${i}`), p, DF.literal(`o${Math.floor(i / 2)}`)));
    const expected = await collect(serializeHdt(quads, { issued }));
    const documents = await Promise.all([ 0, 1 ].map(async(part) => {
      const hdt = await collect(serializeHdt(quads.filter((quad, i) => i % 2 === part), { issued }));
      return HdtDocument.fromBlob(new Blob([ hdt ]), { pageSize: 64, dictionaryPageSize: 64, cacheSize: 4_096 });
    }));
    await expect(collect(catHdt(documents, { issued }))).resolves.toEqual(expected);
  });

  it('rejects corrupt dictionary blocks', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('writer.hdt'));
    const { text } = document.dictionary.objects;
    text.page(0).bytes.fill(1);
    await expect(collect(catHdt([ document ]))).rejects.toThrow('Invalid dictionary block');
  });

  it('makes terms shared that are subjects in one document and objects in another', async() => {
    const s = DF.namedNode('http://ex.org/s');
    const p = DF.namedNode('http://ex.org/p');
    const o = DF.namedNode('http://ex.org/o');
    const parts = [[ DF.quad(s, p, o) ], [ DF.quad(o, p, s) ]];
    const documents = await Promise.all(parts.map(async part =>
      HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
    const merged = await HdtDocument.fromBuffer(await collect(catHdt(documents, { issued })));
    expect(merged.dictionary.numShared).toBe(2);
    await expect(merged.match().toArray()).resolves.toHaveLength(2);
  });

  it('merges files of hdt-cpp', async() => {
    const documents = await Promise.all([ 'writer', 'lists', 'empty' ].map(name => HdtDocument.fromBuffer(readAsset(`${name}.hdt`))));
    const merged = await HdtDocument.fromBuffer(await collect(catHdt(documents)));
    expect(merged.triples.numTriples).toBe(documents.reduce((sum, document) => sum + document.triples.numTriples, 0));
  });

  it('merges no documents', async() => {
    const merged = await HdtDocument.fromBuffer(await collect(catHdt([], { issued })));
    expect(merged.triples.numTriples).toBe(0);
  });
});

describe('createIdMap', () => {
  it('uses 32-bit ids if they fit', () => {
    expect(createIdMap(3, 1_000)).toBeInstanceOf(Int32Array);
    expect(createIdMap(3, 2 ** 40)).toBeInstanceOf(Float64Array);
    expect(createIdMap(3, 2 ** 40)).toHaveLength(4);
  });
});

describe('TriplesOutput', () => {
  it.each([ 10, 2 ** 52 ])('sorts and deduplicates triples of a subject with %d objects', (numObjects) => {
    const output = new TriplesOutput(3, numObjects, 4);
    const triples = <any> {
      arrayY: { get: (y: number) => [ 2, 1 ][y] },
      arrayZ: { get: (z: number) => [ 3, 2, 1, 1 ][z] },
      zStart: () => 0,
      zEndFrom: (z: number) => (z === 0 ? 2 : 4),
    };
    const identity = Int32Array.from({ length: 10 }, (value, i) => i);
    output.addSubjectTriples(triples, 0, 2, identity, identity, identity, 10);
    output.endSubject();
    const parts = output.build();
    expect(parts.numTriples).toBe(3);
    expect([ 0, 1, 2 ].map(z => parts.arrayZ.get(z))).toEqual([ 1, 2, 3 ]);
    expect([ 0, 1 ].map(y => parts.arrayY.get(y))).toEqual([ 1, 2 ]);
  });
});

describe('LogArrayWriter', () => {
  it.each([ 1, 7, 31, 32, 33, 47, 53 ])('writes %d-bit values like a log array', (bits) => {
    const values = Array.from({ length: 5_000 }, (value, i) => ((i * 2_654_435_761) % (2 ** Math.min(bits, 31))) +
      (bits > 32 ? (2 ** (bits - 1)) : 0));
    const writer = new LogArrayWriter(bits);
    for (const value of values) {
      writer.push(value);
    }
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    const array = writer.build(cache);
    const expected = LogArray.fromValues(values, bits, cache);
    expect(values.map((value, i) => array.get(i))).toEqual(values.map((value, i) => expected.get(i)));
  });
});

describe('BitmapWriter', () => {
  it('writes bitmaps that grow', () => {
    const ones = [ 0, 5, 31, 32, 100_000, 100_031, 200_000 ];
    const writer = new BitmapWriter();
    for (const one of ones) {
      writer.set(one);
    }
    const bitmap = writer.build(200_001);
    const expected = Bitmap.fromOnes(200_001, ones);
    expect(bitmap.ones).toBe(expected.ones);
    expect(ones.map(one => bitmap.access(one))).toEqual(ones.map(() => true));
    expect(bitmap.serialize()).toEqual(expected.serialize());
  });
});
