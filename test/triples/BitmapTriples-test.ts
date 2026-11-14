import { PageCache } from '../../lib/io/PageCache';
import { BitmapTriples, TRIPLES_BITMAP } from '../../lib/triples/BitmapTriples';
import { createControlInformation, createReader } from '../util';

describe('BitmapTriples', () => {
  const cache = new PageCache(Number.POSITIVE_INFINITY);
  const bitmapOptions = { residentCache: cache, cache, pageSize: 64, residentSize: Number.POSITIVE_INFINITY };

  it('throws on unsupported formats', async() => {
    const reader = createReader(createControlInformation(4, '<other>', 'order=1;'));
    await expect(BitmapTriples.read(reader, 0, bitmapOptions, cache, 64))
      .rejects.toThrow('Unsupported HDT triples format <other>');
  });

  it('throws on unsupported orders', async() => {
    const reader = createReader(createControlInformation(4, TRIPLES_BITMAP, 'order=2;'));
    await expect(BitmapTriples.read(reader, 0, bitmapOptions, cache, 64))
      .rejects.toThrow('Unsupported HDT triples order 2, only SPO (1) is supported');
  });
});
