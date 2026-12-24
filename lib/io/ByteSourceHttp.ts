import type { IByteSource } from './IByteSource';

export const PREFIX_LENGTH = 131_072;

/**
 * Options for an HTTP byte source.
 */
export interface IByteSourceHttpOptions {
  /**
   * Custom fetch function, defaults to the global fetch.
   */
  fetch?: typeof fetch;
  /**
   * Additional request headers.
   */
  headers?: Record<string, string>;
  /**
   * The fixed cost of a request, as the number of bytes that could be transferred in the same time.
   * Defaults to 256 KiB, which is about 20 ms at 100 Mbit/s.
   */
  readCost?: number;
}

/**
 * A byte source over an HTTP(S) resource, using Range requests.
 * If the server does not support Range requests, the full response body is kept in memory.
 */
export class ByteSourceHttp implements IByteSource {
  public readonly inMemory = false;
  public readonly readCost: number;
  private readonly url: string;
  private readonly fetch: typeof fetch;
  private readonly headers: Record<string, string>;
  private size: number | undefined;
  private fullBody: Uint8Array | undefined;
  private prefix: Uint8Array | undefined;

  public constructor(url: string, options: IByteSourceHttpOptions = {}) {
    this.url = url;
    this.fetch = options.fetch ?? ((input, init) => fetch(input, init));
    this.headers = options.headers ?? {};
    this.readCost = options.readCost ?? 262_144;
  }

  public async getSize(): Promise<number> {
    if (this.size === undefined) {
      // The start of the file is needed anyway, and its response usually includes the size
      this.prefix = await this.read(0, PREFIX_LENGTH);
      if (this.size === undefined) {
        const response = await this.fetch(this.url, { method: 'HEAD', headers: this.headers });
        const length = response.headers.get('content-length');
        if (!response.ok || !length) {
          throw new Error(`Could not determine the size of ${this.url}`);
        }
        this.size = Number.parseInt(length, 10);
      }
    }
    return this.size;
  }

  public async read(offset: number, length: number): Promise<Uint8Array> {
    if (this.fullBody) {
      return this.fullBody.subarray(offset, offset + length);
    }
    if (this.prefix && offset + length <= this.prefix.length) {
      return this.prefix.subarray(offset, offset + length);
    }
    if (length <= 0 || (this.size !== undefined && offset >= this.size)) {
      return new Uint8Array(0);
    }
    const response = await this.fetch(this.url, {
      headers: { ...this.headers, range: `bytes=${offset}-${offset + length - 1}` },
    });
    if (response.status === 206) {
      const contentRange = response.headers.get('content-range');
      const total = contentRange ? /\/(\d+)\s*$/u.exec(contentRange) : null;
      if (total) {
        this.size = Number.parseInt(total[1], 10);
      }
      return new Uint8Array(await response.arrayBuffer());
    }
    if (response.status === 200) {
      this.fullBody = new Uint8Array(await response.arrayBuffer());
      this.size = this.fullBody.length;
      return this.fullBody.subarray(offset, offset + length);
    }
    if (response.status === 416) {
      await response.body?.cancel();
      return new Uint8Array(0);
    }
    await response.body?.cancel();
    throw new Error(`Could not read ${this.url} (HTTP status ${response.status})`);
  }

  public async close(): Promise<void> {
    this.fullBody = undefined;
    this.prefix = undefined;
  }
}
