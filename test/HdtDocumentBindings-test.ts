import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../lib/HdtDocument';
import { ASSETS, BF, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

async function collect(iterable: AsyncIterable<RDF.Bindings>): Promise<Record<string, string>[]> {
  const result: Record<string, string>[] = [];
  for await (const bindings of iterable) {
    result.push(Object.fromEntries(Object.entries(<Record<string, RDF.Term>> <unknown> bindings)
      .map(([ key, term ]) => [ key, `${term.termType}:${term.value}` ])));
  }
  return result;
}

describe('HdtDocument bindings', () => {
  let document: HdtDocument;
  const s = DF.variable('s');
  const p = DF.variable('p');
  const o = DF.variable('o');
  const x = DF.variable('x');

  beforeAll(async() => {
    document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
  });

  it('binds the variables of a pattern', async() => {
    await expect(collect(document.matchBindings(BF, s, DF.namedNode(`${EX}p1`), o))).resolves.toEqual([
      { s: 'BlankNode:b1', o: `NamedNode:${EX}s1` },
      { s: `NamedNode:${EX}o1`, o: `NamedNode:${EX}o1` },
      { s: `NamedNode:${EX}s1`, o: `NamedNode:${EX}o1` },
      { s: `NamedNode:${EX}s1`, o: 'Literal:plain' },
    ]);
  });

  it('does not bind wildcards', async() => {
    await expect(collect(document.matchBindings(BF, null, DF.namedNode(`${EX}p3`), o))).resolves.toEqual([
      { o: 'BlankNode:b1' },
      { o: 'Literal:x' },
    ]);
    await expect(collect(document.matchBindings(BF, DF.namedNode(`${EX}s2`)))).resolves.toEqual([{}, {}]);
  });

  it('binds all variables of all triples', async() => {
    const bindings = await collect(document.matchBindings(BF, s, p, o));
    expect(bindings).toHaveLength(12);
    expect(bindings[0]).toEqual({ s: 'BlankNode:b1', p: `NamedNode:${EX}p1`, o: `NamedNode:${EX}s1` });
  });

  it('binds repeated variables once if their terms are equal', async() => {
    await expect(collect(document.matchBindings(BF, x, DF.namedNode(`${EX}p1`), x)))
      .resolves.toEqual([{ x: `NamedNode:${EX}o1` }]);
    await expect(collect(document.matchBindings(BF, x, p, x))).resolves.toEqual([{ x: `NamedNode:${EX}o1`, p: `NamedNode:${EX}p1` }]);
    await expect(collect(document.matchBindings(BF, x, x, o))).resolves.toEqual([]);
    await expect(collect(document.matchBindings(BF, s, x, x))).resolves.toEqual([]);
    await expect(collect(document.matchBindings(BF, x, x, x))).resolves.toEqual([]);
  });

  it('applies offsets and limits', async() => {
    await expect(collect(document.matchBindings(BF, s, p, DF.literal('x'), undefined, { offset: 1, limit: 1 })))
      .resolves.toEqual([{ s: `NamedNode:${EX}s2`, p: `NamedNode:${EX}p2` }]);
    await expect(collect(document.matchBindings(BF, s, p, o, undefined, { offset: 10 }))).resolves.toHaveLength(2);
    await expect(collect(document.matchBindings(BF, x, p, x, undefined, { limit: 0 }))).resolves.toEqual([]);
  });

  it('produces batches', async() => {
    let count = 0;
    for await (const batch of document.matchBindingBatches(BF, s, p, o)) {
      count += batch.length;
    }
    expect(count).toBe(12);
  });

  it('produces the same terms as quads', async() => {
    const memory = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const paged = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64, cacheSize: 2_048 });
    const quads: Record<string, string>[] = [];
    for await (const quad of memory.match()) {
      quads.push({
        s: `${quad.subject.termType}:${quad.subject.value}`,
        p: `${quad.predicate.termType}:${quad.predicate.value}`,
        o: `${quad.object.termType}:${quad.object.value}`,
      });
    }
    await expect(collect(memory.matchBindings(BF, s, p, o))).resolves.toEqual(quads);
    await expect(collect(paged.matchBindings(BF, s, p, o))).resolves.toEqual(quads);
    await paged.close();
  });
});
