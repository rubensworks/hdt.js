import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../lib/HdtDocument';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, createFetch } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

describe('HdtDocument with batches of patterns', () => {
  const url = 'http://example.org/data.hdt';
  let files: Record<string, Uint8Array<ArrayBuffer>>;
  let local: HdtDocument;
  const p = DF.variable('p');
  const o = DF.variable('o');

  const remote = (options: Parameters<typeof HdtDocument.fromUrl>[1] = {}): Promise<HdtDocument> =>
    HdtDocument.fromUrl(url, {
      residentSize: 0,
      pageSize: 1_024,
      fetch: createFetch(files),
      ...options,
    });
  const patterns = (...subjects: number[]): RDF.Term[][] => subjects
    .map(i => [ DF.namedNode(`${EX}s${i}`), p, o, DF.defaultGraph() ]);
  const expected = (lookups: RDF.Term[][], options = {}): Promise<RDF.Bindings[][]> => Promise
    .all(lookups.map(([ subject, predicate, object, graph ]) => local
      .matchBindings(BF, subject, predicate, object, graph, options).toArray()));

  beforeAll(async() => {
    const quads: RDF.Quad[] = [];
    for (let i = 0; i < 2_000; i++) {
      quads.push(DF.quad(DF.namedNode(`${EX}s${i}`), DF.namedNode(`${EX}p${i % 3}`), DF.literal(`o${i % 500}`)));
      quads.push(DF.quad(DF.namedNode(`${EX}s${i}`), DF.namedNode(`${EX}q`), DF.namedNode(`${EX}s${(i * 7) % 2_000}`)));
    }
    files = { [url]: await collect(serializeHdt(quads)) };
    local = await HdtDocument.fromBuffer(files[url]);
  });

  describe('getBindingsBatch', () => {
    it('returns the bindings of each pattern of documents with synchronous lookups', async() => {
      const lookups = patterns(1, 2, 1, 5_000);
      const results = local.getBindingsBatch(BF, lookups);
      expect(Array.isArray(results)).toBe(true);
      expect(results).toEqual(await expected(lookups));
    });

    it('loads the data of the patterns of remote documents together, and then returns without waiting', async() => {
      const document = await remote();
      const lookups = patterns(1, 700, 1_500, 1_999, 5_000);
      const results = document.getBindingsBatch(BF, lookups);
      expect(results).toBeInstanceOf(Promise);
      await expect(results).resolves.toEqual(await expected(lookups));
      const again = document.getBindingsBatch(BF, lookups);
      expect(Array.isArray(again)).toBe(true);
      expect(again).toEqual(await expected(lookups));
    });

    it('passes the options to all patterns', async() => {
      const lookups = patterns(3, 4);
      const options = { unusedVariables: [ o ]};
      await expect((await remote()).getBindingsBatch(BF, lookups, options)).resolves
        .toEqual(await expected(lookups, options));
    });

    it('stops all lookups if one fails while loading', async() => {
      const document = await remote();
      const read = jest.spyOn((<any> document).source, 'read').mockRejectedValue(new Error('read failed'));
      await expect(document.getBindingsBatch(BF, patterns(5, 900))).rejects.toThrow('read failed');
      read.mockRestore();
      // Data that failed to load is loaded again
      await expect(document.getBindingsBatch(BF, patterns(5))).resolves.toEqual(await expected(patterns(5)));
    });

    it('stops all lookups if one fails at once', async() => {
      const document = await remote();
      const bindingsSteps = document.bindingsSteps.bind(document);
      const [ subject, predicate, object, graph ] = patterns(6)[0];
      const first = bindingsSteps(BF, subject, predicate, object, graph);
      const returned = jest.spyOn(first, 'return');
      jest.spyOn(document, 'bindingsSteps')
        .mockReturnValueOnce(first)
        .mockReturnValueOnce((function* () {
          yield* [];
          throw new Error('lookup failed');
        })());
      expect(() => document.getBindingsBatch(BF, patterns(6, 7))).toThrow('lookup failed');
      expect(returned).toHaveBeenCalledTimes(1);
    });
  });
});
