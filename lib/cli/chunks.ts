/**
 * A chunk of the bytes of a stream, which starts and ends at the start of a line, except at the end of the stream.
 */
export interface IStreamChunk {
  /**
   * The bytes, of which the buffer holds only these, so that it can be transferred to another thread.
   */
  bytes: Uint8Array;
  /**
   * The number of lines before the chunk in the stream.
   */
  line: number;
}

/**
 * Splits the bytes of a stream into chunks that start at the start of a line,
 * reading ahead a number of chunks while earlier ones are processed.
 */
export class StreamChunks {
  private readonly iterator: AsyncIterator<Uint8Array>;
  private readonly size: number;
  private readonly readAhead: number;
  private readonly ahead: Promise<IStreamChunk | undefined>[] = [];
  private last: Promise<unknown> = Promise.resolve();
  private rest = Buffer.alloc(0);
  private line = 0;
  private done = false;
  private error: Error | undefined;

  /**
   * @param stream The bytes.
   * @param size The approximate number of bytes of chunks, which end at the first start of a line after this many.
   * @param readAhead The number of chunks that are read before they are taken.
   */
  public constructor(stream: AsyncIterable<Uint8Array>, size: number, readAhead: number) {
    this.iterator = stream[Symbol.asyncIterator]();
    this.size = size;
    this.readAhead = Math.max(1, readAhead);
  }

  /**
   * Take the next chunk, or undefined if none are left.
   */
  public next(): Promise<IStreamChunk | undefined> {
    this.fill();
    const chunk = this.ahead.shift()!;
    this.fill();
    return chunk;
  }

  /**
   * Read ahead until a number of chunks are read, or the stream ends.
   * @param count The number of chunks.
   * @return If at least this many chunks are left.
   */
  public async peek(count: number): Promise<boolean> {
    while (this.ahead.length < count) {
      this.push();
    }
    return await this.ahead[count - 1] !== undefined;
  }

  private fill(): void {
    while (this.ahead.length < this.readAhead) {
      this.push();
    }
  }

  private push(): void {
    const chunk = this.last.then(() => this.read());
    // Errors are thrown when the chunk is taken
    this.last = chunk.catch(() => {});
    this.ahead.push(chunk);
  }

  private async read(): Promise<IStreamChunk | undefined> {
    // Chunks after an error would miss bytes
    if (this.error) {
      throw this.error;
    }
    try {
      return await this.readChunk();
    } catch (error: unknown) {
      this.error = <Error> error;
      throw error;
    }
  }

  private async readChunk(): Promise<IStreamChunk | undefined> {
    const parts: Uint8Array[] = [ this.rest ];
    let length = this.rest.length;
    let end = this.lineEnd(this.rest, 0);
    while (!this.done && end === 0) {
      const result = await this.iterator.next();
      if (result.done) {
        this.done = true;
      } else {
        end = this.lineEnd(result.value, length);
        parts.push(result.value);
        length += result.value.length;
      }
    }
    if (length === 0) {
      return undefined;
    }
    // A buffer of its own, which is not part of the pool of small buffers
    const all = Buffer.allocUnsafeSlow(length);
    let offset = 0;
    for (const part of parts) {
      all.set(part, offset);
      offset += part.length;
    }
    const cut = end > 0 ? end : length;
    this.rest = Buffer.from(all.subarray(cut));
    const bytes = all.subarray(0, cut);
    const line = this.line;
    this.line += countLineFeeds(bytes);
    return { bytes, line };
  }

  /**
   * The end of the first line feed in a part of a chunk that ends a line of which the end is at least the size,
   * or 0 if there is none.
   * @param part The part.
   * @param offset The position of the part in the chunk.
   */
  private lineEnd(part: Uint8Array, offset: number): number {
    const index = part.indexOf(10, Math.max(0, this.size - 1 - offset));
    return index >= 0 ? offset + index + 1 : 0;
  }
}

/**
 * Count the line feeds in bytes.
 */
export function countLineFeeds(bytes: Buffer): number {
  let count = 0;
  for (let index = bytes.indexOf(10); index >= 0; index = bytes.indexOf(10, index + 1)) {
    count++;
  }
  return count;
}
