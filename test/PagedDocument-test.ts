import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TripleComponentRole } from '../lib/dictionary/FourSectionDictionary';
import type { IHdtDocumentOptions, IHdtFileOptions } from '../lib/HdtDocument';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceFile, fileCacheSize } from '../lib/io/ByteSourceFile';
import type { PageCache } from '../lib/io/PageCache';
import { PinSet } from '../lib/io/PageCache';
import { PagedBitmap } from '../lib/structure/PagedBitmap';
import { serializeRanksFile } from '../lib/structure/RankDirectory';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { runSteps } from '../lib/util/Steps';
import { catHdt } from '../lib/write/catHdt';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, createFetch } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

async function search(document: HdtDocument, s: number, p: number, o: number, offset = 0, limit = 2_000):
Promise<number[]> {
  const ids: number[] = [];
  for await (const batch of document.matchTripleIds(s, p, o, { offset, limit })) {
    for (let i = 0; i < batch.length; i++) {
      ids.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
    }
  }
  return ids;
}

function count(document: HdtDocument, s: number, p: number, o: number): Promise<unknown> {
  return (<any> document).searcher.count(s, p, o);
}

// Bitmaps of several pages of 8 KiB, which do not all fit in the cache
const paged: IHdtDocumentOptions & { syncReads: boolean } = {
  residentSize: 0,
  pageSize: 8_192,
  cacheSize: 40_000,
  syncReads: false,
};

describe('HdtDocument with bitmaps of many pages', () => {
  let path: string;
  let resident: HdtDocument;
  const triples: number[][] = [];

  beforeAll(async() => {
    // One subject with a long list, and many subjects with short ones, for multiple pages of both bitmaps
    const quads: RDF.Quad[] = [];
    for (let i = 0; i < 150_000; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}big`), DF.namedNode(`${EX}p${i % 3}`), DF.literal(`o${i}`)));
    }
    for (let i = 0; i < 80_000; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}s${i}`), DF.namedNode(`${EX}p${i % 5}`), DF.literal(`o${i % 1_000}`)));
    }
    // An object with many triples
    for (let i = 0; i < 5_000; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}s${i}`), DF.namedNode(`${EX}p${i % 2}`), DF.namedNode(`${EX}popular`)));
    }
    path = join(mkdtempSync(join(tmpdir(), 'hdt-paged-')), 'data.hdt');
    writeFileSync(path, await collect(serializeHdt(quads)));
    const generated = await HdtDocument.fromFile(path, { index: false });
    writeFileSync(`${path}.index.v1-1`, await collect(generated.serializeIndex()));
    await generated.close();
    resident = await HdtDocument.fromFile(path);
    let seed = 3;
    for (let i = 0; i < 60; i++) {
      seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
      triples.push(await search(resident, 0, 0, 0, seed % resident.triples.numTriples, 1));
    }
  }, 60_000);

  afterEach(async() => {
    await Promise.all(documents.splice(0).map(document => document.close()));
  });

  afterAll(async() => {
    await resident.close();
  });

  // Documents that a test opens, which are closed after it, since tests may run in a process that outlives them
  const documents: HdtDocument[] = [];

  async function fromFile(file: string, options?: IHdtFileOptions): Promise<HdtDocument> {
    const document = await HdtDocument.fromFile(file, options);
    documents.push(document);
    return document;
  }

  async function expectSameResults(document: HdtDocument): Promise<void> {
    expect(document.triples.bitmapZ).toBeInstanceOf(PagedBitmap);
    expect(document.dictionary.objects.blocks.region.resident).toBe(false);
    // A subject whose list spans pages that are not loaded yet
    const big = triples.find(([ s ]) => s === triples[0][0])!;
    for (const [ s, p, o ] of [ big, ...triples ]) {
      for (const [ ps, pp, po ] of [
        [ s, 0, 0 ],
        [ s, p, 0 ],
        [ s, 0, o ],
        [ s, p, o ],
        [ 0, p, o ],
        [ 0, 0, o ],
        [ 0, p, 0 ],
        [ 0, 0, 0 ],
      ]) {
        await expect(search(document, ps, pp, po, 7)).resolves.toEqual(await search(resident, ps, pp, po, 7));
        await expect(count(document, ps, pp, po)).resolves.toEqual(await count(resident, ps, pp, po));
      }
      // Terms, for lookups in dictionary sections of which the block offsets are paged
      const [ quad ] = await resident.materialize({
        subjects: new Float64Array([ s ]),
        predicates: new Float64Array([ p ]),
        objects: new Float64Array([ o ]),
        length: 1,
      });
      await expect(document.match(quad.subject, quad.predicate, quad.object).toArray()).resolves.toEqual([ quad ]);
      await expect(document.match(undefined, quad.predicate, quad.object).toArray()).resolves
        .toEqual(await resident.match(undefined, quad.predicate, quad.object).toArray());
    }
    await expect(document.termToIds(DF.literal('o-missing'), TripleComponentRole.object)).resolves.toEqual([]);
    // Distinct subjects and objects of predicates, from parts of the index that are not loaded yet
    for (let predicate = 1; predicate <= resident.dictionary.numPredicates; predicate++) {
      await expect(runSteps(document.searcher.countPredicateSubjectsSteps(predicate))).resolves
        .toBe(await runSteps(resident.searcher.countPredicateSubjectsSteps(predicate)));
      await expect(runSteps(document.searcher.countPredicateObjectsSteps(predicate))).resolves
        .toBe(await runSteps(resident.searcher.countPredicateObjectsSteps(predicate)));
    }
  }

  it('produces the same results with paged bitmaps', async() => {
    await expectSameResults(await fromFile(path, paged));
  }, 60_000);

  it('counts distinct objects from parts of the index that are not loaded yet', async() => {
    const document = await fromFile(path, paged);
    for (let predicate = resident.dictionary.numPredicates; predicate > 0; predicate--) {
      await expect(runSteps(document.searcher.countPredicateObjectsSteps(predicate))).resolves
        .toBe(await runSteps(resident.searcher.countPredicateObjectsSteps(predicate)));
    }
    await document.close();
  }, 60_000);

  it('produces the same results if only large bitmaps are paged', async() => {
    const document = await fromFile(path, { ...paged, residentSize: 16_000, indexRanks: false });
    expect(document.triples.bitmapY).not.toBeInstanceOf(PagedBitmap);
    expect(document.dictionary.predicates.blocks.region.resident).toBe(true);
    await expectSameResults(document);
    const loaded = await document.withResidentTriples();
    expect(loaded.triples.paged).toBe(false);
    await expect(search(loaded, 0, 0, 0, 100_000)).resolves.toEqual(await search(resident, 0, 0, 0, 100_000));
  }, 60_000);

  it('produces the same results with paged bitmaps and a generated index', async() => {
    await expectSameResults(await fromFile(path, { ...paged, index: false }));
  }, 60_000);

  it('reads rank directories next to files instead of the bitmaps', async() => {
    const index = await fromFile(path, paged);
    writeFileSync(`${path}.ranks`, await resident.serializeRanks());
    writeFileSync(`${path}.index.v1-1.ranks`, await index.serializeIndexRanks());
    const scan = jest.spyOn(PagedBitmap, 'scan');
    try {
      const document = await fromFile(path, paged);
      await expectSameResults(document);
      expect(scan).not.toHaveBeenCalled();
      // Closing the document closes its rank directories as well
      const close = jest.spyOn(ByteSourceFile.prototype, 'close');
      try {
        await document.close();
        expect(close).toHaveBeenCalledTimes(4);
      } finally {
        close.mockRestore();
      }
    } finally {
      scan.mockRestore();
    }
    // Corrupt ranks files are not used, with a warning
    writeFileSync(`${path}.ranks`, 'corrupt');
    const onWarning = jest.fn();
    const corrupt = await fromFile(path, { ...paged, onWarning });
    await expectSameResults(corrupt);
    await corrupt.close();
    expect(onWarning).toHaveBeenCalledTimes(1);
    const [ warning ] = <[string]> onWarning.mock.calls[0];
    expect(warning.startsWith(`${path}: The ranks file is invalid, so it is not used (`)).toBe(true);
    // Errors of reading them fail opening if their directories are needed, and the files are closed then
    const read = ByteSourceFile.prototype.read;
    const failing = jest.spyOn(ByteSourceFile.prototype, 'read');
    failing.mockImplementation(function(this: ByteSourceFile, offset, length) {
      return (<{ path: string }> <unknown> this).path.endsWith('.ranks') ?
        Promise.reject(new Error('Read failure')) :
        read.call(this, offset, length);
    });
    const close = jest.spyOn(ByteSourceFile.prototype, 'close');
    try {
      await expect(fromFile(path, paged)).rejects.toThrow('Read failure');
      expect(close).toHaveBeenCalledTimes(4);
    } finally {
      close.mockRestore();
      failing.mockRestore();
    }
    // Documents of which bitmaps are loaded completely do not read them
    await expect(fromFile(path)).resolves.toBeInstanceOf(HdtDocument);
    await expect(fromFile(path, { ...paged, ranks: false })).resolves.toBeInstanceOf(HdtDocument);
    rmSync(`${path}.ranks`);
    rmSync(`${path}.index.v1-1.ranks`);
  }, 60_000);

  it('reads ranks files over HTTP, of which the opening ranges are read in parallel', async() => {
    const url = 'http://example.org/data.hdt';
    const indexed = await HdtDocument.fromFile(path, paged);
    const files = {
      [url]: new Uint8Array(readFileSync(path)),
      [`${url}.ranks`]: await resident.serializeRanks({ sampleSpan: 1_024 }),
      [`${url}.index.v1-1`]: new Uint8Array(readFileSync(`${path}.index.v1-1`)),
      [`${url}.index.v1-1.ranks`]: await indexed.serializeIndexRanks(),
    };
    // Opening ranges of bitmap data are skipped if the bitmaps are paged
    const document = await HdtDocument.fromUrl(url, { ...paged, fetch: createFetch(files) });
    await expectSameResults(document);
    const [ popular ] = (await resident.termToIds(DF.namedNode(`${EX}popular`), TripleComponentRole.object))!;
    await expect(search(document, 0, 2, popular)).resolves.toEqual(await search(resident, 0, 2, popular));
    // Subjects of which the pages are loaded cost nothing to load along
    const fresh = await HdtDocument.fromUrl(url, { ...paged, fetch: createFetch(files) });
    const ys = new Float64Array([ 1, 50_000 ]);
    await fresh.triples.speculateSubjectsOf(ys, new PinSet());
    expect(fresh.triples.speculateSubjectsOf(ys, new PinSet())).toBeUndefined();
    // Without speculative reads, which cost more than another read here
    await expectSameResults(await HdtDocument.fromUrl(url, { ...paged, readCost: 1, fetch: createFetch(files) }));

    const opened = async(options: IHdtDocumentOptions): Promise<number> => {
      const fetch = createFetch(files);
      const document = await HdtDocument.fromUrl(url, { ...options, fetch });
      const requests = fetch.requests.length;
      await expect(search(document, 0, 0, 0, 1_000, 5)).resolves.toEqual(await search(resident, 0, 0, 0, 1_000, 5));
      await expect(search(document, 0, 1, 0, 7, 5)).resolves.toEqual(await search(resident, 0, 1, 0, 7, 5));
      await document.close();
      return requests;
    };
    const withoutRanks = await opened({ ranks: false, indexRanks: false });
    await expect(opened({})).resolves.toBeLessThan(withoutRanks);
    // Opening ranges of bitmaps without directory are read
    files[`${url}.ranks`] = serializeRanksFile({
      directories: [],
      openRanges: [{ start: 200_000, end: 200_010, bitmap: 5 }],
      samples: [],
    });
    await expect(opened({})).resolves.toBe(withoutRanks + 3);
  }, 60_000);

  it('produces the same bindings in the order of subjects with paged bitmaps', async() => {
    const document = await fromFile(path, { ...paged, orderedBindings: true });
    const ordered = await fromFile(path, { orderedBindings: true });
    const predicate = DF.namedNode(`${EX}p1`);
    for (const object of [ DF.variable('o'), DF.literal('o7') ]) {
      const iterator = <KeyedStepsIterator> document
        .matchBindings(BF, DF.variable('s'), predicate, object, DF.defaultGraph());
      expect(iterator.resultOrder).toEqual([ 'subject' ]);
      await expect(iterator.toArray()).resolves
        .toEqual(await ordered.matchBindings(BF, DF.variable('s'), predicate, object, DF.defaultGraph()).toArray());
    }
  }, 60_000);

  it('reads large parts of files in smaller pages, and caches 512 MiB unless sources share a cache', async() => {
    const cache = (document: HdtDocument): PageCache => (<any> document).cache;
    const defaults = cache(await fromFile(path));
    expect(defaults.maxBytes).toBe(fileCacheSize());
    expect((<any> await fromFile(path)).residentSize).toBe(1_073_741_824);
    expect((<any> await fromFile(path, { residentSize: 10 })).residentSize).toBe(10);
    expect(defaults.largeRegions).toEqual({ length: 67_108_864, pageSize: 16_384 });
    expect(cache(await fromFile(path, { cacheSize: 1_000 })).maxBytes).toBe(1_000);
    // Unless page sizes are configured
    expect(cache(await fromFile(path, { pageSize: 32_768 })).largeRegions).toBeUndefined();
    expect(cache(await fromFile(path, { dictionaryPageSize: 32_768 })).largeRegions).toBeUndefined();
    // Sources that prefer small pages already use them
    const file = new ByteSourceFile(path);
    const smallPages = await HdtDocument.fromSource({
      inMemory: false,
      preferredPageSize: 16_384,
      getSize: () => file.getSize(),
      read: (offset, length) => file.read(offset, length),
      close: () => file.close(),
    });
    expect(cache(smallPages).largeRegions).toBeUndefined();
    expect(cache(smallPages).maxBytes).toBe(536_870_912);
    await smallPages.close();
  }, 60_000);

  it('only serializes rank directories of indexes that were read', async() => {
    const document = await fromFile(path, { index: false });
    await expect(document.serializeIndexRanks()).rejects.toThrow('The index was not read from an index source');
  }, 60_000);

  it('deletes triples and merges views with paged bitmaps', async() => {
    const document = await fromFile(path, paged);
    const positions = [ 5, 149_999, 150_000, 229_999 ];
    const deletions = await TripleDeletions.create(document.triples, positions);
    const view = document.withDeletions(deletions);
    const expected = resident.withDeletions(await TripleDeletions.create(resident.triples, positions));
    const object = (await search(resident, 0, 0, 0, 229_999, 1))[2];
    for (const [ s, p, o ] of [[ 0, 0, object ], [ 0, 0, 0 ], [ triples[0][0], 0, 0 ]]) {
      await expect(search(view, s, p, o)).resolves.toEqual(await search(expected, s, p, o));
    }
    const merged = await HdtDocument.fromBuffer(await collect(catHdt([ view ])));
    expect(merged.triples.numTriples).toBe(resident.triples.numTriples - positions.length);
    await expect(view.withResidentTriples()).resolves.not.toBe(view);
  }, 60_000);
});
