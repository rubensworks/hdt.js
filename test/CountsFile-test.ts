import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import type { QuadTermName } from '../lib/DistinctTerms';
import { HdtDocument } from '../lib/HdtDocument';
import { HdtUnion } from '../lib/HdtUnion';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { parseCountsFile, serializeCountsFile } from '../lib/structure/CountsFile';
import { parseRanksFile } from '../lib/structure/RankDirectory';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { TriplesSearcher } from '../lib/triples/TriplesSearcher';
import { crc32c } from '../lib/util/Crc';
import { runStepsSynchronously } from '../lib/util/Steps';
import { ASSETS, createFetch, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const [ p1, p2, p3 ] = [ 1, 2, 3 ].map(i => DF.namedNode(`${EX}p${i}`));
const ASSET_NAMES = [ 'edge', 'single', 'synthetic', 'lists', 'empty', 'writer' ];
const target = { size: 100, headerLength: 20, headerCrc: 1_234 };

async function indexSource(name: string): Promise<ByteSourceBuffer> {
  const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`));
  const chunks: Uint8Array[] = [];
  for await (const chunk of document.serializeIndex()) {
    chunks.push(chunk);
  }
  return new ByteSourceBuffer(new Uint8Array(Buffer.concat(chunks)));
}

async function countsOf(name: string): Promise<Uint8Array<ArrayBuffer>> {
  return (await HdtDocument.fromBuffer(readAsset(`${name}.hdt`))).serializeCounts();
}

/**
 * A file with a section added before its CRC.
 */
function withSection(bytes: Uint8Array, tag: number, content: Uint8Array): Uint8Array {
  const result = new Uint8Array(bytes.length + 5 + content.length);
  result.set(bytes.subarray(0, -4));
  const view = new DataView(result.buffer);
  result[bytes.length - 4] = tag;
  view.setUint32(bytes.length - 3, content.length, true);
  result.set(content, bytes.length + 1);
  view.setUint32(result.length - 4, crc32c(result, 0, result.length - 4), true);
  return result;
}

function count(
  document: { countDistinctTerms?: HdtDocument['countDistinctTerms'] },
  name: QuadTermName,
  predicate: RDF.Term,
): number {
  return document.countDistinctTerms!([ name ], [ undefined, predicate ]);
}

describe('Counts files', () => {
  describe('format', () => {
    it('serializes and parses counts', () => {
      const counts = { subjects: new Float64Array([ 3, 2 ]), objects: new Float64Array([ 5, 1 ]) };
      const bytes = serializeCountsFile({ target, numTriples: 7, counts });
      // The magic number, the file and predicate sections, and the CRC
      expect(bytes).toHaveLength(9 + 25 + 53 + 4);
      expect(new TextDecoder().decode(bytes.subarray(0, 8))).toBe('HDTCOUNT');
      expect(parseCountsFile(bytes)).toEqual({ target, numTriples: 7, counts });
    });

    it('skips sections it does not know', () => {
      const counts = { subjects: new Float64Array([ 3 ]), objects: new Float64Array([ 5 ]) };
      const bytes = withSection(serializeCountsFile({ target, numTriples: 7, counts }), 9, new Uint8Array(3));
      expect(parseCountsFile(bytes)).toEqual({ target, numTriples: 7, counts });
    });

    it('rejects files without file or predicates section, or with predicates of another length', () => {
      const counts = { subjects: new Float64Array([ 3 ]), objects: new Float64Array([ 5 ]) };
      const bytes = serializeCountsFile({ target, numTriples: 7, counts });
      // Only the magic number and the predicates section, of which the length is changed
      const predicates = bytes.subarray(9 + 25 + 5, -4);
      const withoutFile = withSection(new Uint8Array([ ...bytes.subarray(0, 9), 0, 0, 0, 0 ]), 2, predicates);
      expect(() => parseCountsFile(withoutFile)).toThrow('Invalid counts file');
      const withoutPredicates = new Uint8Array([ ...bytes.subarray(0, 9 + 25), 0, 0, 0, 0 ]);
      new DataView(withoutPredicates.buffer)
        .setUint32(withoutPredicates.length - 4, crc32c(withoutPredicates, 0, withoutPredicates.length - 4), true);
      expect(() => parseCountsFile(withoutPredicates)).toThrow('Invalid counts file');
      const short = withSection(withoutPredicates, 2, predicates.subarray(0, -8));
      expect(() => parseCountsFile(short)).toThrow('Invalid counts file');
    });

    it('rejects invalid and corrupt files', () => {
      const bytes = serializeCountsFile({
        target,
        numTriples: 1,
        counts: { subjects: new Float64Array(1), objects: new Float64Array(1) },
      });
      expect(() => parseCountsFile(bytes.subarray(0, 5))).toThrow('Invalid counts file');
      const otherMagic = new Uint8Array(bytes);
      otherMagic[0]++;
      expect(() => parseCountsFile(otherMagic)).toThrow('Invalid counts file');
      const corrupt = new Uint8Array(bytes);
      corrupt[20]++;
      expect(() => parseCountsFile(corrupt)).toThrow('Corrupt counts file');
    });
  });

  describe('of documents', () => {
    let directory: string;

    beforeEach(() => {
      directory = mkdtempSync(join(tmpdir(), 'hdt-counts-'));
    });

    afterEach(() => {
      rmSync(directory, { recursive: true, force: true });
    });

    it.each(ASSET_NAMES)('are the same however they are counted for %s', async(name) => {
      const hdt = readAsset(`${name}.hdt`);
      const generated = await HdtDocument.fromBuffer(hdt);
      const expected = await generated.serializeCounts();
      // Counted lazily from an index that is read
      const read = await HdtDocument.fromBuffer(hdt, { index: await indexSource(name) });
      await expect(read.serializeCounts()).resolves.toEqual(expected);
      // Counted while writing an index, also when sorting little at once
      const written = await HdtDocument.fromBuffer(hdt, { generateIndex: false });
      await written.generateIndexFile(join(directory, 'index'), { memoryBudget: 100 });
      await expect(written.serializeCounts()).resolves.toEqual(expected);
      // Read from a counts file
      const counts = await HdtDocument.fromBuffer(hdt, {
        index: false,
        generateIndex: false,
        counts: new ByteSourceBuffer(expected),
      });
      await expect(counts.serializeCounts()).resolves.toEqual(expected);

      const { numTriples, counts: { subjects, objects }} = parseCountsFile(expected);
      expect(numTriples).toBe(generated.triples.numTriples);
      expect(subjects).toHaveLength(generated.dictionary.numPredicates);
      for (let id = 1; id <= generated.dictionary.numPredicates; id++) {
        const predicate = DF.namedNode(generated.dictionary.predicates.extract(id));
        expect(subjects[id - 1]).toBe(count(read, 'subject', predicate));
        expect(objects[id - 1]).toBe(count(read, 'object', predicate));
        expect(count(counts, 'object', predicate)).toBe(objects[id - 1]);
      }
    });

    it('have the distinct subjects and objects of each predicate', async() => {
      const { counts } = parseCountsFile(await countsOf('edge'));
      expect([ ...counts.subjects ]).toEqual([ 3, 2, 1 ]);
      expect([ ...counts.objects ]).toEqual([ 3, 6, 2 ]);
    });

    it('are used instead of counting', async() => {
      const spy = jest.spyOn(<any> TriplesSearcher.prototype, 'countObjectsOfPredicateSteps');
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: await indexSource('edge'),
        counts: new ByteSourceBuffer(await countsOf('edge')),
      });
      expect(count(document, 'object', p2)).toBe(6);
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it('give the counts of documents without index', async() => {
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: false,
        generateIndex: false,
        counts: new ByteSourceBuffer(await countsOf('edge')),
      });
      expect(document.features.indexDistinctSubjectCounts).toBe(true);
      expect(document.features.indexDistinctObjectCounts).toBe(true);
      expect(count(document, 'subject', p1)).toBe(3);
      expect(count(document, 'object', p3)).toBe(2);
      // Deletions would make them inexact
      const view = document.withDeletions(await TripleDeletions.create(document.triples, [ 0 ]));
      expect(view.features.indexDistinctObjectCounts).toBe(false);
      await expect(document.getIndex()).resolves.toBeUndefined();
    });

    it('count predicates that are not in the triples as 0', async() => {
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        counts: new ByteSourceBuffer(await countsOf('edge')),
      });
      expect(runStepsSynchronously(document.searcher.countPredicateSubjectsSteps(4))).toBe(0);
      expect(runStepsSynchronously(document.searcher.countPredicateObjectsSteps(4))).toBe(0);
      const generated = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
      expect(runStepsSynchronously(generated.searcher.countPredicateObjectsSteps(4))).toBe(0);
      const read = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index: await indexSource('edge') });
      expect(runStepsSynchronously(read.searcher.countPredicateObjectsSteps(4))).toBe(0);
      const index = (await generated.getIndex())!;
      // Predicates of the dictionary that no triple uses
      expect(index.generatedCounts(5).subjects).toEqual(new Float64Array([ 3, 2, 1, 0, 0 ]));
    });

    it.each([
      [ 'of another file', async() => countsOf('synthetic') ],
      [ 'that are corrupt', async() => (await countsOf('edge')).fill(0, 20, 30) ],
      [ 'of other predicates', async() => serializeCountsFile({
        ...parseCountsFile(await countsOf('edge')),
        counts: { subjects: new Float64Array(2), objects: new Float64Array(2) },
      }) ],
      [ 'of other triples', async() => serializeCountsFile({
        ...parseCountsFile(await countsOf('edge')),
        numTriples: 13,
      }) ],
    ])('ignore counts files %s', async(_, bytes) => {
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: false,
        generateIndex: false,
        counts: new ByteSourceBuffer(await bytes()),
        // Without it, corrupt files fail opening
        onWarning: () => {},
      });
      expect(document.features.indexDistinctObjectCounts).toBe(false);
      await expect(document.serializeCounts()).rejects.toThrow('No index is available, and generating one is disabled');
    });

    it('store the counts file of an index that is generated', async() => {
      let stored: Uint8Array | undefined;
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        async storeCounts(bytes) {
          stored = bytes;
        },
      });
      await document.getIndex();
      // No index was stored
      await expect(document.indexStored()).resolves.toBe(false);
      expect(stored).toEqual(await document.serializeCounts());
    });

    it('ignore failures to store counts files', async() => {
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        async storeIndex(chunks) {
          for await (const chunk of chunks) {
            expect(chunk).toBeDefined();
          }
        },
        storeCounts: () => Promise.reject(new Error('failure')),
      });
      await document.getIndex();
      await expect(document.indexStored()).resolves.toBe(true);
    });

    it('are read next to local files, unless disabled', async() => {
      const path = join(directory, 'edge.hdt');
      copyFileSync(join(ASSETS, 'edge.hdt'), path);
      copyFileSync(join(ASSETS, 'edge.hdt.index.v1-1'), `${path}.index.v1-1`);
      writeFileSync(`${path}.counts`, await countsOf('edge'));
      const spy = jest.spyOn(<any> TriplesSearcher.prototype, 'countObjectsOfPredicateSteps');
      for (const loadIntoMemory of [ false, true ]) {
        const document = await HdtDocument.fromFile(path, { loadIntoMemory });
        expect(count(document, 'object', p2)).toBe(6);
        await document.close();
      }
      expect(spy).not.toHaveBeenCalled();
      const document = await HdtDocument.fromFile(path, { counts: false });
      expect(count(document, 'object', p2)).toBe(6);
      expect(spy).toHaveBeenCalledTimes(1);
      await document.close();
      spy.mockRestore();
    });
  });

  describe('over HTTP', () => {
    const url = 'http://example.org/edge.hdt';
    let files: Record<string, Uint8Array<ArrayBuffer>>;

    beforeEach(async() => {
      files = { [url]: readAsset('edge.hdt'), [`${url}.counts`]: await countsOf('edge') };
    });

    it('give the distinct subjects and objects of predicates', async() => {
      const document = await HdtDocument.fromUrl(url, { fetch: createFetch(files) });
      expect(document.synchronous).toBe(false);
      expect(document.features.indexDistinctTerms).toBe(false);
      expect(document.features.indexDistinctSubjectCounts).toBe(true);
      expect(document.features.indexDistinctObjectCounts).toBe(true);
      expect(document.matchDistinctTerms).toBeUndefined();
      // As Comunica counts the objects of a predicate
      expect(document.countDistinctTerms!(
        [ 'graph', 'predicate', 'object' ],
        [ undefined, p2, undefined, DF.defaultGraph() ],
      )).toBe(6);
      expect(document.countDistinctTerms!([ 'object' ], [ DF.variable('s'), p2, DF.variable('o'), DF.variable('g') ]))
        .toBe(6);
      expect(count(document, 'subject', p1)).toBe(3);
      expect(count(document, 'object', DF.namedNode(`${EX}other`))).toBe(0);
      expect(count(document, 'object', DF.literal('p1'))).toBe(0);
      expect(count(document, 'object', DF.defaultGraph())).toBe(0);
      expect(document.countDistinctTerms!([ 'object' ], [ undefined, p2, undefined, DF.namedNode(`${EX}g`) ])).toBe(0);
      await document.close();
    });

    it.each(<[QuadTermName[], (RDF.Term | undefined)[] | undefined][]> [
      [[ 'subject', 'object' ], [ undefined, p1 ]],
      [[ 'predicate' ], [ undefined, p1 ]],
      [[ 'object' ], [ DF.namedNode(`${EX}s1`), p1 ]],
      [[ 'subject' ], [ undefined, p1, DF.namedNode(`${EX}o1`) ]],
      [[ 'object' ], [ undefined, DF.variable('p') ]],
      [[ 'object' ], undefined ],
    ])('only count the subjects or objects of a predicate, not %j of %j', async(termNames, filters) => {
      const document = await HdtDocument.fromUrl(url, { fetch: createFetch(files) });
      expect(() => document.countDistinctTerms!(termNames, filters))
        .toThrow('Documents that are not synchronous can only count the distinct subjects or objects of a predicate');
      await document.close();
    });

    it('are not used for views with deletions', async() => {
      const document = await HdtDocument.fromUrl(url, { fetch: createFetch(files) });
      const view = document.withDeletions(await TripleDeletions.create(document.triples, [ 0 ]));
      expect(view.features.indexDistinctObjectCounts).toBe(false);
      expect(view.countDistinctTerms).toBeUndefined();
      await document.close();
    });

    it.each([
      [ 'disabled', { counts: <const> false }, true ],
      [ 'missing', {}, false ],
      [ 'too many predicates to look up', { residentSize: 1 }, true ],
    ])('are not used if they are %s', async(_, options, hasCounts) => {
      const fetch = createFetch(hasCounts ? files : { [url]: files[url] });
      const document = await HdtDocument.fromUrl(url, { fetch, ...options });
      expect(document.features.indexDistinctObjectCounts).toBe(false);
      expect(document.countDistinctTerms).toBeUndefined();
      expect(fetch.requests.some(request => request.url.endsWith('.counts')))
        .toBe((<{ counts?: false }> options).counts !== false);
      await document.close();
    });

    it('are used by unions of a single document', async() => {
      const document = await HdtDocument.fromUrl(url, { fetch: createFetch(files) });
      const union = new HdtUnion([ document ]);
      expect(union.features.indexDistinctObjectCounts).toBe(true);
      expect(count(union, 'object', p2)).toBe(6);
      expect(new HdtUnion([ document, document ]).countDistinctTerms).toBeUndefined();
      await document.close();
    });

    it('make ranks files read the predicates when opening', async() => {
      const hdt = readAsset('edge.hdt');
      const without = parseRanksFile(await (await HdtDocument.fromBuffer(hdt)).serializeRanks()).openRanges!;
      const document = await HdtDocument.fromBuffer(hdt, { counts: new ByteSourceBuffer(files[`${url}.counts`]) });
      const withCounts = parseRanksFile(await document.serializeRanks()).openRanges!;
      const length = (ranges: { start: number; end: number }[]): number =>
        ranges.reduce((sum, { start, end }) => sum + end - start, 0);
      expect(length(withCounts)).toBeGreaterThan(length(without));
    });
  });
});
