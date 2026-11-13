import { join } from 'node:path';
import { PfcSection, parsePfcHeader } from '../../lib/dictionary/PfcSection';
import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { LogArray } from '../../lib/structure/LogArray';
import { crc8 } from '../../lib/util/Crc';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';
import { ASSETS, readAsset, readExpected } from '../util';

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
