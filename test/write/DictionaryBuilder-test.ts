import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { copyString, DictionaryBuilder } from '../../lib/write/DictionaryBuilder';

setFlagsFromString('--expose-gc');
const gc: () => void = runInNewContext('gc');

function heapUsed(): number {
  gc();
  return process.memoryUsage().heapUsed;
}

/**
 * Add terms that are slices of a text of the given size, which is no longer referenced once this returns.
 */
function addSlicedTerms(dictionary: DictionaryBuilder, size: number): void {
  const text = Array.from({ length: size / 32 }, (_, i) => `<http://example.org/${i}>`.padEnd(32)).join('');
  for (let i = 0; i < 1_000; i++) {
    const start = i * 32 * 1_024;
    dictionary.subject(text.slice(start, start + 32).trimEnd());
    dictionary.predicate(text.slice(start + 32, start + 64).trimEnd());
    dictionary.object(text.slice(start + 64, start + 96).trimEnd());
  }
}

describe('copyString', () => {
  it('returns an equal string', () => {
    expect(copyString('')).toBe('');
    expect(copyString('a')).toBe('a');
    expect(copyString('<http://example.org/😀>')).toBe('<http://example.org/😀>');
  });
});

describe('DictionaryBuilder', () => {
  it('does not keep the strings that the strings of new terms are slices of', () => {
    const size = 32 * 2 ** 20;
    const before = heapUsed();
    const dictionary = new DictionaryBuilder();
    addSlicedTerms(dictionary, size);

    expect(heapUsed() - before).toBeLessThan(size / 2);
    expect(dictionary.build()).toMatchObject({
      subjects: expect.arrayContaining([ '<http://example.org/0>' ]),
      predicates: expect.arrayContaining([ '<http://example.org/1>' ]),
      objects: expect.arrayContaining([ '<http://example.org/2>' ]),
    });
  });
});
