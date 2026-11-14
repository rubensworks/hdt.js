import { bitsFor, countOnes, lowestBit32, popcount32, selectInWord32, wordOf } from '../../lib/util/Bits';

describe('Bits', () => {
  it('counts bits', () => {
    expect(popcount32(0)).toBe(0);
    expect(popcount32(0xFFFFFFFF)).toBe(32);
    expect(popcount32(0b1011)).toBe(3);
  });

  it('finds the lowest bit', () => {
    expect(lowestBit32(1)).toBe(0);
    expect(lowestBit32(0b1000)).toBe(3);
    expect(lowestBit32(0x80000000)).toBe(31);
  });

  it('selects the k-th bit', () => {
    expect(selectInWord32(0b10110, 1)).toBe(1);
    expect(selectInWord32(0b10110, 3)).toBe(4);
    expect(selectInWord32(0xFFFFFFFF, 32)).toBe(31);
  });

  it('computes the number of bits for a value', () => {
    expect(bitsFor(0)).toBe(0);
    expect(bitsFor(1)).toBe(1);
    expect(bitsFor(255)).toBe(8);
    expect(bitsFor(256)).toBe(9);
    expect(bitsFor(2 ** 40)).toBe(41);
  });

  it('counts ones in ranges of words', () => {
    const words = new Uint32Array(100);
    let seed = 7;
    for (let i = 0; i < words.length; i++) {
      seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
      words[i] = i % 3 === 0 ? 0xFFFFFFFF : seed;
    }
    for (const [ from, to ] of [[ 0, 100 ], [ 3, 34 ], [ 5, 5 ], [ 31, 93 ]]) {
      let expected = 0;
      for (let i = from; i < to; i++) {
        expected += popcount32(words[i]);
      }
      expect(countOnes(words, from, to)).toBe(expected);
    }
  });

  it('finds the word of bits beyond 2^32', () => {
    expect(wordOf(0)).toBe(0);
    expect(wordOf(31)).toBe(0);
    expect(wordOf(32)).toBe(1);
    // A shift would wrap these around to small words
    expect(wordOf(2 ** 32)).toBe(2 ** 27);
    expect(wordOf((2 ** 32) + 33)).toBe((2 ** 27) + 1);
    expect(wordOf((2 ** 40) + 31)).toBe(2 ** 35);
  });
});
