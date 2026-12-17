import { EndOfWindowError } from '../util/EndOfWindowError';
import { PinSet } from './PageCache';
import type { PagedRegion } from './PagedRegion';

/**
 * Reads byte windows of a full source region, for parsing variable-length metadata.
 */
export class WindowReader {
  public readonly region: PagedRegion;

  public constructor(region: PagedRegion) {
    this.region = region;
  }

  /**
   * Get up to the given number of bytes at the given offset.
   */
  public async window(offset: number, length: number): Promise<Uint8Array> {
    const end = Math.min(this.region.length, offset + length);
    if (offset >= end) {
      throw new EndOfWindowError();
    }
    // Pages are pinned, as other loads can evict them before this continues
    const pins = new PinSet();
    try {
      await this.region.ensure(offset, end, pins);
      return this.region.bytes(offset, end);
    } finally {
      pins.release();
    }
  }

  /**
   * Parse a structure of unknown length at the given offset, growing the window as needed.
   * @param offset Start offset.
   * @param parser Parser that throws an EndOfWindowError when the window is too small.
   * @param initialLength Initial window length.
   */
  public async parse<T>(offset: number, parser: (data: Uint8Array) => T, initialLength = 4_096): Promise<T> {
    let length = initialLength;
    for (;;) {
      const data = await this.window(offset, length);
      try {
        return parser(data);
      } catch (error: unknown) {
        if (!(error instanceof EndOfWindowError) || data.length < length) {
          throw error;
        }
        length *= 4;
      }
    }
  }
}
