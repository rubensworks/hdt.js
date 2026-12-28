import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache } from '../../lib/io/PageCache';
import { Bitmap } from '../../lib/structure/Bitmap';
import { LogArray } from '../../lib/structure/LogArray';
import { BitmapTriples } from '../../lib/triples/BitmapTriples';
import { BitOutput, writeIndexSteps } from '../../lib/triples/IndexWriter';
import { TriplesIndex } from '../../lib/triples/TriplesIndex';
import { runSteps } from '../../lib/util/Steps';
import { serializeHdt } from '../../lib/write/serializeHdt';
import { readAsset } from '../util';

async function bytesOf(chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>): Promise<Buffer> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

// The first differing byte, or -1, as jest's diffs of large buffers take too much memory
function difference(actual: Buffer, expected: Buffer): number {
  const length = Math.max(actual.length, expected.length);
  for (let i = 0; i < length; i++) {
    if (actual[i] !== expected[i]) {
      return i;
    }
  }
  return -1;
}

async function writeIndex(document: HdtDocument, memoryBudget?: number): Promise<Buffer> {
  const output = Buffer.alloc(4_194_304);
  let size = 0;
  const written = await runSteps(writeIndexSteps(document.triples, (bytes, position) => {
    output.set(bytes, position);
    size = Math.max(size, position + bytes.length);
  }, memoryBudget === undefined ? undefined : { memoryBudget }));
  expect(written.byteLength).toBe(size);
  return output.subarray(0, size);
}

describe('writeIndexSteps', () => {
  it.each([ 'edge', 'single', 'synthetic', 'lists', 'empty', 'writer' ])(
    'writes the same index as serializing a generated one for %s, also when sorting little at once',
    async(name) => {
      const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`), { index: false });
      const expected = await bytesOf(document.serializeIndex());
      await expect(writeIndex(document)).resolves.toEqual(expected);
      for (const budget of [ 1, 100, 10_000 ]) {
        await expect(writeIndex(document, budget)).resolves.toEqual(expected);
      }
    },
  );

  it('loads data in chunks when it is not in memory', async() => {
    const expected = await bytesOf((await HdtDocument.fromBuffer(readAsset('synthetic.hdt'))).serializeIndex());
    const blob = new Blob([ readAsset('synthetic.hdt') ]);
    const document = await HdtDocument.fromBlob(blob, { index: false, residentSize: 0, pageSize: 64, cacheSize: 1 });
    const { arrayY } = document.triples;
    const ensure = arrayY.ensure.bind(arrayY);
    jest.spyOn(arrayY, 'ensure').mockImplementation((from, to, pins) => ensure(from, to, pins) ?? Promise.resolve());
    await expect(writeIndex(document, 100)).resolves.toEqual(expected);
  });

  it('skips predicates without triples, like generated indexes', async() => {
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    // Two subjects with predicates 2 and 3, of which predicate 1 has no triples
    const triples = new BitmapTriples(
      Bitmap.fromOnes(2, [ 0, 1 ]),
      Bitmap.fromOnes(3, [ 0, 2 ]),
      LogArray.fromValues([ 2, 3 ], 2, cache),
      LogArray.fromValues([ 1, 2, 1 ], 2, cache),
    );
    const generated = await runSteps(TriplesIndex.generateSteps(triples, cache));
    const expected = await bytesOf(generated.serialize(triples.numTriples));
    const output = Buffer.alloc(1_024);
    const { byteLength: size } = await runSteps(writeIndexSteps(triples, (bytes, position) => {
      output.set(bytes, position);
    }));
    expect(output.subarray(0, size)).toEqual(expected);
  });

  it('writes indexes of many objects, sorting ranges of them at once', async() => {
    const DF = new DataFactory();
    const quads = Array.from({ length: 30_000 }, (_, i) => DF.quad(
      DF.namedNode(`s${i % 977}`),
      DF.namedNode(`p${i % 7}`),
      DF.literal(String((i * 7_919) % 10_007)),
    ));
    const document = await HdtDocument.fromBuffer(new Uint8Array(await bytesOf(serializeHdt(quads))), { index: false });
    expect(document.dictionary.numObjects).toBeGreaterThan(8_192);
    const expected = await bytesOf(document.serializeIndex());
    for (const budget of [ 1, 100_000, undefined ]) {
      expect(difference(await writeIndex(document, budget), expected)).toBe(-1);
    }
  });
});

describe('BitOutput', () => {
  function output(): { bytes: () => Buffer; write: (bytes: Uint8Array, position: number) => void } {
    const buffer = Buffer.alloc(8_100_000);
    let size = 0;
    return {
      bytes: () => buffer.subarray(0, size),
      write(bytes, position) {
        buffer.set(bytes, position);
        size = Math.max(size, position + bytes.length);
      },
    };
  }

  it.each([ 1, 7, 32, 33, 53 ])('writes more %d-bit values than it buffers', async(bits) => {
    const values = Array.from({ length: 600_000 }, (_, i) => ((i * 7_919) % 1_000_003) % (2 ** bits));
    const { bytes, write } = output();
    const header = new Uint8Array([ 9, 9 ]);
    const array = new BitOutput(write, 3, header, Math.ceil((bits * values.length) / 8));
    for (const value of values) {
      array.push(value, bits);
    }
    array.finish();
    expect(array.end).toBe(bytes().length);
    const [ , data, crc ] = await LogArray.fromValues(values, bits, new PageCache(Number.POSITIVE_INFINITY))
      .serialize();
    expect(difference(bytes().subarray(3), Buffer.concat([ header, data, crc ]))).toBe(-1);
  });

  it('writes bitmaps of which ones are far apart', () => {
    const ones = [ 0, 5, 40_000_000, 40_000_031, 63_999_999 ];
    const { bytes, write } = output();
    const bitmap = new BitOutput(write, 0, new Uint8Array(0), 8_000_000);
    for (const one of ones) {
      bitmap.setBit(one);
    }
    bitmap.finish();
    const [ , data, crc ] = Bitmap.fromOnes(64_000_000, ones).serialize();
    expect(difference(bytes(), Buffer.concat([ data, crc ]))).toBe(-1);
  });
});

describe('TriplesIndex.estimateGenerationBytes', () => {
  it('estimates the memory of generating an index', async() => {
    const { triples, dictionary } = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    expect(TriplesIndex.estimateGenerationBytes(triples, dictionary.numObjects)).toBeGreaterThan(triples.numTriples);
  });
});
