import type { IByteSource } from '../../lib/io/IByteSource';
import { speculate, SPECULATIVE_READ_COSTS } from '../../lib/io/speculate';

function createSource(readCost?: number): IByteSource {
  return {
    inMemory: false,
    readCost,
    getSize: async() => 0,
    read: async() => new Uint8Array(0),
    close: async() => {},
  };
}

describe('speculate', () => {
  it('does not speculate on sources without a read cost', () => {
    expect(speculate(createSource(), 1)).toBe(false);
  });

  it('lets the reads of a turn share a budget per source', () => {
    const budget = 100 * SPECULATIVE_READ_COSTS;
    const source = createSource(100);
    expect(speculate(source, budget * 0.6)).toBe(true);
    expect(speculate(source, budget * 0.6)).toBe(false);
    expect(speculate(source, budget * 0.4)).toBe(true);
    expect(speculate(source, 1)).toBe(false);
    expect(speculate(createSource(100), budget)).toBe(true);
  });

  it('gives each turn a new budget', async() => {
    const budget = 100 * SPECULATIVE_READ_COSTS;
    const source = createSource(100);
    expect(speculate(source, budget)).toBe(true);
    expect(speculate(source, 1)).toBe(false);
    await Promise.resolve();
    expect(speculate(source, budget)).toBe(true);
  });
});
