import {
  ControlInformationType,
  parseControlInformation,
  serializeControlInformation,
} from '../../lib/format/ControlInformation';
import { crc16 } from '../../lib/util/Crc';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';
import { readAsset } from '../util';

function create(type: number, format: string, properties: string): Uint8Array {
  const body = new TextEncoder().encode(`$HDT${String.fromCodePoint(type)}${format}\0${properties}\0`);
  const crc = crc16(body, 0, body.length);
  return new Uint8Array([ ...body, crc & 0xFF, crc >>> 8 ]);
}

describe('parseControlInformation', () => {
  it('parses the global control information of an HDT file', () => {
    const ci = parseControlInformation(readAsset('edge.hdt'));
    expect(ci.type).toBe(ControlInformationType.global);
    expect(ci.format).toBe('<http://purl.org/HDT/hdt#HDTv1>');
  });

  it('parses properties', () => {
    const data = create(ControlInformationType.triples, 'f', 'order=1;a=b=c;invalid;');
    expect(parseControlInformation(data)).toEqual({
      type: ControlInformationType.triples,
      format: 'f',
      properties: { order: '1', a: 'b=c' },
      byteLength: data.length,
    });
  });

  it('throws without cookie', () => {
    expect(() => parseControlInformation(new TextEncoder().encode('$HDX\u0001abc'))).toThrow('missing $HDT cookie');
  });

  it('throws on a CRC mismatch', () => {
    const data = create(1, 'f', '');
    data[data.length - 1]++;
    expect(() => parseControlInformation(data)).toThrow('CRC mismatch');
  });

  it('throws on truncated data', () => {
    const data = create(1, 'format', 'a=b;');
    for (let length = 0; length < data.length; length++) {
      expect(() => parseControlInformation(data.subarray(0, length))).toThrow(EndOfWindowError);
    }
  });
});

describe('serializeControlInformation', () => {
  it('serializes control information that can be parsed', () => {
    const data = serializeControlInformation(ControlInformationType.index, 'f', { numTriples: '12', order: '1' });
    expect(data).toEqual(create(ControlInformationType.index, 'f', 'numTriples=12;order=1;'));
    expect(parseControlInformation(data).properties).toEqual({ numTriples: '12', order: '1' });
  });
});
