import { CompactIdMap, PlainIdMap } from '../../lib/write/IdMap';

describe('PlainIdMap', () => {
  it('uses 4 bytes per id if ids fit', () => {
    expect(PlainIdMap.bytesPerId(2_147_483_646)).toBe(4);
    expect(PlainIdMap.bytesPerId(2_147_483_647)).toBe(8);
  });

  it.each([ 1_000, 2 ** 40 ])('maps ids that are smaller than %d', (maximum) => {
    const map = new PlainIdMap(3, maximum);
    map.add(1, 0, 5);
    map.add(3, 1, 2);
    map.build(10);
    expect([ map.get(1), map.get(3) ]).toEqual([ 5, 12 ]);
  });
});

describe('CompactIdMap', () => {
  let seed = 3;
  function random(): number {
    seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
    return seed / 4_294_967_296;
  }

  it.each([
    [ 1, 1, 1 ],
    [ 1, 64, 1 ],
    [ 2, 65, 30 ],
    [ 3, 1_000, 30 ],
    [ 2, 1_000, 0 ],
    // Blocks of which the differences need all 32 bits, or more
    [ 2, 1_000, 2 ** 26 ],
    [ 3, 1_000, 2 ** 34 ],
    // Blocks over multiple pages
    [ 2, 300_000, 2 ** 20 ],
  ])('maps ids of %d kinds of %d local ids with gaps up to %d like an array', (kinds, length, gap) => {
    const compact = new CompactIdMap(length, kinds);
    const plain = new PlainIdMap(length, 2 ** 52);
    const counts: number[] = Array.from({ length: kinds }, () => 0);
    const mapped: number[] = [];
    for (let id = 1; id <= length; id++) {
      // Some ids are not mapped, as their terms are only used by deleted triples
      if (length > 1 && random() < 0.2) {
        continue;
      }
      const kind = Math.floor(random() * kinds);
      counts[kind] += 1 + Math.floor(random() * gap);
      compact.add(id, kind, counts[kind]);
      plain.add(id, kind, counts[kind]);
      mapped.push(id);
    }
    compact.build(counts[0] + 7);
    plain.build(counts[0] + 7);
    expect(mapped.map(id => compact.get(id))).toEqual(mapped.map(id => plain.get(id)));
  });

  it('maps ids after blocks without mapped ids', () => {
    const map = new CompactIdMap(1_000, 2);
    map.add(3, 0, 1);
    map.add(900, 1, 1);
    map.add(901, 0, 2);
    map.build(5);
    expect([ map.get(3), map.get(900), map.get(901) ]).toEqual([ 1, 6, 2 ]);
  });

  it('takes fewer bytes than arrays', () => {
    const length = 100_000;
    const map = new CompactIdMap(length, 2);
    for (let id = 1; id <= length; id++) {
      map.add(id, id % 10 === 0 ? 0 : 1, id * 20);
    }
    map.build(2_000_000);
    expect(map.byteLength * 8 / length).toBeLessThan(16);
  });
});
