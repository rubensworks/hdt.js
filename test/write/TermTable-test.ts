import { sortUtf8 } from '../../lib/write/compareUtf8';
import { TermTable } from '../../lib/write/TermTable';

const decoder = new TextDecoder();

function sorted(table: TermTable, values: string[]): string[] {
  const ids = Uint32Array.from(values, value => table.add(value));
  return [ ...table.sort(ids) ].map(id => decoder.decode(table.bytes(id)));
}

describe('TermTable', () => {
  it('gives strings ids in order of insertion', () => {
    const table = new TermTable();
    expect(table.add('<a>')).toBe(0);
    expect(table.add('"b"')).toBe(1);
    expect(table.add('<a>')).toBe(0);
    expect(table.add('')).toBe(2);
    expect(table.add('')).toBe(2);
    expect(table.size).toBe(3);
    expect(table.byteLength).toBe(6);
    expect(decoder.decode(table.bytes(1))).toBe('"b"');
    expect(table.bytes(2)).toEqual(new Uint8Array(0));
  });

  it('stores strings with other characters than ASCII as UTF-8', () => {
    const table = new TermTable();
    expect(table.add('"é"')).toBe(0);
    expect(table.add('"😀"')).toBe(1);
    expect(table.add('"é"')).toBe(0);
    expect(table.add('"😀"')).toBe(1);
    expect(table.bytes(0)).toEqual(new TextEncoder().encode('"é"'));
    expect(table.byteLength).toBe(10);
    // Longer than the buffer of encoded strings
    const long = `"${'é'.repeat(1_000)}"`;
    expect(table.add(long)).toBe(2);
    expect(table.add(long)).toBe(2);
    expect(decoder.decode(table.bytes(2))).toBe(long);
  });

  it('finds strings among many', () => {
    const table = new TermTable();
    for (let i = 0; i < 10_000; i++) {
      expect(table.add(`<http://example.org/${i}>`)).toBe(2 * i);
      expect(table.add(`"${i}é"`)).toBe((2 * i) + 1);
    }
    for (let i = 0; i < 10_000; i++) {
      expect(table.add(`<http://example.org/${i}>`)).toBe(2 * i);
      expect(table.add(`"${i}é"`)).toBe((2 * i) + 1);
    }
    expect(table.size).toBe(20_000);
  });

  it('tells apart strings of which the hashes are equal', () => {
    const mix = jest.spyOn(<any> TermTable, 'mix').mockReturnValue(7);
    const table = new TermTable();
    expect(table.add('<a>')).toBe(0);
    expect(table.add('<b>')).toBe(1);
    expect(table.add('<bb>')).toBe(2);
    expect(table.add('"é"')).toBe(3);
    expect(table.add('"è"')).toBe(4);
    expect(table.add('"éé"')).toBe(5);
    expect([ '<a>', '<b>', '<bb>', '"é"', '"è"', '"éé"' ].map(value => table.add(value))).toEqual([ 0, 1, 2, 3, 4, 5 ]);
    mix.mockRestore();
  });

  it('stores strings across chunks', () => {
    const table = new TermTable();
    const large = `"${'a'.repeat(5_000_000)}"`;
    const larger = `"${'b'.repeat(10_000_000)}"`;
    expect(table.add(large)).toBe(0);
    expect(table.add(`${large} `)).toBe(1);
    expect(table.add(larger)).toBe(2);
    expect(table.add('<c>')).toBe(3);
    expect(table.add(large)).toBe(0);
    expect(table.add(`${large} `)).toBe(1);
    expect(table.add(larger)).toBe(2);
    expect(decoder.decode(table.bytes(3))).toBe('<c>');
    expect(table.bytes(2)).toHaveLength(10_000_002);
  });

  it('sorts ids in the order of the UTF-8 bytes of their strings', () => {
    const values = [ '😀', '！', 'a', '', 'ab', 'abc', 'b', 'aa', 'a!', 'ba', 'bab', 'c', 'cb', 'ca', 'é', 'z' ];
    expect(sorted(new TermTable(), values)).toEqual(sortUtf8([ ...values ]));
    expect(sorted(new TermTable(), [ 'b', 'a' ])).toEqual([ 'a', 'b' ]);
    expect(sorted(new TermTable(), [])).toEqual([]);
  });

  it('sorts many strings with shared prefixes', () => {
    const values = Array.from({ length: 5_000 }, (_, i) => `<http://example.org/${(i * 7_919) % 5_000}>`);
    values.push('<http://example.org/', '<http://example.org/0', '<http://example.org/>', '"😀"', '"\uE000"');
    expect(sorted(new TermTable(), values)).toEqual(sortUtf8([ ...values ]));
  });

  it('sorts strings of which one ends where the others continue', () => {
    const values = Array.from({ length: 20 }, (_, i) => `x${String.fromCodePoint(122 - i)}`);
    // The middle string is the pivot, which ends after the shared byte
    values.splice(10, 0, 'x');
    expect(sorted(new TermTable(), values)).toEqual(sortUtf8([ ...values ]));
  });

  it('can be used again once released', () => {
    const table = new TermTable();
    table.add('<a>');
    table.add('<b>');
    table.release();
    expect(table.size).toBe(0);
    expect(table.byteLength).toBe(0);
    expect(table.add('<b>')).toBe(0);
    expect(decoder.decode(table.bytes(0))).toBe('<b>');
  });
});
