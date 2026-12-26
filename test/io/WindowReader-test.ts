import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import type { IByteSource } from '../../lib/io/IByteSource';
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

  it('reads windows of pages that other loads evict as soon as they are released', async() => {
    // A source that is read synchronously, as files are
    const source: IByteSource = {
      inMemory: false,
      getSize: async() => data.length,
      read: async(offset, length) => data.subarray(offset, offset + length),
      readInto(offset, target) {
        target.set(data.subarray(offset, offset + target.length));
        return target.length;
      },
      close: async() => {},
    };
    const region = new PagedRegion(source, new PageCache(0), 0, 100, 16);
    const window = new WindowReader(region).window(0, 10);
    // Loads another page before the window continues
    const other = region.ensure(64, 74);
    await expect(window).resolves.toEqual(data.subarray(0, 10));
    await other;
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
