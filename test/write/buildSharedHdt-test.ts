import { buildSharedHdt, OBJECT, PREDICATE, SUBJECT } from '../../lib/write/buildSharedHdt';
import { serializeHdtStrings } from '../../lib/write/serializeHdt';
import { SharedTermTable } from '../../lib/write/SharedTermTable';
import { SharedTriples } from '../../lib/write/SharedTriples';

const issued = new Date('2026-01-01T00:00:00Z');

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const chunk of chunks) {
    parts.push(Buffer.from(chunk));
  }
  return Buffer.concat(parts);
}

function strings(): string[] {
  const all: string[] = [];
  for (let i = 0; i < 500; i++) {
    all.push(
      `http://ex.org/s${i % 37}`,
      `http://ex.org/p${i % 5}`,
      i % 3 === 0 ? `http://ex.org/s${i % 41}` : `"é ${i % 23}"@en`,
      `_:b${i % 7}`,
      'http://ex.org/s1',
      `http://ex.org/p${i % 2}`,
    );
  }
  return all;
}

describe('buildSharedHdt', () => {
  it.each([ true, false ])('writes the same HDT file as a single thread, releasing the table: %s', async(release) => {
    const all = strings();
    const table = new SharedTermTable();
    const triples = new SharedTriples();
    for (let i = 0; i < all.length; i += 3) {
      const subject = table.add(all[i]);
      table.setRole(subject, SUBJECT);
      const predicate = table.add(all[i + 1]);
      table.setRole(predicate, PREDICATE);
      const object = table.add(all[i + 2]);
      table.setRole(object, OBJECT);
      triples.add(subject, predicate, object);
    }
    const source: { table?: SharedTermTable } = { table };
    const written = await collect(buildSharedHdt(source, triples, [ triples.last ], { issued }, release));
    expect(written).toEqual(await collect(serializeHdtStrings([ all ], { issued })));
    expect(source.table).toBe(release ? undefined : table);
  });
});
