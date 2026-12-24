const BUFFER_SIZE = 65_536;

/**
 * Writes text to a stream in large chunks, waiting while the stream is full,
 * and stops quietly once the reader closes the stream, such as `head` in a pipeline.
 */
export class Output {
  private readonly stream: NodeJS.WritableStream;
  private buffer = '';
  private error: Error | undefined;
  private closedByReader = false;

  public constructor(stream: NodeJS.WritableStream) {
    this.stream = stream;
    stream.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EPIPE') {
        this.closedByReader = true;
      } else {
        this.error = error;
      }
    });
  }

  /**
   * If the reader closed the stream, after which nothing is written anymore.
   */
  public get closed(): boolean {
    return this.closedByReader;
  }

  /**
   * Add text to the buffer.
   * @return If the buffer is full, so that it should be flushed.
   */
  public append(text: string): boolean {
    this.buffer += text;
    return this.buffer.length >= BUFFER_SIZE;
  }

  /**
   * Write text, after the buffer.
   */
  public async write(text: string): Promise<void> {
    this.append(text);
    await this.flush();
  }

  /**
   * Write bytes, after the buffer.
   */
  public async writeBytes(bytes: Uint8Array): Promise<void> {
    await this.flush();
    await this.send(bytes);
  }

  /**
   * Write the buffer, and wait until the stream can take more.
   */
  public async flush(): Promise<void> {
    if (this.buffer.length > 0) {
      const text = this.buffer;
      this.buffer = '';
      await this.send(text);
    }
  }

  private async send(data: string | Uint8Array): Promise<void> {
    this.throwError();
    if (this.closedByReader) {
      return;
    }
    if (!this.stream.write(data)) {
      await new Promise<void>((resolve) => {
        const done = (): void => {
          this.stream.off('drain', done);
          this.stream.off('error', done);
          this.stream.off('close', done);
          resolve();
        };
        this.stream.on('drain', done);
        this.stream.on('error', done);
        this.stream.on('close', done);
      });
      this.throwError();
    }
  }

  private throwError(): void {
    if (this.error) {
      throw this.error;
    }
  }
}
