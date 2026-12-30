import { ensure } from '../../lib/write/growable';
import { SharedTriples } from '../../lib/write/SharedTriples';

function triplesOf(compacted: ReturnType<SharedTriples['compact']>): string[] {
  const triples: string[] = [];
  for (let i = 0; i < compacted.length; i++) {
    triples.push(`${compacted.subjects[i]} ${compacted.predicates[i]} ${compacted.objects[i]}`);
  }
  expect(compacted.subjects).toHaveLength(compacted.length);
  return triples.sort();
}

describe('SharedTriples', () => {
  it('keeps the triples that threads add in blocks', () => {
    const block = 4_096;
    const threads = [ new SharedTriples() ];
    for (let i = 0; i < 4; i++) {
      threads.push(new SharedTriples(threads[0].buffers));
    }
    const expected: string[] = [];
    const add = (thread: number, count: number): void => {
      for (let i = 0; i < count; i++) {
        threads[thread].add(thread, expected.length, i);
        expected.push(`${thread} ${expected.length} ${i}`);
      }
    };
    expect(threads[0].estimatedBytes).toBe(0);
    add(0, block);
    add(1, 10);
    add(0, 3_000);
    add(2, block);
    add(3, 100);
    add(1, 20);
    // The last thread adds none
    expect(threads[0].capacity).toBe(5 * block);
    // Triples are counted once threads commit them
    expect(threads[0].estimatedBytes).toBe(0);
    threads[0].commit();
    threads[3].commit();
    expect(threads[0].estimatedBytes).toBe((block + 3_000 + 100) * 26);
    const last = threads.map(thread => thread.last);
    expect(last.map(({ used }) => used)).toEqual([ 3_000, 30, block, 100, block ]);
    expect(threads[0].count(last)).toBe(expected.length);
    expect(triplesOf(threads[0].compact(last))).toEqual(expected.sort());
  });

  it('keeps the triples of blocks of which another thread grew some of the arrays', () => {
    const block = 4_096;
    const triples = new SharedTriples();
    // Another thread is growing the arrays
    ensure(triples.buffers.subjects, 4 * block * 4, '');
    const expected: string[] = [];
    for (let i = 0; i < 2 * block; i++) {
      triples.add(i, i + 1, i + 2);
      expected.push(`${i} ${i + 1} ${i + 2}`);
    }
    const last = [ triples.last ];
    expect(triplesOf(triples.compact(last))).toEqual(expected.sort());
  });

  it('removes all triples once cleared', () => {
    const triples = new SharedTriples();
    const other = new SharedTriples(triples.buffers);
    triples.add(1, 2, 3);
    other.add(4, 5, 6);
    triples.clear();
    other.forget();
    expect(triples.capacity).toBe(0);
    other.add(7, 8, 9);
    triples.add(1, 2, 3);
    expect(triplesOf(triples.compact([ triples.last, other.last ]))).toEqual([ '1 2 3', '7 8 9' ]);
  });
});
