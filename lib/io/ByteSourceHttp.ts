import type { IByteSource } from './IByteSource';

export const PREFIX_LENGTH = 131_072;

/**
 * Maximum number of bytes of one request that joins waiting reads.
 */
const MAX_JOINED_LENGTH = 16_777_216;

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
  /**
   * Maximum number of concurrent requests to the resource.
   * Further reads wait, and waiting reads that are less than `readCost / maxRequests` bytes apart
   * are joined into one request. Defaults to 64.
   */
  maxRequests?: number;
}

interface IWaitingRead {
  offset: number;
  length: number;
  resolve: (data: Uint8Array) => void;
  reject: (error: unknown) => void;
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
  private readonly maxRequests: number;
  private readonly joinGap: number;
  private active = 0;
  // Waiting reads by offset, and in order of arrival
  private readonly waiting: IWaitingRead[] = [];
  private readonly arrivals = new Set<IWaitingRead>();

  public constructor(url: string, options: IByteSourceHttpOptions = {}) {
    this.url = url;
    this.fetch = options.fetch ?? ((input, init) => fetch(input, init));
    this.headers = options.headers ?? {};
    this.readCost = options.readCost ?? 262_144;
    this.maxRequests = options.maxRequests ?? 64;
    // While requests wait for each other, another request costs about a share of a round trip
    this.joinGap = this.readCost / this.maxRequests;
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
    return new Promise((resolve, reject) => {
      const read = { offset, length, resolve, reject };
      this.waiting.splice(this.insertionIndex(offset), 0, read);
      this.arrivals.add(read);
      this.next();
    });
  }

  /**
   * Start requests for the oldest waiting reads while fewer than the maximum are active,
   * each joined with the waiting reads around it of which the gaps cost less than another request.
   */
  private next(): void {
    while (this.active < this.maxRequests && this.arrivals.size > 0) {
      const seed: IWaitingRead = this.arrivals.values().next().value!;
      let first = this.waiting.indexOf(seed, this.insertionIndex(seed.offset - 1));
      let last = first;
      let start = seed.offset;
      let end = seed.offset + seed.length;
      while (first > 0) {
        const read = this.waiting[first - 1];
        const joinedEnd = Math.max(end, read.offset + read.length);
        if (start - read.offset - read.length > this.joinGap || joinedEnd - read.offset > MAX_JOINED_LENGTH) {
          break;
        }
        first--;
        start = read.offset;
        end = joinedEnd;
      }
      while (last < this.waiting.length - 1) {
        const read = this.waiting[last + 1];
        const joinedEnd = Math.max(end, read.offset + read.length);
        if (read.offset - end > this.joinGap || joinedEnd - start > MAX_JOINED_LENGTH) {
          break;
        }
        last++;
        end = joinedEnd;
      }
      const reads = this.waiting.splice(first, last - first + 1);
      for (const read of reads) {
        this.arrivals.delete(read);
      }
      this.active++;
      this.request(start, end - start).then((data) => {
        for (const read of reads) {
          read.resolve(data.subarray(read.offset - start, read.offset - start + read.length));
        }
      }, (error: unknown) => {
        for (const read of reads) {
          read.reject(error);
        }
      }).finally(() => {
        this.active--;
        this.next();
      });
    }
  }

  /**
   * The index of the first waiting read with a larger offset.
   */
  private insertionIndex(offset: number): number {
    let low = 0;
    let high = this.waiting.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (this.waiting[middle].offset <= offset) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  }

  private async request(offset: number, length: number): Promise<Uint8Array> {
    if (this.fullBody) {
      return this.fullBody.subarray(offset, offset + length);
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

/**
 * The URL of a file next to the file at a URL, which adds a suffix to the path of the URL.
 * The query string and fragment are kept after it, as they may be needed to access the file, such as a token.
 * @param url An absolute or relative URL.
 * @param suffix The suffix, such as `.ranks`.
 */
export function appendToUrlPath(url: string, suffix: string): string {
  const end = url.search(/[?#]/u);
  return end < 0 ? `${url}${suffix}` : `${url.slice(0, end)}${suffix}${url.slice(end)}`;
}
