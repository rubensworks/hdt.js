import { join } from 'node:path';
import { HdtDocument } from '../../lib/HdtDocument';
import type { ISearchOptions } from '../../lib/triples/TriplesSearcher';
import { TriplesSearcher } from '../../lib/triples/TriplesSearcher';
import { ASSETS, readAsset, readExpected } from '../util';

async function collect(
  searcher: TriplesSearcher,
  s: number,
  p: number,
  o: number,
  options: Partial<ISearchOptions> = {},
): Promise<number[]> {
  const result: number[] = [];
  const allOptions = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: 3, ...options };
  for await (const batch of searcher.search(s, p, o, allOptions)) {
    for (let i = 0; i < batch.length; i++) {
      result.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
    }
  }
  return result;
}

describe('TriplesSearcher', () => {
  let document: HdtDocument;

  beforeAll(async() => {
    document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
  });

  it('produces nothing for a zero limit', async() => {
    await expect(collect(document.searcher, 0, 0, 0, { limit: 0 })).resolves.toEqual([]);
  });

  it('produces nothing for unknown ids', async() => {
    const { numSubjects } = document.triples;
    await expect(collect(document.searcher, numSubjects + 1, 0, 0)).resolves.toEqual([]);
    await expect(document.searcher.count(numSubjects + 1, 0, 0)).resolves.toEqual({ count: 0, exact: true });
    await expect(collect(document.searcher, 0, 100_000, 0)).resolves.toEqual([]);
    await expect(document.searcher.count(0, 100_000, 0)).resolves.toEqual({ count: 0, exact: true });
    await expect(collect(document.searcher, 0, 0, 100_000)).resolves.toEqual([]);
    await expect(document.searcher.count(0, 0, 100_000)).resolves.toEqual({ count: 0, exact: true });
    await expect(collect(document.searcher, 0, 1, 100_000)).resolves.toEqual([]);
    await expect(document.searcher.count(1, 100_000, 1)).resolves.toEqual({ count: 0, exact: true });
    await expect(collect(document.searcher, 1, 100_000, 0)).resolves.toEqual([]);
    const [ triple ] = await collect(document.searcher, 0, 0, 0, { limit: 1 });
    await expect(document.searcher.count(triple, 0, 0)).resolves.toMatchObject({ exact: true });
    const first = await collect(document.searcher, 1, 0, 0, { limit: 1 });
    await expect(document.searcher.count(first[0], first[1], first[2])).resolves.toEqual({ count: 1, exact: true });
    await expect(document.searcher.count(first[0], first[1], 100_000)).resolves.toEqual({ count: 0, exact: true });
  });

  it('looks up subjects and predicates synchronously like searches', async() => {
    const { numSubjects } = document.triples;
    const all = await collect(document.searcher, 0, 0, 0);
    const patterns = new Set<string>([ `${numSubjects + 1} 1 0`, `1 100000 0` ]);
    for (let i = 0; i < all.length; i += 3) {
      patterns.add(`${all[i]} ${all[i + 1]} 0`);
      patterns.add(`${all[i]} ${all[i + 1]} ${all[i + 2]}`);
      patterns.add(`${all[i]} ${all[i + 1]} 100000`);
    }
    for (const pattern of patterns) {
      const [ s, p, o ] = pattern.split(' ').map(Number);
      const batch = document.searcher.searchSubjectPredicateSynchronously(s, p, o);
      const found: number[] = [];
      for (let i = 0; i < batch.length; i++) {
        found.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
      }
      await expect(collect(document.searcher, s, p, o)).resolves.toEqual(found);
    }
  });

  it('decodes the triples of subjects and of subjects and predicates at once if they fit one batch', async() => {
    const all = await collect(document.searcher, 0, 0, 0);
    const patterns = new Map<string, number[]>();
    for (let i = 0; i < all.length; i += 3) {
      for (const key of [ `${all[i]} 0`, `${all[i]} ${all[i + 1]}` ]) {
        patterns.set(key, [ ...patterns.get(key) ?? [], all[i], all[i + 1], all[i + 2] ]);
      }
    }
    const batchSize = all.length;
    for (const [ key, expected ] of patterns) {
      const [ s, p ] = key.split(' ').map(Number);
      const sizer = { size: batchSize };
      const lengths: number[] = [];
      const found: number[] = [];
      for await (const batch of document.searcher.search(s, p, 0, { offset: 0, limit: batchSize, batchSize, sizer })) {
        lengths.push(batch.length);
        for (let i = 0; i < batch.length; i++) {
          found.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
        }
      }
      expect(found).toEqual(expected);
      expect(lengths).toEqual([ expected.length / 3 ]);
      // Like a scan of one chunk
      expect(sizer.size).toBe(Math.min((expected.length / 3) * 4, batchSize));
    }
  });

  it('produces nothing for offsets beyond the results', async() => {
    await expect(collect(document.searcher, 0, 0, 1, { offset: 1_000_000 })).resolves.toEqual([]);
    await expect(collect(document.searcher, 0, 1, 0, { offset: 1_000_000 })).resolves.toEqual([]);
    await expect(collect(document.searcher, 1, 0, 0, { offset: 1_000_000 })).resolves.toEqual([]);
  });

  it('produces correct results for interleaved searches over lazily loaded data', async() => {
    const paged = await HdtDocument.fromFile(join(ASSETS, 'synthetic.hdt'), {
      pageSize: 64,
      cacheSize: 4_096,
      batchSize: 5,
    });
    const patterns = readExpected('synthetic').patterns
      .filter(([ ,,, offset ]) => offset === 0)
      .slice(0, 40)
      .map(([ s, p, o ]) => <const> [ s, p, o ]);
    const iterators = patterns.map(([ s, p, o ]) => paged.matchTripleIds(s, p, o, { limit: 200 }));
    const actual: number[][] = patterns.map(() => []);
    let active = iterators.length;
    const done = iterators.map(() => false);
    while (active > 0) {
      await Promise.all(iterators.map(async(iterator, i) => {
        if (!done[i]) {
          const result = await iterator.next();
          if (result.done) {
            done[i] = true;
            active--;
          } else {
            for (let j = 0; j < result.value.length; j++) {
              actual[i].push(result.value.subjects[j], result.value.predicates[j], result.value.objects[j]);
            }
          }
        }
      }));
    }
    for (const [ i, [ s, p, o ]] of patterns.entries()) {
      await expect(collect(document.searcher, s, p, o, { limit: 200 })).resolves.toEqual(actual[i]);
    }
    await paged.close();
  });

  it('produces nothing for empty subject ranges', () => {
    const options = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: 3 };
    const memo = { positions: new Map<number, number>() };
    expect([ ...document.searcher.searchSubjectRangeSteps(0, 0, 5, 5, options, memo) ]).toEqual([]);
    expect([ ...document.searcher.searchSubjectRangeSteps(1, 0, 1, Number.POSITIVE_INFINITY, options, memo) ])
      .not.toEqual([]);
    const unknown = document.dictionary.numPredicates + 1;
    expect([ ...document.searcher
      .searchSubjectRangeSteps(unknown, 0, 1, Number.POSITIVE_INFINITY, options, { positions: new Map() }) ])
      .toEqual([]);
  });

  it('scans without index', async() => {
    const searcher = new TriplesSearcher(document.triples, function* () {
      yield Promise.resolve();
      return undefined;
    });
    const expected = readExpected('synthetic').patterns
      .filter(([ s, p, o, offset, limit ]) => s === 0 && (p > 0 || o > 0) && offset === 0 && limit > 100_000);
    expect(expected.length).toBeGreaterThan(0);
    const sorted = (ids: number[]): string[] => Array
      .from({ length: ids.length / 3 }, (_, i) => ids.slice(i * 3, (i * 3) + 3).join(' '))
      .sort();
    for (const [ s, p, o,,,,, triples ] of expected) {
      expect(sorted(await collect(searcher, s, p, o))).toEqual(sorted(triples));
      await expect(collect(searcher, s, p, o, { offset: 1, limit: 2 })).resolves
        .toEqual((await collect(searcher, s, p, o)).slice(3, 9));
      await expect(searcher.count(s, p, o)).resolves.toEqual({ count: document.triples.numTriples, exact: false });
    }
  });
});
