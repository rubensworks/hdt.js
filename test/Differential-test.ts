import { join } from 'node:path';
import type { IHdtDocumentOptions } from '../lib/HdtDocument';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { ASSETS, createFetch, readAsset, readExpected } from './util';

/**
 * Count the triples that a search of the given pattern produces.
 */
async function countMatches(document: HdtDocument, s: number, p: number, o: number): Promise<number> {
  let matches = 0;
  for await (const batch of document.matchTripleIds(s, p, o)) {
    matches += batch.length;
  }
  return matches;
}

// Compares results with those of hdt-cpp, in various loading modes.
const modes: Record<string, (name: string) => Promise<HdtDocument>> = {
  memory: name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), { loadIntoMemory: true }),
  file: name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`)),
  'file with tiny pages and cache': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    pageSize: 64,
    cacheSize: 512,
    batchSize: 7,
  }),
  'asynchronous file with tiny pages and cache': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    pageSize: 64,
    cacheSize: 512,
    batchSize: 7,
    syncReads: false,
  }),
  'memory with generated index': name => HdtDocument.fromBuffer(readAsset(`${name}.hdt`), { index: false }),
  'file with generated index': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    index: false,
    pageSize: 128,
    cacheSize: 4_096,
    syncReads: false,
  }),
  blob: name => HdtDocument.fromBlob(new Blob([ readAsset(`${name}.hdt`) ]), {
    index: new ByteSourceBuffer(readAsset(`${name}.hdt.index.v1-1`)),
    pageSize: 256,
  }),
  http: (name) => {
    const options: IHdtDocumentOptions = { pageSize: 512, cacheSize: 8_192 };
    return HdtDocument.fromUrl(`http://example.org/${name}.hdt`, {
      ...options,
      fetch: createFetch({
        [`http://example.org/${name}.hdt`]: readAsset(`${name}.hdt`),
        [`http://example.org/${name}.hdt.index.v1-1`]: readAsset(`${name}.hdt.index.v1-1`),
      }),
    });
  },
  // Bitmaps are loaded in pages, of 8 KiB, which do not fit in the cache, so that they are evicted unless pinned
  'file with paged bitmaps and a tiny cache': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    pageSize: 64,
    cacheSize: 512,
    batchSize: 7,
    residentSize: 0,
  }),
  'asynchronous file with paged bitmaps and a tiny cache': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    pageSize: 64,
    cacheSize: 512,
    batchSize: 7,
    syncReads: false,
    residentSize: 0,
  }),
  'file with paged bitmaps and generated index': name => HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), {
    index: false,
    pageSize: 128,
    cacheSize: 4_096,
    residentSize: 0,
  }),
  'http with paged bitmaps and rank directories': async(name) => {
    const hdt = readAsset(`${name}.hdt`);
    const index = readAsset(`${name}.hdt.index.v1-1`);
    const document = await HdtDocument.fromBuffer(hdt, { index: new ByteSourceBuffer(index) });
    return HdtDocument.fromUrl(`http://example.org/${name}.hdt`, {
      pageSize: 512,
      cacheSize: 8_192,
      residentSize: 0,
      fetch: createFetch({
        [`http://example.org/${name}.hdt`]: hdt,
        [`http://example.org/${name}.hdt.ranks`]: await document.serializeRanks({ sampleSpan: 256 }),
        [`http://example.org/${name}.hdt.index.v1-1`]: index,
        [`http://example.org/${name}.hdt.index.v1-1.ranks`]: await document.serializeIndexRanks(),
      }),
    });
  },
  // Ranks files of which the opening ranges are read in parallel, and the samples bound lookups
  'http with ranks files': async(name) => {
    const hdt = readAsset(`${name}.hdt`);
    const index = readAsset(`${name}.hdt.index.v1-1`);
    const document = await HdtDocument.fromBuffer(hdt, { index: new ByteSourceBuffer(index) });
    return HdtDocument.fromUrl(`http://example.org/${name}.hdt`, {
      cacheSize: 8_192,
      fetch: createFetch({
        [`http://example.org/${name}.hdt`]: hdt,
        [`http://example.org/${name}.hdt.ranks`]: await document.serializeRanks({ sampleSpan: 64 }),
        [`http://example.org/${name}.hdt.index.v1-1`]: index,
        [`http://example.org/${name}.hdt.index.v1-1.ranks`]: await document.serializeIndexRanks(),
      }),
    });
  },
  'http with paged bitmaps without rank directories': name => HdtDocument.fromUrl(`http://example.org/${name}.hdt`, {
    pageSize: 512,
    cacheSize: 8_192,
    residentSize: 0,
    fetch: createFetch({
      [`http://example.org/${name}.hdt`]: readAsset(`${name}.hdt`),
      [`http://example.org/${name}.hdt.index.v1-1`]: readAsset(`${name}.hdt.index.v1-1`),
    }),
  }),
};

const cases = [ 'edge', 'single', 'synthetic', 'lists' ]
  .flatMap(name => Object.keys(modes).map(mode => <const> [ name, mode ]));

describe.each(cases)('HdtDocument compared to hdt-cpp for %s in %s mode', (name, mode) => {
  const expected = readExpected(name);
  let document: HdtDocument;

  beforeAll(async() => {
    document = await modes[mode](name);
  });

  afterAll(async() => {
    await document.close();
  });

  it('has the same dictionary', async() => {
    for (const [ role, id, value ] of expected.dictionary) {
      await document.dictionary.ensureIds([ id ], 1, role);
      expect(document.dictionary.idToString(id, role)).toBe(value);
      await expect(document.dictionary.stringToId(value, role)).resolves.toBe(id);
    }
  });

  it('has the same search results and counts', async() => {
    for (const [ s, p, o, offset, limit, count, exact, triples ] of expected.patterns) {
      const actual: number[] = [];
      for await (const batch of document.matchTripleIds(s, p, o, { offset, limit })) {
        for (let i = 0; i < batch.length; i++) {
          actual.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
        }
      }
      expect([ s, p, o, offset, limit, actual ]).toEqual([ s, p, o, offset, limit, triples ]);
      // Unlike hdt-cpp, which counts all triples of the subject, counts of a subject and object are exact
      const subjectObject = s > 0 && p === 0 && o > 0;
      const matches = subjectObject ? await countMatches(document, s, p, o) : count;
      expect(matches).toBeLessThanOrEqual(count);
      await expect(document.searcher.count(s, p, o)).resolves
        .toEqual({ count: matches, exact: subjectObject || exact });
    }
  });
});
