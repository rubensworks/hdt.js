import { join } from 'node:path';
import { PfcSection, parsePfcHeader } from '../../lib/dictionary/PfcSection';
import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { LogArray } from '../../lib/structure/LogArray';
import { crc8 } from '../../lib/util/Crc';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';
import { runSteps } from '../../lib/util/Steps';
import { ASSETS, createFetch, readAsset, readExpected } from '../util';

function header(type: number, values: number[]): Uint8Array {
  const data = [ type, ...values ];
  return new Uint8Array([ ...data, crc8(new Uint8Array(data), 0, data.length) ]);
}

describe('parsePfcHeader', () => {
  it('parses a header', () => {
    expect(parsePfcHeader(header(2, [ 0x83, 0x01, 0x81, 0x90 ])))
      .toEqual({ numStrings: 3, textLength: 129, blockSize: 16, headerLength: 6 });
  });

  it('throws on unsupported types', () => {
    expect(() => parsePfcHeader(header(3, [ 0x83, 0x81, 0x90 ]))).toThrow('Unsupported HDT dictionary section type 3');
  });

  it('throws on CRC mismatches', () => {
    const data = header(2, [ 0x83, 0x81, 0x90 ]);
    data[4]++;
    expect(() => parsePfcHeader(data)).toThrow('header CRC mismatch');
  });

  it('throws on truncated data', () => {
    const data = header(2, [ 0x83, 0x81, 0x90 ]);
    for (let length = 0; length < data.length; length++) {
      expect(() => parsePfcHeader(data.subarray(0, length))).toThrow(EndOfWindowError);
    }
  });
});

describe('PfcSection', () => {
  const expected = readExpected('synthetic').dictionary.filter(([ role ]) => role === 2);

  it('extracts strings in any order', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const ids = expected.map(([ , id ]) => id).reverse();
    expect(ids.map(id => document.dictionary.idToString(id, 2)))
      .toEqual(expected.map(([ ,, value ]) => value).reverse());
  });

  it('extracts strings with lazily loaded blocks', async() => {
    const document = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), { pageSize: 64 });
    const section = document.dictionary.objects;
    await section.ensureBlocks([ 0, 1 ]);
    expect(section.extract(17)).toBe(document.dictionary.idToString(document.dictionary.numShared + 17, 2));
    expect(section.ensureBlocks([ 0 ])).toBeUndefined();
    await document.close();
  });

  it('throws on corrupt blocks', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const section = document.dictionary.objects;
    const text = section.text.page(0).bytes;
    const start = section.blocks.get(1);
    const end = section.blocks.get(2);
    const original = text.slice(start, end);
    // Remove the terminator of the last prefix length in the block
    text.fill(1, start, end);
    expect(() => section.extract(section.blockSize + 3)).toThrow('Invalid dictionary block 1');
    text.set(original, start);
  });

  it.each([ true, false ])('handles long shared prefixes with Buffer %s', async(buffer) => {
    const original = globalThis.Buffer;
    if (!buffer) {
      (<any> globalThis).Buffer = undefined;
    }
    try {
      await testLongPrefixes();
    } finally {
      globalThis.Buffer = original;
    }
  });

  async function testLongPrefixes(): Promise<void> {
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    const long = 'a'.repeat(200);
    const text = new Uint8Array([
      ...new TextEncoder().encode(long),
      0,
      // Prefix length 200 as VByte, followed by suffix b
      0x48,
      0x81,
      0x62,
      0,
      0x48,
      0x81,
      0x63,
    ]);
    const section = new PfcSection(
      { numStrings: 3, textLength: text.length, blockSize: 16, headerLength: 0 },
      LogArray.fromValues([ 0, text.length ], 8, cache),
      PagedRegion.fromBytes(text, cache),
    );
    expect(section.extract(2)).toBe(`${long}b`);
    expect(section.extract(3)).toBe(`${long}c`);
    expect(section.extract(1)).toBe(long);
    const encoder = new TextEncoder();
    await expect(section.locate(encoder.encode(`${long}c`))).resolves.toBe(3);
    await expect(section.locate(encoder.encode(`${long}d`))).resolves.toBe(0);
    expect(section.ensureBlocks([ 0 ])).toBeUndefined();
  }

  it('does not locate strings that are not present', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    const encoder = new TextEncoder();
    const section = document.dictionary.objects;
    for (const value of [ '', '!', '"', '"zzz', 'http://example.org/resource/thing/1x', '￿' ]) {
      await expect(section.locate(encoder.encode(value))).resolves.toBe(0);
    }
    const pins = new PinSet();
    await expect(section.locate(encoder.encode('!'), pins)).resolves.toBe(0);
    pins.release();
  });
});

describe('PfcSection with sampled keys of a ranks file', () => {
  const URL = 'http://example.org/synthetic.hdt';
  const encoder = new TextEncoder();
  let resident: HdtDocument;
  let ranks: Uint8Array<ArrayBuffer>;

  beforeAll(async() => {
    resident = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    // Samples of every block
    ranks = await resident.serializeRanks({ sampleSpan: 1 });
  });

  function open(ranksFile = ranks): Promise<HdtDocument> {
    const fetch = createFetch({ [URL]: readAsset('synthetic.hdt'), [`${URL}.ranks`]: ranksFile });
    return HdtDocument.fromUrl(URL, { pageSize: 64, fetch });
  }

  function sections(document: HdtDocument): PfcSection[] {
    const { shared, subjects, predicates, objects } = document.dictionary;
    return [ shared, subjects, predicates, objects ];
  }

  async function expectSameLookups(document: HdtDocument): Promise<void> {
    const expectedSections = sections(resident);
    for (const [ i, section ] of sections(document).entries()) {
      const values = Array.from({ length: section.numStrings }, (value, j) => expectedSections[i].extract(j + 1));
      // Strings, and keys between and around them
      const keys = [ '', '\uFFFF', ...values.flatMap(value => [ value, `${value}!`, value.slice(0, -1) ]) ];
      for (const key of keys) {
        const bytes = encoder.encode(key);
        const pins = new PinSet();
        const lookups = (target: PfcSection): Promise<number[]> => Promise.all([
          target.locate(bytes),
          runSteps(target.lowerBoundSteps(bytes, pins)),
          runSteps(target.lowerBoundNearStartSteps(bytes, pins)),
        ]);
        await expect(lookups(section)).resolves.toEqual(await lookups(expectedSections[i]));
        pins.release();
      }
    }
  }

  it('looks up strings and bounds of keys', async() => {
    const document = await open();
    expect(sections(document).map(section => (<any> section).remoteSamples?.separators.length))
      .toEqual(sections(resident).map(section => section.numBlocks - 1));
    await expectSameLookups(document);
    expect(sections(document).every(section => (<any> section).remoteSamples)).toBe(true);
    await document.close();
  });

  it('does not use samples of other files, or of invalid ranks files', async() => {
    const other = await (await HdtDocument.fromBuffer(readAsset('lists.hdt'))).serializeRanks({ sampleSpan: 1 });
    for (const file of [ other, new Uint8Array(4) ]) {
      const document = await open(file);
      expect(sections(document).some(section => (<any> section).remoteSamples)).toBe(false);
      await document.close();
    }
  });

  it('only uses samples that match the section', () => {
    const section = resident.dictionary.objects;
    const samples = {
      textOffset: section.text.start,
      numStrings: section.numStrings,
      textLength: section.text.length,
      blocksPerSample: 1,
      separators: Array.from({ length: section.numBlocks - 1 }, () => new Uint8Array(1)),
    };
    expect(section.useSamples(samples)).toBe(true);
    expect(section.useSamples({ ...samples, numStrings: 1 })).toBe(false);
    expect(section.useSamples({ ...samples, textOffset: 1 })).toBe(false);
    expect(section.useSamples({ ...samples, textLength: 1 })).toBe(false);
    expect(section.useSamples({ ...samples, blocksPerSample: 0 })).toBe(false);
    expect(section.useSamples({ ...samples, separators: []})).toBe(false);
  });

  it('drops samples of which a separator does not start its block', async() => {
    const document = await open();
    const section = document.dictionary.objects;
    const samples = (<any> section).remoteSamples;
    section.useSamples({ ...samples, separators: samples.separators.map((separator: Uint8Array) =>
      new Uint8Array([ ...separator.subarray(0, -1), separator.at(-1)! + 1 ])) });
    const value = resident.dictionary.objects.extract(section.numStrings);
    await expect(section.locate(encoder.encode(value))).resolves.toBe(section.numStrings);
    expect((<any> section).remoteSamples).toBeUndefined();
    await document.close();
  });
});
