import { EliasFano } from '../../lib/structure/EliasFano';

/**
 * Non-decreasing numbers below the universe, from a deterministic sequence.
 */
function numbers(length: number, universe: number, seed: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < length; i++) {
    seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
    values.push(Math.floor((seed / 2_147_483_648) * universe));
  }
  return values.sort((left, right) => left - right);
}

function encode(values: number[], universe: number): EliasFano {
  const sequence = new EliasFano(values.length, universe);
  for (const value of values) {
    sequence.push(value);
  }
  return sequence;
}

describe('EliasFano', () => {
  it.each([
    [ 'dense numbers without low bits', 1_000, 500 ],
    [ 'numbers with a few low bits', 1_000, 5_000 ],
    [ 'sparse numbers, of which low bits span words', 300, 1e9 ],
    [ 'numbers beyond 32 bits', 500, 2 ** 45 ],
    [ 'numbers of which the low bits are capped at a word', 3, 2 ** 52 ],
  ])('reads %s by index', (_, length, universe) => {
    const values = numbers(length, universe, length);
    const sequence = encode(values, universe);
    expect(sequence).toHaveLength(length);
    expect(values.map((value, index) => sequence.get(index))).toEqual(values);
  });

  it('reads equal and consecutive numbers', () => {
    const values = [ 0, 0, 0, 1, 2, 3, 3, 64, 64, 65, 200, ...Array.from({ length: 200 }, (_, i) => 300 + i) ];
    const sequence = encode(values, 600);
    expect(values.map((value, index) => sequence.get(index))).toEqual(values);
  });

  it('reads numbers of which the high parts are far apart', () => {
    const values = [ 1, 2, 3, 100_000, 100_001, 2_000_000 ];
    const sequence = encode(values, 2_000_001);
    expect(values.map((value, index) => sequence.get(index))).toEqual(values);
  });

  it('reads numbers after gaps in their high parts, of which some are wider than a block', () => {
    const values = [
      ...numbers(500, 2_000, 1),
      ...Array.from({ length: 100 }, () => 30_000),
      ...numbers(400, 4_000, 2).map(value => 60_000 + value),
      200_000,
    ];
    const sequence = encode(values, 200_001);
    expect(values.map((value, index) => sequence.get(index))).toEqual(values);
  });

  it('holds no numbers', () => {
    expect(encode([], 10)).toHaveLength(0);
    expect(encode([], 0)).toHaveLength(0);
  });
});
