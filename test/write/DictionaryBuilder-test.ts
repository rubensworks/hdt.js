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
      shared: { numStrings: 0 },
      subjects: { numStrings: 1_000 },
      predicates: { numStrings: 1_000 },
      objects: { numStrings: 1_000 },
    });
  });

  it('returns the memory of the terms once built', () => {
    const dictionary = new DictionaryBuilder();
    addSlicedTerms(dictionary, 32 * 2 ** 20);
    for (let i = 0; i < 200_000; i++) {
      dictionary.object(`<http://example.org/many/${i}>`);
    }
    gc();
    const before = process.memoryUsage().arrayBuffers;
    dictionary.build();
    // The memory of buffers is returned while sweeping, which the next collection finishes
    gc();
    gc();
    // The terms took chunks of 8 MiB together
    expect(process.memoryUsage().arrayBuffers).toBeLessThan(before - 4_000_000);
    expect(dictionary.estimatedBytes).toBe(0);
  });
});
