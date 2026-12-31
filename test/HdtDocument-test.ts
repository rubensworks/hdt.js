import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TripleComponentRole } from '../lib/dictionary/FourSectionDictionary';
import { HdtDocument, OptionalByteSource, OptionalSourceMissingError } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { ByteSourceFile } from '../lib/io/ByteSourceFile';
import type { IByteSource } from '../lib/io/IByteSource';
import type { PageCache } from '../lib/io/PageCache';
import { HdtFormatError } from '../lib/util/HdtFormatError';
import { ASSETS, createControlInformation, createFetch, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const XSD = 'http://www.w3.org/2001/XMLSchema#';

async function collect(iterable: AsyncIterable<RDF.Quad> | Iterable<RDF.Quad>): Promise<string[]> {
  const result: string[] = [];
  for await (const quad of iterable) {
    result.push(`${quad.subject.value} ${quad.predicate.value} ${quad.object.termType}:${quad.object.value}`);
  }
  return result;
}

describe('HdtDocument', () => {
  describe('opening', () => {
    it('throws on invalid page sizes', async() => {
      await expect(HdtDocument.fromBuffer(readAsset('edge.hdt'), { pageSize: 12 }))
        .rejects.toThrow('The page size must be a positive multiple of 8, got 12');
      await expect(HdtDocument.fromBuffer(readAsset('edge.hdt'), { pageSize: 0 }))
        .rejects.toThrow('The page size must be a positive multiple of 8, got 0');
    });

    it('throws on unsupported containers', async() => {
      await expect(HdtDocument.fromBuffer(createControlInformation(1, '<other>', '')))
        .rejects.toThrow('Unsupported HDT container format <other>');
      await expect(HdtDocument.fromBuffer(createControlInformation(2, '<http://purl.org/HDT/hdt#HDTv1>', '')))
        .rejects.toThrow('Unsupported HDT container format');
    });

    it('throws on unsupported headers', async() => {
      const data = new Uint8Array([
        ...createControlInformation(1, '<http://purl.org/HDT/hdt#HDTv1>', ''),
        ...createControlInformation(2, 'other', 'length=0;'),
      ]);
      await expect(HdtDocument.fromBuffer(data)).rejects.toThrow('Unsupported HDT header format other');
    });

    it('reads the header', async() => {
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
      expect(document.header).toContain('<http://purl.org/HDT/hdt#triplesnumTriples> "12"');
    });

    it('accepts empty headers', async() => {
      const data = new Uint8Array([
        ...createControlInformation(1, '<http://purl.org/HDT/hdt#HDTv1>', ''),
        ...createControlInformation(2, 'ntriples', 'length=0;'),
        ...createControlInformation(3, '<other>', ''),
      ]);
      await expect(HdtDocument.fromBuffer(data)).rejects.toThrow('Unsupported HDT dictionary format <other>');
    });

    it('finds index files next to files', async() => {
      const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
      copyFileSync(join(ASSETS, 'edge.hdt'), join(directory, 'edge.hdt'));
      const generated = await HdtDocument.fromFile(join(directory, 'edge.hdt'), { generateIndex: false });
      await expect(generated.getIndex()).resolves.toBeUndefined();
      await generated.close();

      copyFileSync(join(ASSETS, 'edge.hdt.index.v1-1'), join(directory, 'edge.hdt.index'));
      for (const loadIntoMemory of [ false, true ]) {
        const document = await HdtDocument
          .fromFile(join(directory, 'edge.hdt'), { generateIndex: false, loadIntoMemory });
        await expect(document.getIndex()).resolves.toBeDefined();
        await document.close();
      }
    });

    it('discovers indexes over HTTP', async() => {
      const fetch = createFetch({
        'http://example.org/edge.hdt': readAsset('edge.hdt'),
        'http://example.org/edge.hdt.index.v1-1': readAsset('edge.hdt.index.v1-1'),
      });
      const document = await HdtDocument.fromUrl('http://example.org/edge.hdt', { fetch, generateIndex: false });
      await expect(document.getIndex()).resolves.toBeDefined();
      expect(fetch.requests.some(request => request.url.endsWith('.index.v1-1'))).toBe(true);
    });

    it('discovers files next to URLs with a query string', async() => {
      const fetch = createFetch({
        'http://example.org/edge.hdt?v=1': readAsset('edge.hdt'),
        'http://example.org/edge.hdt.index.v1-1?v=1': readAsset('edge.hdt.index.v1-1'),
      });
      const document = await HdtDocument.fromUrl('http://example.org/edge.hdt?v=1', { fetch, generateIndex: false });
      await expect(collect(document.match(null, null, DF.namedNode(`${EX}s1`))))
        .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
      expect(new Set(fetch.requests.map(request => request.url))).toEqual(new Set([
        'http://example.org/edge.hdt?v=1',
        'http://example.org/edge.hdt.ranks?v=1',
        'http://example.org/edge.hdt.index.v1-1.ranks?v=1',
        'http://example.org/edge.hdt.counts?v=1',
        'http://example.org/edge.hdt.index.v1-1?v=1',
      ]));
    });

    it('opens with default options', async() => {
      const fetch = createFetch({ 'http://example.org/edge.hdt': readAsset('edge.hdt') });
      const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(fetch);
      const documents = [
        await HdtDocument.fromUrl('http://example.org/edge.hdt'),
        await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ])),
        await HdtDocument.fromSource(new ByteSourceBuffer(readAsset('edge.hdt'))),
      ];
      for (const document of documents) {
        let count = 0;
        for await (const batch of document.matchTripleIds(0, 0, 0)) {
          count += batch.length;
        }
        expect(count).toBe(12);
      }
      spy.mockRestore();
    });

    it('generates indexes over HTTP if they do not exist', async() => {
      const fetch = createFetch({ 'http://example.org/edge.hdt': readAsset('edge.hdt') });
      const document = await HdtDocument.fromUrl('http://example.org/edge.hdt', { fetch });
      await expect(document.getIndex()).resolves.toBeDefined();
      await expect(collect(document.match(null, null, DF.namedNode(`${EX}s1`))))
        .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
    });

    it('does not read indexes if disabled', async() => {
      const fetch = createFetch({ 'http://example.org/edge.hdt': readAsset('edge.hdt') });
      const document = await HdtDocument.fromUrl('http://example.org/edge.hdt', {
        fetch,
        index: false,
        generateIndex: false,
      });
      await expect(document.getIndex()).resolves.toBeUndefined();
      expect(fetch.requests.some(request => request.url.endsWith('.index.v1-1'))).toBe(false);
    });

    it('does not use invalid indexes, and warns about them', async() => {
      const onWarning = jest.fn();
      const warning = 'The index is invalid, so it is not used (Invalid HDT index: has 1 triples instead of 12)';
      // Synchronous documents load their index when opened, and generate one when needed instead
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: new ByteSourceBuffer(readAsset('single.hdt.index.v1-1')),
        onWarning,
      });
      expect(onWarning).toHaveBeenCalledWith(warning);
      await expect(collect(document.match(null, null, DF.namedNode(`${EX}s1`))))
        .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
      const blob = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), {
        index: new ByteSourceBuffer(readAsset('single.hdt.index.v1-1')),
        generateIndex: false,
        onWarning,
      });
      await expect(blob.getIndex()).resolves.toBeUndefined();
      expect(onWarning.mock.calls).toEqual([[ warning ], [ warning ]]);
    });

    it('does not use truncated or corrupt indexes', async() => {
      const index = readAsset('edge.hdt.index.v1-1');
      for (const [ bytes, reason ] of <[Uint8Array, RegExp][]> [
        [ index.subarray(0, -6), /\(Invalid HDT index: the file is truncated\)$/u ],
        [ index.subarray(0, 40), /\(.+\)$/u ],
        [ new Uint8Array(0), /\(Unexpected end of data\)$/u ],
        [ new Uint8Array(10), /\(Invalid HDT control information: missing \$HDT cookie\)$/u ],
      ]) {
        const onWarning = jest.fn();
        const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
          index: new ByteSourceBuffer(bytes),
          onWarning,
        });
        expect(onWarning).toHaveBeenCalledTimes(1);
        const [ warning ] = <[string]> onWarning.mock.calls[0];
        expect(warning.startsWith('The index is invalid, so it is not used (')).toBe(true);
        expect(warning).toMatch(reason);
        await expect(collect(document.match(null, null, DF.namedNode(`${EX}s1`))))
          .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
      }
      // The CRC at the end is not checked
      const onWarning = jest.fn();
      const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: new ByteSourceBuffer(index.subarray(0, -4)),
        onWarning,
      });
      expect(onWarning).not.toHaveBeenCalled();
      await expect(document.getIndex()).resolves.toBeDefined();
    });

    it('throws errors of reading indexes', async() => {
      const index: IByteSource = {
        getSize: async() => 100,
        read: async() => {
          throw new Error('Read failure');
        },
        close: async() => {},
        inMemory: false,
      };
      const document = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), { index });
      await expect(document.getIndex()).rejects.toThrow('Read failure');
    });

    it('warns about counts files that are invalid or can not be read', async() => {
      const onWarning = jest.fn();
      const counts: IByteSource = {
        getSize: async() => 100,
        read: async() => {
          throw new Error('Read failure');
        },
        close: async() => {},
        inMemory: false,
      };
      await HdtDocument.fromBuffer(readAsset('edge.hdt'), { counts, onWarning });
      await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        counts: new ByteSourceBuffer(new Uint8Array(4)),
        onWarning,
      });
      expect(onWarning.mock.calls).toEqual([
        [ 'The counts file can not be read, so it is not used (Read failure)' ],
        [ 'The counts file is invalid, so it is not used (Invalid counts file)' ],
      ]);
    });

    it('throws instead of warning without onWarning', async() => {
      const reasonOf = async(opening: Promise<unknown>): Promise<[ Error, unknown ]> => {
        const error = <Error> await opening.then(() => undefined, (caught: unknown) => caught);
        return [ error, (<Error>error.cause).message ];
      };
      // Synchronous documents load their index when opened
      const [ index, indexReason ] = await reasonOf(HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        index: new ByteSourceBuffer(readAsset('single.hdt.index.v1-1')),
      }));
      expect(index).toBeInstanceOf(HdtFormatError);
      expect(index.message).toBe('The index is invalid (Invalid HDT index: has 1 triples instead of 12); ' +
        'pass onWarning to continue without it');
      expect(indexReason).toBe('Invalid HDT index: has 1 triples instead of 12');
      const blob = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), {
        index: new ByteSourceBuffer(readAsset('single.hdt.index.v1-1')),
      });
      await expect(blob.getIndex()).rejects.toThrow(index.message);

      const [ invalid ] = await reasonOf(HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        counts: new ByteSourceBuffer(new Uint8Array(4)),
      }));
      expect(invalid).toBeInstanceOf(HdtFormatError);
      expect(invalid.message)
        .toBe('The counts file is invalid (Invalid counts file); pass onWarning to continue without it');

      const [ unreadable, unreadableReason ] = await reasonOf(HdtDocument.fromBuffer(readAsset('edge.hdt'), {
        counts: {
          getSize: async() => 100,
          read: async() => {
            throw new Error('Read failure');
          },
          close: async() => {},
          inMemory: false,
        },
      }));
      expect(unreadable).not.toBeInstanceOf(HdtFormatError);
      expect(unreadable.message)
        .toBe('The counts file can not be read (Read failure); pass onWarning to continue without it');
      expect(unreadableReason).toBe('Read failure');
    });

    it('throws errors with the location of the HDT file without onWarning', async() => {
      const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
      const path = join(directory, 'edge.hdt');
      copyFileSync(join(ASSETS, 'edge.hdt'), path);
      writeFileSync(`${path}.counts`, 'corrupt');
      await expect(HdtDocument.fromFile(path)).rejects
        .toThrow(`${path}: The counts file is invalid (Invalid counts file); pass onWarning to continue without it`);
      rmSync(directory, { recursive: true });

      const url = 'http://example.org/edge.hdt';
      const fetch = createFetch({ [url]: readAsset('edge.hdt'), [`${url}.counts`]: new Uint8Array(8) });
      await expect(HdtDocument.fromUrl(url, { fetch })).rejects
        .toThrow(`${url}: The counts file is invalid (Invalid counts file); pass onWarning to continue without it`);
    });

    it('prefixes warnings with the location of the HDT file', async() => {
      const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
      const path = join(directory, 'edge.hdt');
      copyFileSync(join(ASSETS, 'edge.hdt'), path);
      writeFileSync(`${path}.index.v1-1`, readAsset('single.hdt.index.v1-1'));
      writeFileSync(`${path}.counts`, 'corrupt');
      const onWarning = jest.fn();
      const document = await HdtDocument.fromFile(path, { onWarning });
      await expect(collect(document.match(null, null, DF.namedNode(`${EX}s1`))))
        .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
      await document.close();
      expect(onWarning.mock.calls).toEqual([
        [ `${path}: The counts file is invalid, so it is not used (Invalid counts file)` ],
        [ `${path}: The index is invalid, so it is not used (Invalid HDT index: has 1 triples instead of 12)` ],
      ]);
      // The invalid index is not overwritten
      expect(readFileSync(`${path}.index.v1-1`)).toEqual(Buffer.from(readAsset('single.hdt.index.v1-1')));
      rmSync(directory, { recursive: true });

      const url = 'http://example.org/edge.hdt';
      const fetch = createFetch({
        [url]: readAsset('edge.hdt'),
        [`${url}.index.v1-1`]: readAsset('single.hdt.index.v1-1'),
        [`${url}.ranks`]: new Uint8Array(8),
        [`${url}.counts`]: new Uint8Array(8),
      });
      const remote = await HdtDocument.fromUrl(url, { fetch, onWarning });
      await expect(collect(remote.match(null, null, DF.namedNode(`${EX}s1`))))
        .resolves.toEqual([ `b1 ${EX}p1 NamedNode:${EX}s1` ]);
      expect(onWarning.mock.calls.slice(2).map(([ message ]) => (<string> message).replace(/ \(.*\)$/u, '')).sort())
        .toEqual([
          `${url}: The counts file is invalid, so it is not used`,
          `${url}: The index is invalid, so it is not used`,
          `${url}: The ranks file is invalid, so it is not used`,
        ]);
    });
  });

  describe('querying', () => {
    let document: HdtDocument;

    beforeAll(async() => {
      document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    });

    it('converts terms to ids', async() => {
      await expect(document.termToIds(undefined, TripleComponentRole.subject)).resolves.toBeUndefined();
      await expect(document.termToIds(DF.variable('v'), TripleComponentRole.subject)).resolves.toBeUndefined();
      await expect(document.termToIds(DF.namedNode(`${EX}x`), TripleComponentRole.subject)).resolves.toEqual([]);
      await expect(document.termToIds(DF.namedNode(`${EX}s2`), TripleComponentRole.subject)).resolves.toEqual([ 4 ]);
      await expect(document.termToIds(DF.literal('x'), TripleComponentRole.object)).resolves.toHaveLength(2);
    });

    it('searches all triples', async() => {
      const quads = await collect(document.match());
      expect(quads).toHaveLength(12);
      expect(quads[0]).toBe(`b1 ${EX}p1 NamedNode:${EX}s1`);
      await expect(document.countQuadsCardinality()).resolves.toEqual({ type: 'exact', value: 12 });
    });

    it('produces RDF/JS quads', async() => {
      const quads: RDF.Quad[] = [];
      for await (const quad of document.match(DF.namedNode(`${EX}s1`), DF.namedNode(`${EX}p2`))) {
        quads.push(quad);
      }
      expect(quads.map(quad => quad.object)).toEqual([
        DF.literal('1', DF.namedNode(`${XSD}integer`)),
        DF.literal('esc "q" \\ \n nl é 😀'),
        DF.literal('hallo', 'nl-BE'),
        DF.literal('hello', 'en'),
      ]);
      expect(quads[0].graph).toEqual(DF.defaultGraph());
    });

    it('counts the triples of a subject and object exactly', async() => {
      await expect(document.countQuadsCardinality(DF.namedNode(`${EX}s1`), null, DF.literal('hello', 'en')))
        .resolves.toEqual({ type: 'exact', value: 1 });
      await expect(document.countQuadsCardinality(DF.namedNode(`${EX}s2`), null, DF.literal('x')))
        .resolves.toEqual({ type: 'exact', value: 2 });
      await expect(document.countQuadsCardinality(DF.namedNode(`${EX}s1`), null, DF.literal('x')))
        .resolves.toEqual({ type: 'exact', value: 0 });
    });

    it('finds literals with any language tag casing', async() => {
      await expect(collect(document.match(null, null, DF.literal('hallo', 'nl-be'))))
        .resolves.toEqual([ `${EX}s1 ${EX}p2 Literal:hallo` ]);
    });

    it('finds both forms of string literals', async() => {
      await expect(collect(document.match(null, null, DF.literal('x')))).resolves.toEqual([
        `${EX}s2 ${EX}p2 Literal:x`,
        `${EX}s2 ${EX}p2 Literal:x`,
        `${EX}o1 ${EX}p3 Literal:x`,
      ]);
      await expect(document.countQuadsCardinality(null, null, DF.literal('x')))
        .resolves.toEqual({ type: 'exact', value: 3 });
    });

    it('applies offsets and limits over multiple forms of terms', async() => {
      await expect(collect(document.match(null, null, DF.literal('x'), undefined, { offset: 1, limit: 1 })))
        .resolves.toEqual([ `${EX}s2 ${EX}p2 Literal:x` ]);
      await expect(collect(document.match(null, null, DF.literal('x'), undefined, { offset: 2 })))
        .resolves.toEqual([ `${EX}o1 ${EX}p3 Literal:x` ]);
      await expect(collect(document.match(null, null, DF.literal('x'), undefined, { limit: 2 })))
        .resolves.toHaveLength(2);
    });

    it('applies offsets and limits', async() => {
      await expect(collect(document.match(DF.namedNode(`${EX}s1`), null, null, undefined, { offset: 1, limit: 2 })))
        .resolves.toEqual([ `${EX}s1 ${EX}p1 Literal:plain`, `${EX}s1 ${EX}p2 Literal:1` ]);
    });

    it('produces nothing for unknown terms', async() => {
      await expect(collect(document.match(DF.namedNode(`${EX}x`)))).resolves.toEqual([]);
      await expect(document.countQuadsCardinality(DF.namedNode(`${EX}x`))).resolves.toEqual({ type: 'exact', value: 0 });
    });

    it('filters repeated variables', async() => {
      const x = DF.variable('x');
      await expect(collect(document.match(x, null, x))).resolves.toEqual([ `${EX}o1 ${EX}p1 NamedNode:${EX}o1` ]);
      await expect(collect(document.match(x, x, null))).resolves.toEqual([]);
      await expect(collect(document.match(null, x, x))).resolves.toEqual([]);
      await expect(collect(document.match(x, null, x, undefined, { offset: 1 }))).resolves.toEqual([]);
      await expect(document.countQuadsCardinality(x, null, x)).resolves.toEqual({ type: 'estimate', value: 12 });
      await expect(document.countQuadsCardinality(x, DF.variable('y'), DF.variable('z')))
        .resolves.toEqual({ type: 'exact', value: 12 });
    });

    it('materializes batches of ids', async() => {
      const quads = await document.materialize({
        subjects: new Float64Array([ 4 ]),
        predicates: new Float64Array([ 2 ]),
        objects: new Float64Array([ 4 ]),
        length: 1,
      });
      expect(quads).toHaveLength(1);
      expect(quads[0].subject).toEqual(DF.namedNode(`${EX}s2`));
    });

    it('produces batches of quads', async() => {
      const batches: RDF.Quad[][] = [];
      for await (const batch of document.matchQuadBatches()) {
        batches.push(batch);
      }
      expect(batches.flat()).toHaveLength(12);
    });
  });

  it('shares a cache between documents of local files', async() => {
    const cacheOf = (document: HdtDocument): PageCache => (<any> document).cache;
    const shared = new ByteSourceFile(join(ASSETS, 'edge.hdt')).sharedCache;
    const before = shared.size;
    const first = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64 });
    const second = await HdtDocument.fromFile(join(ASSETS, 'edge.hdt'), { pageSize: 64 });
    const own = await HdtDocument.fromFile(join(ASSETS, 'edge.hdt'), { pageSize: 64, cacheSize: 4_096 });
    expect(cacheOf(first)).not.toBe(cacheOf(second));
    expect(cacheOf(first).maxBytes).toBe(shared.maxBytes);
    expect(cacheOf(own).maxBytes).toBe(4_096);
    await collect(first.match());
    const opened = shared.size;
    expect(opened).toBeGreaterThan(before);
    // Closing a document drops its pages, and not those of the others
    await second.close();
    expect(shared.size).toBeLessThan(opened);
    expect(shared.size).toBeGreaterThan(before);
    await first.close();
    expect(shared.size).toBe(before);
    await own.close();
  });

  it('drops the shared pages of local files that can not be opened', async() => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
    const path = join(directory, 'invalid.hdt');
    writeFileSync(path, new Uint8Array(1_000).fill(7));
    const shared = new ByteSourceFile(path).sharedCache;
    const before = shared.size;
    await expect(HdtDocument.fromFile(path, { index: false, ranks: false, counts: false }))
      .rejects.toThrow('missing $HDT cookie');
    expect(shared.size).toBe(before);
    rmSync(directory, { recursive: true });
  });

  it('converts terms to ids with lazily loaded data', async() => {
    const paged = await HdtDocument.fromFile(join(ASSETS, 'edge.hdt'), { pageSize: 64, syncReads: false });
    await expect(paged.termToIds(DF.namedNode(`${EX}s2`), TripleComponentRole.subject)).resolves.toEqual([ 4 ]);
    await paged.close();
  });

  it('produces the same quads with lazily loaded data', async() => {
    const memory = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const paged = await HdtDocument
      .fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64, cacheSize: 2_048, batchSize: 50 });
    const expected = await collect(memory.match());
    expect(expected.length).toBeGreaterThan(1_000);
    await expect(collect(paged.match())).resolves.toEqual(expected);
    // Again, with cached terms
    await expect(collect(paged.match())).resolves.toEqual(expected);
    await paged.close();
  });

  it('produces batches of quads with data that is loaded asynchronously', async() => {
    const memory = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const paged = await HdtDocument
      .fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64, cacheSize: 2_048, batchSize: 50, syncReads: false });
    const batches: RDF.Quad[][] = [];
    for await (const batch of paged.matchQuadBatches()) {
      batches.push(batch);
    }
    expect(batches.length).toBeGreaterThan(1);
    await expect(collect(batches.flat())).resolves.toEqual(await collect(memory.match()));
    await paged.close();
  });

  it('decodes the terms of data that loads synchronously in one pass', async() => {
    const memory = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const paged = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64, cacheSize: 2_048 });
    const collectCached = jest.spyOn(<any> paged, 'collectCachedTerms');
    const quads: RDF.Quad[] = [];
    for await (const batch of paged.matchQuadBatches()) {
      quads.push(...batch);
    }
    await expect(collect(quads)).resolves.toEqual(await collect(memory.match()));
    expect(collectCached).not.toHaveBeenCalled();
    // Consecutive triples of a subject share its term
    const index = quads.findIndex((quad, i) => i > 0 && quad.subject.equals(quads[i - 1].subject));
    expect(quads[index].subject).toBe(quads[index - 1].subject);
    await paged.close();
  });
});

describe('OptionalByteSource', () => {
  it('delegates to the source', async() => {
    const source = new OptionalByteSource(new ByteSourceBuffer(new Uint8Array([ 1, 2, 3 ])));
    expect(source.inMemory).toBe(true);
    await expect(source.getSize()).resolves.toBe(3);
    await expect(source.read(1, 1)).resolves.toEqual(new Uint8Array([ 2 ]));
    await source.close();
  });

  it('throws a missing error if the size can not be determined', async() => {
    const source = new OptionalByteSource(<IByteSource> <unknown> {
      getSize: async() => {
        throw new Error('missing');
      },
    });
    await expect(source.getSize()).rejects.toThrow(OptionalSourceMissingError);
  });
});
