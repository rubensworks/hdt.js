import { compareUtf8, sortUtf8 } from '../../lib/write/compareUtf8';

describe('compareUtf8', () => {
  it('compares in the order of UTF-8 bytes', () => {
    expect(compareUtf8('a', 'b')).toBeLessThan(0);
    expect(compareUtf8('b', 'a')).toBeGreaterThan(0);
    expect(compareUtf8('a', 'a')).toBe(0);
    expect(compareUtf8('a', 'ab')).toBeLessThan(0);
    // U+E000 is EE 80 80 in UTF-8, and 😀 is F0 9F 98 80, of which the surrogates sort first in UTF-16
    expect(compareUtf8('', '😀')).toBeLessThan(0);
    expect(compareUtf8('😀', '')).toBeGreaterThan(0);
    expect(compareUtf8('😀', '😁')).toBeLessThan(0);
  });
});

describe('sortUtf8', () => {
  it('sorts in the order of UTF-8 bytes', () => {
    expect(sortUtf8([ '😀', '！', 'a', '' ])).toEqual([ 'a', '', '！', '😀' ]);
    expect(sortUtf8([ '😀', 'b', 'a' ])).toEqual([ 'a', 'b', '😀' ]);
    expect(sortUtf8([ 'b', 'a' ])).toEqual([ 'a', 'b' ]);
  });
});
