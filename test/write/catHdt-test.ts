import { Readable } from 'node:stream';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TermConverter } from '../../lib/dictionary/TermConverter';
import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache } from '../../lib/io/PageCache';
import { Bitmap } from '../../lib/structure/Bitmap';
import { LogArray } from '../../lib/structure/LogArray';
import {
  BitmapWriter,
  catHdt,
  CompactIdMap,
  createIdMap,
  findTripleOf,
  LogArrayWriter,
  mergeDictionaries,
  TriplesOutput,
} from '../../lib/write/catHdt';
import type { IChunkStorage } from '../../lib/write/ChunkStorage';
import { ChunkStorageMemory } from '../../lib/write/ChunkStorage';
import { ChunkStorageFile } from '../../lib/write/ChunkStorageFile';
import { serializeHdt } from '../../lib/write/serializeHdt';
import type { IBitmapTriplesParts } from '../../lib/write/TriplesBuilder';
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

/**
 * Ways to split quads into parts, of which merging the documents must give the same result as writing all quads.
 */
function splitsOf(quads: RDF.Quad[]): RDF.Quad[][][] {
  return [
    [ quads ],
    [ quads.slice(0, quads.length / 2), quads.slice(quads.length / 2) ],
    // Interleaved, so that subjects and objects are spread over parts
    [ 0, 1, 2 ].map(part => quads.filter((quad, i) => i % 3 === part)),
    // Overlapping, so that triples must be deduplicated
    [ quads.slice(0, (quads.length * 2) / 3), quads.slice(quads.length / 3) ],
    // With empty parts
    [[], quads, []],
  ];
}

describe('catHdt', () => {
  it.each([ 'edge', 'lists', 'writer', 'synthetic' ])('merges parts of %s like writing them at once', async(name) => {
    const quads = await quadsOf(name);
    const expected = await collect(serializeHdt(quads, { issued }));
    const storages: (IChunkStorage | undefined)[] = [ undefined, new ChunkStorageMemory(), new ChunkStorageFile() ];
    for (const parts of splitsOf(quads)) {
      const documents = await Promise.all(parts.map(async part =>
        HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
      for (const storage of storages) {
        await expect(collect(catHdt(documents, { issued, storage }))).resolves.toEqual(expected);
      }
    }
    for (const storage of storages) {
      await storage?.close();
    }
  });

  it.each([ 'edge', 'lists', 'writer', 'synthetic' ])('merges parts of %s with compact maps of ids', async(name) => {
    const quads = await quadsOf(name);
    const expected = await collect(serializeHdt(quads, { issued }));
    for (const parts of splitsOf(quads)) {
      const documents = await Promise.all(parts.map(async part =>
        HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
      await expect(collect(catHdt(documents, { issued, maxIdMapBytes: 0 }))).resolves.toEqual(expected);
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

  describe('with deletions and insertions', () => {
    const key = (quad: RDF.Quad): string => [ quad.subject, quad.predicate, quad.object ]
      .map(term => TermConverter.termToString(term)).join(' ');

    async function expectEdit(parts: RDF.Quad[][], deleted: RDF.Quad[], inserted: RDF.Quad[]): Promise<void> {
      const removed = new Set(deleted.map(key));
      const quads = [ ...parts.flat().filter(quad => !removed.has(key(quad))), ...inserted ];
      const expected = await collect(serializeHdt(quads, { issued }));
      const documents = await Promise.all(parts.map(async part =>
        HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
      for (const maxIdMapBytes of [ undefined, 0 ]) {
        await expect(collect(catHdt(documents, { issued, delete: deleted, insert: inserted, maxIdMapBytes })))
          .resolves.toEqual(expected);
      }
    }

    it.each([ 'edge', 'lists', 'writer', 'synthetic' ])('edits parts of %s like writing the result', async(name) => {
      const quads = await quadsOf(name);
      const splits = [
        [ quads ],
        [ 0, 1, 2 ].map(part => quads.filter((quad, i) => i % 3 === part)),
        [ quads.slice(0, (quads.length * 2) / 3), quads.slice(quads.length / 3) ],
      ];
      const deletions = [
        quads.filter((quad, i) => i % 2 === 0),
        quads.filter((quad, i) => i % 5 === 1),
        quads,
        [],
      ];
      const insertion = quads.filter((quad, i) => i % 7 === 0);
      for (const parts of splits) {
        for (const deleted of deletions) {
          await expectEdit(parts, deleted, []);
          await expectEdit(parts, deleted, insertion);
        }
      }
    });

    it('removes, demotes, and promotes terms', async() => {
      const [ a, b, c, d, p, q ] = [ 'a', 'b', 'c', 'd', 'p', 'q' ].map(name => DF.namedNode(`http://ex.org/${name}`));
      const parts = [
        [ DF.quad(a, p, b), DF.quad(b, p, c), DF.quad(c, q, a), DF.quad(d, q, DF.literal('x')) ],
        [ DF.quad(b, q, d), DF.quad(a, q, DF.literal('x', 'en')) ],
      ];
      // Each shared term loses its role as subject or object, and predicate q its triples in one part
      await expectEdit(parts, [ DF.quad(a, p, b), DF.quad(c, q, a) ], []);
      await expectEdit(parts, [ DF.quad(b, p, c), DF.quad(b, q, d) ], [ DF.quad(d, p, c) ]);
      await expectEdit(parts, [
        DF.quad(c, q, a),
        DF.quad(d, q, DF.literal('x')),
        DF.quad(a, q, DF.literal('x', 'en')),
      ], []);
    });

    it('ignores deleted quads that do not occur', async() => {
      const [ a, b, p ] = [ 'a', 'b', 'p' ].map(name => DF.namedNode(`http://ex.org/${name}`));
      const parts = [[ DF.quad(a, p, b) ]];
      await expectEdit(parts, [
        DF.quad(b, p, a),
        DF.quad(a, b, b),
        DF.quad(a, p, a),
        DF.quad(DF.namedNode('http://ex.org/other'), p, b),
        DF.quad(a, p, DF.literal('b')),
      ], []);
    });

    it('rejects deleted quads with variables', async() => {
      const [ a, p ] = [ 'a', 'p' ].map(name => DF.namedNode(`http://ex.org/${name}`));
      const document = await HdtDocument.fromBuffer(await collect(serializeHdt([ DF.quad(a, p, a) ], { issued })));
      await expect(collect(catHdt([ document ], { delete: [ DF.quad(a, p, DF.variable('o')) ]})))
        .rejects.toThrow('Deleted quads cannot contain variables');
    });

    it('inserts into no documents', async() => {
      const [ a, b, p ] = [ 'a', 'b', 'p' ].map(name => DF.namedNode(`http://ex.org/${name}`));
      await expectEdit([], [ DF.quad(a, p, b) ], [ DF.quad(a, p, b), DF.quad(b, p, a) ]);
    });

    it('edits lazily loaded documents', async() => {
      const p = DF.namedNode('http://ex.org/p');
      const quads = Array.from({ length: 10_000 }, (value, i) =>
        DF.quad(DF.namedNode(`http://ex.org/s${i % 3_000}`), p, DF.namedNode(`http://ex.org/s${(i * 7) % 5_000}`)));
      const deleted = quads.filter((quad, i) => i % 3 === 0);
      const inserted = [ DF.quad(DF.namedNode('http://ex.org/new'), p, DF.literal('new')) ];
      const removed = new Set(deleted.map(key));
      const expected = await collect(serializeHdt(
        [ ...quads.filter(quad => !removed.has(key(quad))), ...inserted ],
        { issued },
      ));
      const documents = await Promise.all([ 0, 1 ].map(async(part) => {
        const hdt = await collect(serializeHdt(quads.filter((quad, i) => i % 2 === part), { issued }));
        return HdtDocument.fromBlob(new Blob([ hdt ]), { pageSize: 64, dictionaryPageSize: 64, cacheSize: 4_096 });
      }));
      const stream = new Readable({ objectMode: true, read() {} });
      for (const quad of deleted) {
        stream.push(quad);
      }
      stream.push(null);
      await expect(collect(catHdt(documents, { issued, delete: stream, insert: inserted })))
        .resolves.toEqual(expected);
      await expect(collect(catHdt(documents, { issued, delete: deleted, insert: inserted, maxIdMapBytes: 0 })))
        .resolves.toEqual(expected);
    });

    it('edits files of hdt-cpp', async() => {
      const documents = await Promise.all([ 'writer', 'lists' ].map(name => HdtDocument.fromBuffer(readAsset(`${name}.hdt`))));
      const deleted = (await documents[0].match().toArray()).slice(0, 3);
      const merged = await HdtDocument.fromBuffer(await collect(catHdt(documents, { delete: deleted })));
      expect(merged.triples.numTriples)
        .toBe(documents.reduce((sum, document) => sum + document.triples.numTriples, 0) - 3);
    });
  });

  it('merges no documents', async() => {
    const merged = await HdtDocument.fromBuffer(await collect(catHdt([], { issued })));
    expect(merged.triples.numTriples).toBe(0);
  });
});

describe('findTripleOf', () => {
  it('finds triples of a document in another by the exact strings of their terms', async() => {
    // Equal literals of different ids, such as "x" and "x"^^xsd:string, are different triples
    const bytes = readAsset('edge.hdt');
    const source = await HdtDocument.fromBlob(new Blob([ bytes ]), { pageSize: 64, dictionaryPageSize: 64 });
    const other = await HdtDocument.fromBuffer(await collect(serializeHdt([
      DF.quad(DF.namedNode('http://ex.org/a'), DF.namedNode('http://ex.org/b'), DF.literal('c')),
    ], { issued })));
    const target = await HdtDocument.fromBuffer(await collect(catHdt([ source, other ], { issued })));
    const { numTriples } = source.triples;
    const positions = await Promise.all(Array.from({ length: numTriples }, (value, i) =>
      findTripleOf(source, i, target)));
    expect(new Set(positions).size).toBe(numTriples);
    for (const [ i, position ] of positions.entries()) {
      await expect(findTripleOf(target, position, source)).resolves.toBe(i);
    }
  });

  it('finds no triples of which a term or the triple itself is missing', async() => {
    const [ s, p, o, x, q, r ] = [ 's', 'p', 'o', 'x', 'q', 'r' ].map(name => DF.namedNode(`http://ex.org/${name}`));
    const target = await HdtDocument.fromBuffer(await collect(serializeHdt([
      DF.quad(s, p, o),
      DF.quad(o, q, s),
    ], { issued })));
    const source = await HdtDocument.fromBuffer(await collect(serializeHdt([
      DF.quad(s, p, o),
      DF.quad(x, p, o),
      DF.quad(s, r, o),
      DF.quad(s, p, x),
      DF.quad(s, q, o),
    ], { issued })));
    const positions = await Promise.all(Array.from({ length: 5 }, (value, i) => findTripleOf(source, i, target)));
    expect(positions.filter(position => position >= 0)).toHaveLength(1);
  });
});

describe('mergeDictionaries', () => {
  it('maps ids compactly if arrays would take more than the given bytes', async() => {
    const quads = await quadsOf('synthetic');
    const documents = await Promise.all([ quads.slice(0, 100), quads.slice(100) ].map(async part =>
      HdtDocument.fromBuffer(await collect(serializeHdt(part, { issued })))));
    const ids = documents.reduce((sum, { dictionary }) =>
      sum + dictionary.shared.numStrings + dictionary.subjects.numStrings + dictionary.objects.numStrings + 3, 0);
    const arrays = await mergeDictionaries(documents, [ undefined, undefined ], undefined, ids * 4);
    const compact = await mergeDictionaries(documents, [ undefined, undefined ], undefined, (ids * 4) - 1);
    expect([ ...arrays.shared, ...arrays.subjects, ...arrays.objects ].every(map => map instanceof Int32Array))
      .toBe(true);
    expect([ ...compact.shared, ...compact.subjects, ...compact.objects ].every(map => map instanceof CompactIdMap))
      .toBe(true);
    expect(compact.predicates).toEqual(arrays.predicates);
    for (const kind of <const> [ 'shared', 'subjects', 'objects' ]) {
      for (const [ input, map ] of (<Int32Array[]> arrays[kind]).entries()) {
        const mapped = <CompactIdMap> compact[kind][input];
        expect(Array.from({ length: map.length - 1 }, (_, i) => mapped.get(i + 1))).toEqual([ ...map.subarray(1) ]);
      }
    }
  });
  it('sizes the bitmaps of compact maps by the merged terms, not by the terms of all documents', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const { shared, subjects, objects } = document.dictionary;
    const terms = shared.numStrings + subjects.numStrings + objects.numStrings;
    const arrays = await mergeDictionaries([ document, document ], [ undefined, undefined ]);
    const compact = await mergeDictionaries([ document, document ], [ undefined, undefined ], undefined, 0);
    const words = (<{ merged: { sharedWords: Uint32Array }}> <unknown> compact.shared[0]).merged.sharedWords;
    expect(words.length).toBeLessThan(Math.ceil(((2 * terms) + 1) / 32) + 2);
    expect(words.length).toBeGreaterThanOrEqual(Math.ceil((terms + 1) / 32) + 2);
    for (const kind of <const> [ 'shared', 'subjects', 'objects' ]) {
      for (const [ input, map ] of (<Int32Array[]> arrays[kind]).entries()) {
        const mapped = <CompactIdMap> compact[kind][input];
        expect(Array.from({ length: map.length - 1 }, (_, i) => mapped.get(i + 1))).toEqual([ ...map.subarray(1) ]);
      }
    }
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
  it.each([ 10, 2 ** 52 ])('sorts and deduplicates triples of a subject with %d objects', async(numObjects) => {
    const output = new TriplesOutput(3, numObjects);
    const triples = <any> {
      arrayY: { get: (y: number) => [ 2, 1 ][y] },
      arrayZ: { get: (z: number) => [ 3, 2, 1, 1 ][z] },
      zStart: () => 0,
      zEndFrom: (z: number) => (z === 0 ? 2 : 4),
    };
    const identity = Int32Array.from({ length: 10 }, (value, i) => i);
    output.addSubjectTriples(triples, 0, 2, identity, identity, identity, 10);
    output.endSubject();
    const parts = <IBitmapTriplesParts> await output.build();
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
