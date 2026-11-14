import { readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PageCache } from '../../lib/io/PageCache';
import { Bitmap } from '../../lib/structure/Bitmap';
import { LogArray } from '../../lib/structure/LogArray';
import { ChunkStorageMemory } from '../../lib/write/ChunkStorage';
import { ChunkStorageFile } from '../../lib/write/ChunkStorageFile';
import { PfcWriter } from '../../lib/write/PfcWriter';
import { BitmapStream, LogArrayStream, memoryPart } from '../../lib/write/StreamedParts';
import type { IHdtPart } from '../../lib/write/StreamedParts';

async function bytesOf(part: IHdtPart): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of part.chunks()) {
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  expect(bytes).toHaveLength(part.length);
  return bytes;
}

describe('LogArrayStream', () => {
  it('writes values like a log array, and copies them with fewer bits across chunks', async() => {
    const storage = new ChunkStorageMemory();
    const values = Array.from({ length: 600_000 }, (_, i) => (i * 7_919) % 1_000_003);
    const array = new LogArrayStream(33, await storage.createFile());
    for (const value of values) {
      array.push(value);
    }
    const copy = await array.copy(20, await storage.createFile());
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    const expected = async(bits: number): Promise<Buffer> =>
      Buffer.concat(await LogArray.fromValues(values, bits, cache).serialize());
    expect((await bytesOf(array.part())).equals(await expected(33))).toBe(true);
    expect((await bytesOf(copy.part())).equals(await expected(20))).toBe(true);
  });
});

describe('BitmapStream', () => {
  it('writes bitmaps', async() => {
    const bitmap = new BitmapStream(await new ChunkStorageMemory().createFile());
    for (const one of [ 1, 40, 41 ]) {
      bitmap.set(one);
    }
    const expected = Buffer.concat(Bitmap.fromOnes(50, [ 1, 40, 41 ]).serialize());
    await expect(bytesOf(bitmap.part(50))).resolves.toEqual(expected);
  });
});

describe('memoryPart', () => {
  it('has the length of its chunks', async() => {
    await expect(bytesOf(memoryPart([ new Uint8Array([ 1, 2 ]), new Uint8Array([ 3 ]) ]))).resolves
      .toEqual(Buffer.from([ 1, 2, 3 ]));
  });
});

describe('PfcWriter', () => {
  it('writes the same sections when strings and block offsets are appended to files', async() => {
    const storage = new ChunkStorageMemory();
    const strings = Array.from({ length: 5_000 }, (_, i) => `http://example.org/term/${String(i).padStart(6, '0')}`);
    const memory = new PfcWriter();
    const files = new PfcWriter({ text: await storage.createFile(), offsets: await storage.createFile() }, 64);
    expect(strings.length / 16).toBeGreaterThan(64 / 8);
    for (const string of strings) {
      const bytes = new TextEncoder().encode(string);
      memory.add(bytes);
      files.add(bytes);
    }
    await expect(bytesOf(await files.serialize())).resolves.toEqual(await bytesOf(await memory.serialize()));
  });
});

describe('ChunkStorageFile', () => {
  it('writes and reads temporary files in chunks, and removes them', async() => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-parts-'));
    const storage = new ChunkStorageFile(directory);
    const file = await storage.createFile();
    const bytes = Buffer.from(Array.from({ length: 2_500_000 }, (_, i) => i % 251));
    file.append(bytes.subarray(0, 1_000_000));
    file.append(bytes.subarray(1_000_000));
    const chunks: Uint8Array[] = [];
    for await (const chunk of file.read()) {
      chunks.push(chunk);
    }
    expect(chunks.length).toBeGreaterThan(1);
    expect(Buffer.concat(chunks).equals(bytes)).toBe(true);
    await file.remove();
    const [ temporary ] = readdirSync(directory);
    expect(readdirSync(join(directory, temporary))).toEqual([]);
    await storage.close();
    rmSync(directory, { recursive: true });
  });
});

describe('ChunkStorageMemory', () => {
  it('keeps temporary files in memory until they are removed', async() => {
    const file = await new ChunkStorageMemory().createFile();
    const bytes = new Uint8Array([ 1, 2 ]);
    file.append(bytes);
    bytes[0] = 9;
    expect([ ...<Iterable<Uint8Array>> file.read() ]).toEqual([ new Uint8Array([ 1, 2 ]) ]);
    await file.remove();
    expect([ ...<Iterable<Uint8Array>> file.read() ]).toEqual([]);
  });
});
