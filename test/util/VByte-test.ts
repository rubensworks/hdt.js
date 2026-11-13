import { EndOfWindowError } from '../../lib/util/EndOfWindowError';
import { decodeVByte, encodeVByte } from '../../lib/util/VByte';

describe('decodeVByte', () => {
  it('decodes a single byte', () => {
    expect(decodeVByte(new Uint8Array([ 0x85 ]), 0, { value: 0, position: 0 })).toEqual({ value: 5, position: 1 });
  });

  it('decodes multiple bytes, least significant first', () => {
    expect(decodeVByte(new Uint8Array([ 0, 0x01, 0x81 ]), 1, { value: 0, position: 0 }))
      .toEqual({ value: 1 + (1 << 7), position: 3 });
  });

  it('decodes values beyond 32 bits', () => {
    expect(decodeVByte(new Uint8Array([ 0, 0, 0, 0, 0, 0x81 ]), 0, { value: 0, position: 0 }).value).toBe(2 ** 35);
  });

  it('throws when the terminating byte is missing', () => {
    expect(() => decodeVByte(new Uint8Array([ 0x01 ]), 0, { value: 0, position: 0 })).toThrow(EndOfWindowError);
  });
});

describe('encodeVByte', () => {
  it('encodes values that decode to the same value', () => {
    for (const value of [ 0, 5, 127, 128, 300, 2 ** 32, Number.MAX_SAFE_INTEGER ]) {
      const bytes: number[] = [];
      encodeVByte(value, bytes);
      expect(decodeVByte(new Uint8Array(bytes), 0, { value: 0, position: 0 }))
        .toEqual({ value, position: bytes.length });
    }
  });
});
