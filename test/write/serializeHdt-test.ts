import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import type * as RDF from '@rdfjs/types';
import { ArrayIterator } from 'asynciterator';
import { DataFactory } from 'rdf-data-factory';
import { parseControlInformation } from '../../lib/format/ControlInformation';
import { HdtDocument } from '../../lib/HdtDocument';
import type { QuadSource } from '../../lib/write/buildHdt';
import { serializeHdt, serializeHdtStrings } from '../../lib/write/serializeHdt';
import type { ISerializeHdtOptions } from '../../lib/write/serializeHdt';
import { normalizedSections, withNarrowObjects } from '../normalizeHdt';
import { readAsset, tripleStrings } from '../util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return new Uint8Array(Buffer.concat(parts));
}

async function write(quads: QuadSource, options?: ISerializeHdtOptions): Promise<Uint8Array> {
  return collect(options ? serializeHdt(quads, options) : serializeHdt(quads));
}

function headerText(hdt: Uint8Array): string {
  const position = parseControlInformation(hdt).byteLength;
  const header = parseControlInformation(hdt.subarray(position));
  return new TextDecoder().decode(hdt.subarray(position + header.byteLength, position + header.byteLength +
    Number(header.properties.length)));
}

function key(quad: RDF.Quad): string {
  return [ quad.subject, quad.predicate, quad.object ].map(term => term.termType === 'Literal' ?
    `"${term.value}"@${term.language}^^${term.datatype.value}` :
    `${term.termType}:${term.value}`).join(' ');
}

describe('serializeHdt', () => {
  it.each([ 'writer', 'single', 'lists', 'empty' ])(
    'writes the same sections as hdt-cpp for %s, apart from the bits of objects',
    async(name) => {
      const original = readAsset(`${name}.hdt`);
      const document = await HdtDocument.fromBuffer(original);
      const written = await write(document.match());
      const numObjects = document.dictionary.shared.numStrings + document.dictionary.objects.numStrings;
      expect(normalizedSections(written)).toEqual(normalizedSections(await withNarrowObjects(original, numObjects)));
    },
  );

  it.each([ 'edge', 'synthetic' ])('writes the same quads for %s, of which equal literals are merged', async(name) => {
    const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`));
    const quads = await document.match().toArray();
    const written = await HdtDocument.fromBuffer(await write(quads));
    const expected = new Set(quads.map(key));
    expect(written.triples.numTriples).toBe(expected.size);
    expect(new Set((await written.match().toArray()).map(key))).toEqual(expected);
  });

  it('writes a header', async() => {
    const hdt = await write([ DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('o')) ], {
      baseIri: `${EX}dataset`,
      issued: new Date('2024-01-02T03:04:05.678Z'),
    });
    const header = headerText(hdt);
    expect(header).toContain(`<${EX}dataset> <http://rdfs.org/ns/void#triples> "1" .\n`);
    expect(header).toContain(`<http://purl.org/HDT/hdt#hdtSize> "${hdt.length}" .\n`);
    expect(header).toContain('<http://purl.org/dc/terms/issued> "2024-01-02T03:04:05+00:00" .\n');
  });

  it('writes a header with defaults', async() => {
    const header = headerText(await write([]));
    expect(header).toContain('<file://dataset.hdt> <http://rdfs.org/ns/void#triples> "0" .\n');
    expect(header).toContain(`<http://purl.org/dc/terms/issued> "${new Date().toISOString().slice(0, 4)}`);
  });

  it('ignores graphs and duplicate triples', async() => {
    const triple = <const> [ DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}o`) ];
    const document = await HdtDocument.fromBuffer(await write([
      DF.quad(...triple),
      DF.quad(...triple, DF.namedNode(`${EX}g`)),
      DF.quad(...triple),
    ]));
    await expect(document.match().toArray()).resolves.toHaveLength(1);
  });

  it('writes many terms and triples', async() => {
    const quads = Array.from({ length: 3_000 }, (_, i) => DF.quad(
      DF.namedNode(`${EX}s${i % 1_500}`),
      DF.namedNode(`${EX}p${i % 7}`),
      DF.literal(`o${i}`),
    ));
    const document = await HdtDocument.fromBuffer(await write(quads));
    expect(new Set((await document.match().toArray()).map(key))).toEqual(new Set(quads.map(key)));
  });

  it('writes long strings', async() => {
    const quads = [ 'a', 'é😀', 'b'.repeat(2_000) ].map(value => DF.quad(
      DF.namedNode(`${EX}${value.repeat(300)}`),
      DF.namedNode(`${EX}p`),
      DF.literal(value.repeat(500)),
    ));
    const document = await HdtDocument.fromBuffer(await write(quads));
    expect(new Set((await document.match().toArray()).map(key))).toEqual(new Set(quads.map(key)));
  });

  describe('for different kinds of quad sources', () => {
    const quads = [
      DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('o')),
      DF.quad(DF.blankNode('b'), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}s`)),
    ];

    it.each([
      [ 'arrays', () => quads ],
      [ 'async iterables', () => (async function* () {
        yield* quads;
      })() ],
      [ 'RDF/JS streams', () => new ArrayIterator(quads, { autoStart: false }) ],
      [ 'Node.js streams', () => Readable.from(quads) ],
    ])('consumes %s', async(_, source) => {
      const document = await HdtDocument.fromBuffer(await write(<QuadSource> source()));
      expect((await document.match().toArray()).map(key)).toEqual(quads.map(key));
    });

    it('rejects on unsupported terms in iterables', async() => {
      const quoted = DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}o`));
      await expect(write([ DF.quad(quoted, DF.namedNode(`${EX}p`), DF.literal('o')) ]))
        .rejects.toThrow('HDT can not contain Quad terms');
    });

    it('rejects on unsupported terms in streams', async() => {
      await expect(write(new ArrayIterator([ DF.quad(DF.namedNode(`${EX}s`), DF.variable('p'), DF.literal('o')) ])))
        .rejects.toThrow('HDT can not contain Variable terms');
    });

    it('rejects on stream errors', async() => {
      const stream = <RDF.Stream> <unknown> new EventEmitter();
      const written = write(stream);
      await new Promise(resolve => setImmediate(resolve));
      stream.emit('error', new Error('stream'));
      await expect(written).rejects.toThrow('stream');
    });
  });
});

describe('serializeHdtStrings', () => {
  const issued = new Date('2026-01-01T00:00:00Z');

  it.each([ 'writer', 'edge', 'synthetic' ])('writes the same file as serializeHdt for %s', async(name) => {
    const quads = await (await HdtDocument.fromBuffer(readAsset(`${name}.hdt`))).match().toArray();
    const strings = tripleStrings(quads);
    await expect(collect(serializeHdtStrings([ strings.slice(0, 30), [], strings.slice(30) ], { issued })))
      .resolves.toEqual(await write(quads, { issued }));
  });

  it('consumes async iterables', async() => {
    const document = await HdtDocument.fromBuffer(await collect(serializeHdtStrings((async function* () {
      yield [ `${EX}s`, `${EX}p`, '"o"@en', '_:b', `${EX}p`, `"1"^^<${EX}t>` ];
      yield [ '_:b', `${EX}p`, `${EX}s` ];
    })())));
    expect((await document.match().toArray()).map(key)).toEqual([
      key(DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('o', 'en'))),
      key(DF.quad(DF.blankNode('b'), DF.namedNode(`${EX}p`), DF.namedNode(`${EX}s`))),
      key(DF.quad(DF.blankNode('b'), DF.namedNode(`${EX}p`), DF.literal('1', DF.namedNode(`${EX}t`)))),
    ]);
  });

  it('rejects batches without three strings per triple', async() => {
    await expect(collect(serializeHdtStrings([[ `${EX}s`, `${EX}p`, `${EX}o` ], [ `${EX}s`, `${EX}p` ]])))
      .rejects.toThrow('Batches of triples must have three strings per triple, but one has 2');
  });
});
