import type { IStreamChunk } from '../../lib/cli/chunks';
import { countLineFeeds, StreamChunks } from '../../lib/cli/chunks';

async function* parts(...texts: string[]): AsyncGenerator<Uint8Array> {
  for (const text of texts) {
    yield Buffer.from(text);
  }
}

async function take(chunks: StreamChunks): Promise<{ text: string; line: number }[]> {
  const taken: { text: string; line: number }[] = [];
  for (let chunk = await chunks.next(); chunk; chunk = await chunks.next()) {
    taken.push({ text: Buffer.from(chunk.bytes).toString(), line: chunk.line });
  }
  return taken;
}

describe('StreamChunks', () => {
  it('splits streams at the first start of a line after the size', async() => {
    await expect(take(new StreamChunks(parts('a\nbb', 'b\ncc', 'c\n', 'dddd', 'd\ne'), 5, 1))).resolves.toEqual([
      { text: 'a\nbbb\n', line: 0 },
      // Parts without a line feed, and lines that start before the size
      { text: 'ccc\nddddd\n', line: 2 },
      // The last line of a stream does not need a line feed
      { text: 'e', line: 4 },
    ]);
    // Parts with multiple chunks
    await expect(take(new StreamChunks(parts('a\nb\nc\n'), 1, 1))).resolves.toEqual([
      { text: 'a\n', line: 0 },
      { text: 'b\n', line: 1 },
      { text: 'c\n', line: 2 },
    ]);
    await expect(take(new StreamChunks(parts('a\n', 'b\n'), 1, 1))).resolves.toEqual([
      { text: 'a\n', line: 0 },
      { text: 'b\n', line: 1 },
    ]);
    await expect(take(new StreamChunks(parts(), 1, 1))).resolves.toEqual([]);
    await expect(take(new StreamChunks(parts('', 'a'), 1, 1))).resolves.toEqual([{ text: 'a', line: 0 }]);
  });

  it('gives chunks with buffers of their own', async() => {
    const chunks = new StreamChunks(parts('a\nb'), 1, 1);
    const chunk = <IStreamChunk> await chunks.next();
    expect(chunk.bytes.byteOffset).toBe(0);
    expect(chunk.bytes.buffer.byteLength).toBeGreaterThanOrEqual(chunk.bytes.length);
    // Not shared with the rest of the stream, which is copied
    const next = <IStreamChunk> await chunks.next();
    expect(next.bytes.buffer).not.toBe(chunk.bytes.buffer);
  });

  it('reads ahead a number of chunks', async() => {
    let read = 0;
    async function* lines(): AsyncGenerator<Uint8Array> {
      for (let i = 0; i < 100; i++) {
        read++;
        yield Buffer.from(`${i}\n`);
      }
    }
    const chunks = new StreamChunks(lines(), 1, 2);
    await expect(chunks.next()).resolves.toEqual({ bytes: Buffer.from('0\n'), line: 0 });
    await new Promise(resolve => setImmediate(resolve));
    // The taken chunk, and 2 after it
    expect(read).toBe(3);
    await expect(chunks.next()).resolves.toEqual({ bytes: Buffer.from('1\n'), line: 1 });
    await new Promise(resolve => setImmediate(resolve));
    expect(read).toBe(4);
    // At least 1
    const single = new StreamChunks(lines(), 1, 0);
    read = 0;
    await single.next();
    await new Promise(resolve => setImmediate(resolve));
    expect(read).toBe(2);
  });

  it('fails for the chunk of an error, and the ones after it', async() => {
    async function* failing(): AsyncGenerator<Uint8Array> {
      yield Buffer.from('a\n');
      throw new Error('failed');
    }
    const chunks = new StreamChunks(failing(), 1, 3);
    await expect(chunks.next()).resolves.toEqual({ bytes: Buffer.from('a\n'), line: 0 });
    await expect(chunks.next()).rejects.toThrow('failed');
    await expect(chunks.next()).rejects.toThrow('failed');
  });

  it('counts line feeds', () => {
    expect(countLineFeeds(Buffer.from(''))).toBe(0);
    expect(countLineFeeds(Buffer.from('a\r\nb\n\nc'))).toBe(3);
  });
});
