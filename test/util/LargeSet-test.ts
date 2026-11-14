import { LargeSet } from '../../lib/util/LargeSet';

describe('LargeSet', () => {
  it('holds values across multiple sets', () => {
    const set = new LargeSet<number>(2);
    for (const value of [ 1, 2, 3, 4, 5 ]) {
      expect(set.has(value)).toBe(false);
      set.add(value);
    }
    expect([ 0, 1, 2, 3, 4, 5, 6 ].map(value => set.has(value)))
      .toEqual([ false, true, true, true, true, true, false ]);
  });

  it('holds values in one set by default', () => {
    const set = new LargeSet<string>();
    set.add('a');
    expect(set.has('a')).toBe(true);
    expect(set.has('b')).toBe(false);
  });
});
