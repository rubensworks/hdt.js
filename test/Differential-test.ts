import { join } from 'node:path';
import type { IHdtDocumentOptions } from '../lib/HdtDocument';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { ASSETS, createFetch, readAsset, readExpected } from './util';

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
      for await (const batch of document.searchTripleIds(s, p, o, { offset, limit })) {
        for (let i = 0; i < batch.length; i++) {
          actual.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
        }
      }
      expect([ s, p, o, offset, limit, actual ]).toEqual([ s, p, o, offset, limit, triples ]);
      await expect(document.searcher.count(s, p, o)).resolves.toEqual({ count, exact });
    }
  });
});
