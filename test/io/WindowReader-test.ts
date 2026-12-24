import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import { PageCache } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { WindowReader } from '../../lib/io/WindowReader';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';

describe('WindowReader', () => {
  const data = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
  const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), new PageCache(64), 0, 100, 16));

  it('reads windows', async() => {
    await expect(reader.window(90, 20)).resolves.toEqual(data.subarray(90));
    await expect(reader.window(100, 1)).rejects.toThrow(EndOfWindowError);
  });

  it('grows windows while parsing', async() => {
    const parser = jest.fn((window: Uint8Array) => {
      if (window.length < 30) {
        throw new EndOfWindowError();
      }
      return window[29];
    });
    await expect(reader.parse(0, parser, 8)).resolves.toBe(29);
    expect(parser).toHaveBeenCalledTimes(2);
  });

  it('throws other parser errors', async() => {
    await expect(reader.parse(0, () => {
      throw new Error('invalid');
    })).rejects.toThrow('invalid');
  });

  it('throws if the end is reached', async() => {
    await expect(reader.parse(0, () => {
      throw new EndOfWindowError();
    }, 8)).rejects.toThrow(EndOfWindowError);
  });
});
