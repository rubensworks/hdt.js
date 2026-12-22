import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withCodSpeed } from '@codspeed/tinybench-plugin';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { Bench } from 'tinybench';
import { TermConverter } from '../lib/dictionary/TermConverter';
import type { IHdtDocumentOptions } from '../lib/HdtDocument';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';

/**
 * Benchmarks over the test assets, which are small, since CodSpeed simulates every executed instruction.
 *
 * CodSpeed invokes each benchmark a number of times before measuring one invocation,
 * so every invocation opens a new document, which includes cold caches and dictionary lookups.
 */
const ASSETS = join(__dirname, '..', 'test', 'assets');
const DF = new DataFactory();
const converter = new TermConverter(DF);
const bindingsFactory = <RDF.BindingsFactory> <unknown> {
  bindings: (entries: [RDF.Variable, RDF.Term][]) => entries,
};
const variables = [ DF.variable('s'), DF.variable('p'), DF.variable('o') ];

interface IExpected {
  dictionary: [number, number, string][];
  patterns: [number, number, number, number, number, number, boolean, number[]][];
}

const hdt = readFileSync(join(ASSETS, 'synthetic.hdt'));
const index = readFileSync(join(ASSETS, 'synthetic.hdt.index.v1-1'));
const expected = <IExpected> JSON.parse(readFileSync(join(ASSETS, 'synthetic.expected.json'), 'utf8'));

// Patterns of ids and terms, grouped by the shape of the pattern
const strings = new Map(expected.dictionary.map(([ role, id, value ]) => [ `${role} ${id}`, value ]));
const shapes = new Map<string, { ids: number[]; terms: RDF.Term[] }[]>();
for (const [ s, p, o ] of expected.patterns) {
  const ids = [ s, p, o ];
  const shape = ids.map((id, i) => id > 0 ? 'SPO'[i] : '?').join('');
  let patterns = shapes.get(shape);
  if (!patterns) {
    patterns = [];
    shapes.set(shape, patterns);
  }
  patterns.push({
    ids,
    terms: ids.map((id, role) => id > 0 ? converter.stringToTerm(strings.get(`${role} ${id}`)!) : variables[role]),
  });
}

function open(options: IHdtDocumentOptions = {}): Promise<HdtDocument> {
  return HdtDocument.fromBuffer(new Uint8Array(hdt), {
    index: new ByteSourceBuffer(new Uint8Array(index)),
    ...options,
  });
}

const bench = withCodSpeed(new Bench({
  // Only used when run outside of CodSpeed, to keep a local sanity run short
  iterations: 1,
  time: 0,
  warmup: false,
}));

bench.add('open', async() => {
  const document = await open();
  await document.getIndex();
});

bench.add('generate index', async() => {
  const document = await HdtDocument.fromBuffer(new Uint8Array(hdt), { index: false });
  await document.getIndex();
});

for (const [ shape, patterns ] of shapes) {
  bench.add(`ids ${shape}`, async() => {
    const document = await open();
    for (const { ids } of patterns) {
      for await (const batch of document.matchTripleIds(ids[0], ids[1], ids[2])) {
        // Consume
        batch.subjects.at(0);
      }
    }
  });

  bench.add(`quads ${shape}`, async() => {
    const document = await open();
    for (const { terms } of patterns) {
      for await (const quads of document.matchQuadBatches(terms[0], terms[1], terms[2])) {
        // Consume
        quads.at(0);
      }
    }
  });

  bench.add(`bindings ${shape}`, async() => {
    const document = await open();
    for (const { terms } of patterns) {
      for await (const bindings of document.matchBindingBatches(bindingsFactory, terms[0], terms[1], terms[2])) {
        // Consume
        bindings.at(0);
      }
    }
  });
}

bench.add('quads ??? from file with small pages', async() => {
  const document = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 1_024, cacheSize: 16_384 });
  for await (const quads of document.matchQuadBatches()) {
    // Consume
    quads.at(0);
  }
  await document.close();
});

bench.add('count', async() => {
  const document = await open();
  for (const patterns of shapes.values()) {
    for (const { terms } of patterns) {
      await document.countQuadsCardinality(terms[0], terms[1], terms[2]);
    }
  }
});

(async function() {
  await bench.run();
  // eslint-disable-next-line no-console
  console.table(bench.table());
// eslint-disable-next-line no-console
})().catch(console.error);
