import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import { StreamChunks } from '../../lib/cli/chunks';
import { CliError } from '../../lib/cli/errors';
import type { IInputOptions } from '../../lib/cli/inputs';
import type { IParallelOptions } from '../../lib/cli/parallel';
import { Pieces, serializeInputs } from '../../lib/cli/parallel';
import type { IPiece } from '../../lib/cli/parts';
import { countLines, deserializeError, readBytes, readRange, serializeError, writePieces } from '../../lib/cli/parts';
import { totalMemory } from '../../lib/dataset/files';
import { HdtDocument } from '../../lib/HdtDocument';
import { ChunkStorageFile } from '../../lib/write/ChunkStorageFile';
import { SharedTermTable } from '../../lib/write/SharedTermTable';
import { asset, temporaryDirectory } from './util';

const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const threads = require('node:worker_threads');
const partsModule = require('../../lib/cli/parts');
const catHdtModule = require('../../lib/write/catHdt');

const { Worker } = threads;
const issued = new Date('2026-01-01T00:00:00Z');

/**
 * Lines of N-Triples with blank nodes, escapes, comments, empty lines, and line endings with carriage returns.
 */
function ntriples(count: number, first = 0): string {
  const lines: string[] = [];
  for (let i = first; i < first + count; i++) {
    switch (i % 6) {
      case 0:
        lines.push(`<http://ex.org/s${i % 97}> <http://ex.org/p${i % 3}> "literal ${i % 50} \\"quoted\\" \u00E9" .`);
        break;
      case 1:
        lines.push(`_:b${i % 13} <http://ex.org/p> <http://ex.org/o${i % 31}> .`);
        break;
      case 2:
        lines.push(`<http://ex.org/s${i % 89}> <http://ex.org/q> "${i}"^^<http://www.w3.org/2001/XMLSchema#integer> .\r`);
        break;
      case 3:
        lines.push(i % 4 === 0 ? `# comment ${i}` : '');
        break;
      case 4:
        lines.push(`<http://ex.org/o${i % 31}> <http://ex.org/p> "text ${i % 7}"@en-GB .`);
        break;
      default:
        lines.push(`<http://ex.org/s${i}> <http://ex.org/p${i % 3}> _:b${i % 17} .`);
    }
  }
  return `${lines.join('\n')}\n`;
}

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const chunk of chunks) {
    parts.push(Buffer.from(chunk));
  }
  return Buffer.concat(parts);
}

async function messageOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: unknown) {
    return (<Error> error).message;
  }
  throw new Error('Expected an error');
}

describe('serializeInputs', () => {
  let directory: string;
  let temporary: string;
  let remove: () => Promise<void>;

  function inputOptions(stdin: string | Buffer | NodeJS.ReadableStream = ''): IInputOptions {
    const stream = typeof stdin === 'string' || Buffer.isBuffer(stdin) ? new PassThrough().end(stdin) : stdin;
    return { command: 'create', stdin: stream };
  }

  function serialize(
    inputs: string[],
    options: Partial<IParallelOptions> = {},
    stdin: string | Buffer | NodeJS.ReadableStream = '',
  ): Promise<Buffer> {
    return collect(serializeInputs(inputs, inputOptions(stdin), { threads: 4, issued, pieceSize: 512, ...options }));
  }

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
    // Temporary files of the main thread and workers are created here
    temporary = join(directory, 'tmp');
    await mkdir(temporary);
    jest.spyOn(os, 'tmpdir').mockReturnValue(temporary);
  });

  afterEach(async() => {
    jest.restoreAllMocks();
    const left = await readdir(temporary);
    await remove();
    if (left.length > 0) {
      throw new Error(`Temporary files were left: ${left.join(', ')}`);
    }
  });

  it('writes an HDT file of a file in a single thread', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(3_000));
    await expect(HdtDocument.fromBuffer(await serialize([ data ], { threads: 1 }))
      .then(document => document.triples.numTriples)).resolves.toBeGreaterThan(2_000);
  });

  // Starting workers takes long on busy machines, so each case has its own time budget
  it.each(<[string, Partial<IParallelOptions>][]> [
    [ '2 threads', { threads: 2 }],
    [ '3 threads', { threads: 3 }],
    [ '6 threads', { threads: 6 }],
    // Triples that exceed the memory budget are written in chunks, which are merged
    [ 'workers that exceed their memory budget', { threads: 2, memoryBudget: 100_000 }],
    // Files of less than 4 pieces are read by a single thread
    [ 'files of less than 4 pieces', { threads: 2, pieceSize: 1_000_000 }],
    [ 'the default piece size', { threads: 2, pieceSize: undefined }],
  ])('writes the same HDT file as a single thread with %s, splitting files into pieces', async(_, options) => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(3_000));
    const expected = await serialize([ data ], { threads: 1 });
    await expect(serialize([ data ], options)).resolves.toEqual(expected);
  });

  it('writes the same HDT file of standard input, gzip, N-Quads, HDT files, and formats of rdf-parse', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(1_000));
    await writeFile(join(directory, 'more.nt.gz'), gzipSync(ntriples(500, 700)));
    await writeFile(join(directory, 'graphs.nq'), '<http://ex.org/x> <http://ex.org/p> "q" <http://ex.org/g> .\n');
    // Without blank nodes, of which rdf-parse generates other labels each time
    await writeFile(join(directory, 'data.ttl'), '@prefix ex: <http://ex.org/> .\nex:a ex:p ex:b, "c"@en ; ex:q <c> .\n');
    const inputs = [
      join(directory, 'data.ttl'),
      data,
      '-',
      join(directory, 'more.nt.gz'),
      join(directory, 'graphs.nq'),
      // With both "x" and "x"^^xsd:string of hdt-cpp, which are the same term when written from quads
      asset('edge.hdt'),
    ];
    const stdin = ntriples(300, 2_000);
    const expected = await serialize(inputs, { threads: 1 }, stdin);
    await expect(serialize(inputs, {}, stdin)).resolves.toEqual(expected);
    await expect(serialize(inputs, { threads: 2 }, stdin)).resolves.toEqual(expected);
    // With a single input of workers next to the main thread
    await expect(serialize([ '-', asset('edge.hdt') ], {}, stdin)).resolves
      .toEqual(await serialize([ '-', asset('edge.hdt') ], { threads: 1 }, stdin));
  });

  it.each(<[string, Partial<IParallelOptions>][]> [
    [ '2 threads', { threads: 2 }],
    [ '6 threads', { threads: 6 }],
    [ 'the default piece size', { threads: 2, pieceSize: undefined }],
  ])('writes the same HDT file of standard input and compressed files as one thread with %s', async(_, options) => {
    // Blank nodes with the same label in different pieces are the same
    const text = `_:x <http://ex.org/p> "first" .\n${ntriples(3_000)}_:x <http://ex.org/p> "last" .`;
    await writeFile(join(directory, 'data.nt'), text);
    await writeFile(join(directory, 'data.nt.gz'), gzipSync(text));
    const expected = await serialize([ join(directory, 'data.nt') ], { threads: 1 });
    const chunks = jest.spyOn(StreamChunks.prototype, 'next');
    await expect(serialize([ join(directory, 'data.nt.gz') ], options)).resolves.toEqual(expected);
    // Split into pieces, unless they are larger than the input
    expect(chunks.mock.calls.length).toBeGreaterThan('pieceSize' in options ? 1 : 100);
    await expect(serialize([ '-' ], options, text)).resolves.toEqual(expected);
    // Standard input that is compressed, in parts that are smaller than the bytes that tell it
    await expect(serialize([ '-' ], options, gzipSync(text))).resolves.toEqual(expected);
    const gzip = gzipSync(text);
    await expect(serialize([ '-' ], options, Readable.from([ gzip.subarray(0, 1), gzip.subarray(1) ]))).resolves
      .toEqual(expected);
    // Standard input with an encoding
    await expect(serialize([ '-' ], options, Readable.from([ text ]))).resolves.toEqual(expected);
  });

  it('reads small compressed files and standard input in the main thread if they are the only input', async() => {
    const text = ntriples(100);
    await writeFile(join(directory, 'data.nt.gz'), gzipSync(text));
    const workers = jest.spyOn(threads, 'Worker')
      .mockImplementation((path: any, options: any) => new Worker(path, options));
    const expected = await serialize([ '-' ], { threads: 1 }, text);
    await expect(serialize([ join(directory, 'data.nt.gz') ], { pieceSize: 1_000_000 })).resolves.toEqual(expected);
    await expect(serialize([ '-' ], { pieceSize: 1_000_000 }, text)).resolves.toEqual(expected);
    // With the numbers of lines in errors, of which the bytes are read in pieces
    await expect(messageOf(serialize([ '-' ], { pieceSize: 1_000 }, `${ntriples(20)}<a> <b> .\n`))).resolves
      .toBe('standard input, line 21: Expected the object');
    expect(workers).not.toHaveBeenCalled();
    // Larger ones are read by workers
    await expect(serialize([ join(directory, 'data.nt.gz') ])).resolves.toEqual(expected);
    expect(workers).toHaveBeenCalledTimes(4);
    // With a small young generation, which they would otherwise each fill with garbage
    expect(workers).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      resourceLimits: { maxYoungGenerationSizeMb: 16 },
    }));
  });

  it('writes the same HDT file as a single thread of compressed N-Quads, and of empty standard input', async() => {
    const text = '<http://ex.org/x> <http://ex.org/p> "q" <http://ex.org/g> .\n<http://ex.org/y> <http://ex.org/p> "q" .\n';
    await writeFile(join(directory, 'graphs.nq.gz'), gzipSync(text.repeat(100)));
    const inputs = [ join(directory, 'graphs.nq.gz'), '-' ];
    await expect(serialize(inputs, { pieceSize: 100 })).resolves.toEqual(await serialize(inputs, { threads: 1 }));
    await expect(serialize([ '-' ])).resolves.toEqual(await serialize([ '-' ], { threads: 1 }));
  });

  it('reports errors of compressed files and standard input as a single thread does', async() => {
    const bad = `${ntriples(1_000)}<a> <b> .\n${ntriples(1_000)}`;
    await writeFile(join(directory, 'bad.nt.gz'), gzipSync(bad));
    await writeFile(join(directory, 'corrupt.nt.gz'), 'not gzip');
    const cases: [string, string | Buffer][] = [
      [ join(directory, 'bad.nt.gz'), '' ],
      [ join(directory, 'corrupt.nt.gz'), '' ],
      [ join(directory, 'missing.nt.gz'), '' ],
      [ '-', bad ],
      [ '-', gzipSync(bad) ],
      [ '-', Buffer.from([ 0x1F, 0x8B, 1, 2, 3 ]) ],
    ];
    const messages: string[] = [];
    for (const [ input, stdin ] of cases) {
      const expected = await messageOf(serialize([ input ], { threads: 1 }, stdin));
      await expect(messageOf(serialize([ input ], {}, stdin))).resolves.toBe(expected);
      messages.push(expected);
    }
    expect(messages).toEqual([
      `${join(directory, 'bad.nt.gz')}, line 1001: Expected the object`,
      `${join(directory, 'corrupt.nt.gz')}: incorrect header check`,
      expect.stringMatching(/^.*missing\.nt\.gz: ENOENT/u),
      'standard input, line 1001: Expected the object',
      'standard input, line 1001: Expected the object',
      expect.stringMatching(/^standard input: /u),
    ]);
  });

  it('stops reading inputs of the main thread once a worker fails', async() => {
    await writeFile(join(directory, 'bad.nt'), '<a> <b> .\n');
    const data = join(directory, 'data.ttl');
    const turtle = new PassThrough();
    const createReadStream = fs.createReadStream;
    jest.spyOn(fs, 'createReadStream').mockImplementation((path: any, ...args: any[]) =>
      path === data ? turtle : createReadStream(path, ...args));
    const result = collect(serializeInputs([ join(directory, 'bad.nt'), data ], inputOptions(), { threads: 2 }));
    const state = { settled: false };
    const message = messageOf(result).finally(() => {
      state.settled = true;
    });
    // The main thread continues until its next batch of quads is read after the failure
    for (let i = 0; !state.settled; i++) {
      turtle.write(`<http://ex.org/s${i}> <http://ex.org/p> <http://ex.org/o> .\n`.repeat(100));
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    await expect(message).resolves.toBe(`${join(directory, 'bad.nt')}, line 1: Expected the object`);
  });

  it('leaves workers without pieces if other workers took them', async() => {
    // Pieces end at the start of a line, so lines that are longer than pieces result in fewer pieces than expected
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(4));
    await expect(serialize([ data ], { threads: 6, pieceSize: 20 })).resolves
      .toEqual(await serialize([ data ], { threads: 1 }));
    // Also while the main thread reads inputs that can not be split
    const turtle = join(directory, 'data.ttl');
    await writeFile(turtle, '<http://ex.org/x> <http://ex.org/p> "t" .\n');
    await expect(serialize([ data, turtle ], { threads: 6, pieceSize: 20 })).resolves
      .toEqual(await serialize([ data, turtle ], { threads: 1 }));
  });

  it('reports errors with the number of the line in the file', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, `${ntriples(1_000)}<a> <b> .\n${ntriples(1_000)}`);
    const expected = await messageOf(serialize([ data ], { threads: 1 }));
    expect(expected).toBe(`${data}, line 1001: Expected the object`);
    await expect(messageOf(serialize([ data ]))).resolves.toBe(expected);
    // Also in the first piece
    await writeFile(data, `<a> <b> .\n${ntriples(1_000)}`);
    await expect(messageOf(serialize([ data ]))).resolves.toBe(`${data}, line 1: Expected the object`);
  });

  it('reports errors of inputs as a single thread does', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(1_000));
    await writeFile(join(directory, 'bad.nt.gz'), gzipSync(`${ntriples(10)}<a> .\n`));
    await mkdir(join(directory, 'directory.nt'));
    for (const input of [ 'bad.nt.gz', 'missing.nt', 'missing.hdt', 'directory.nt' ]) {
      const inputs = [ data, join(directory, input) ];
      const expected = await messageOf(serialize(inputs, { threads: 1 }));
      await expect(messageOf(serialize(inputs))).resolves.toBe(expected);
    }
    // Errors of the main thread
    const expected = await messageOf(serialize([ data, '-' ], { threads: 1 }, '<a> <b> .\n'));
    expect(expected).toBe('standard input, line 1: Expected the object');
    await expect(messageOf(serialize([ data, '-' ], {}, '<a> <b> .\n'))).resolves.toBe(expected);
    await expect(messageOf(serialize([ data, '-', '-' ]))).resolves.toBe('Standard input can only be read once');
  });

  it('stops reading standard input once a worker fails', async() => {
    await writeFile(join(directory, 'bad.nt'), '<a> <b> .\n');
    const stdin = new PassThrough();
    const result = collect(serializeInputs([ join(directory, 'bad.nt'), '-' ], inputOptions(stdin), { threads: 2 }));
    const state = { settled: false };
    const message = messageOf(result).finally(() => {
      state.settled = true;
    });
    // Standard input continues until its next quad is read after the failure
    for (let i = 0; !state.settled; i++) {
      stdin.write(ntriples(1, i));
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    await expect(message).resolves.toBe(`${join(directory, 'bad.nt')}, line 1: Expected the object`);
  });

  it('writes a file per thread if shared memory cannot be reserved', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(3_000));
    const expected = await serialize([ data ], { threads: 1 });
    const allocate = jest.spyOn(SharedTermTable, 'allocate').mockImplementation(() => {
      throw new RangeError('Array buffer allocation failed');
    });
    await expect(serialize([ data ], { threads: 2 })).resolves.toEqual(expected);
    expect(allocate).toHaveBeenCalledTimes(1);
    // Maps of ids of the files of threads are compact beyond half of the memory, or of the memory budget if more
    const cat = jest.spyOn(catHdtModule, 'catHdt');
    // Files of threads are written at the same time, so they share that memory
    const writePart = jest.spyOn(partsModule, 'writePart');
    await expect(serialize([ data ], { threads: 2, memoryBudget: 100_000 })).resolves.toEqual(expected);
    expect(cat).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ maxIdMapBytes: totalMemory() / 2 }));
    const [[ , , share, maxIdMapBytes ]] = <[string, string, number, number][]> writePart.mock.calls;
    expect(share).toBeLessThan(100_000);
    expect(maxIdMapBytes).toBeCloseTo(totalMemory() / 2 * share / 100_000);
  });

  it('reports errors of writing chunks of workers that exceed their memory budget', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(3_000));
    jest.spyOn(ChunkStorageFile.prototype, 'store').mockRejectedValue(new Error('disk full'));
    await expect(messageOf(serialize([ data ], { threads: 2, memoryBudget: 100_000 }))).resolves.toBe('disk full');
  });

  it('reports errors of workers that write chunks of workers that exceed their memory budget', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(3_000));
    // Chunks can not be written in a file
    const file = join(temporary, 'file');
    await writeFile(file, '');
    jest.spyOn(fsPromises, 'mkdtemp').mockResolvedValueOnce(file);
    await expect(messageOf(serialize([ data ], { threads: 2, memoryBudget: 100_000 }))).resolves
      .toMatch(/ENOTDIR/u);
    jest.restoreAllMocks();
    jest.spyOn(os, 'tmpdir').mockReturnValue(temporary);
    jest.spyOn(threads, 'Worker').mockImplementation((path: any, options: any) =>
      new Worker(options.workerData.chunks ? join(__dirname, 'missing-worker.js') : path, options));
    await expect(serialize([ data ], { threads: 2, memoryBudget: 100_000 })).rejects.toThrow(/Cannot find module/u);
  });

  it('reports files that can not be split', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(1_000));
    const open = fsPromises.open;
    jest.spyOn(fsPromises, 'open').mockImplementation(async(path: any, ...args: any[]) => {
      if (path === data) {
        throw new Error('cannot open');
      }
      return open(path, ...args);
    });
    await expect(messageOf(serialize([ data ]))).resolves.toBe(`${data}: cannot open`);
  });

  it.each([
    [ 'fail to start', join(__dirname, 'missing-worker.js'), /Cannot find module/u ],
    [ 'stop without a result', join(__dirname, '..', 'dataset', 'silent-worker.cjs'), /A worker stopped without/u ],
  ])('fails if workers %s', async(_name, script, message) => {
    const data = join(directory, 'data.nt');
    await writeFile(data, ntriples(1_000));
    jest.spyOn(threads, 'Worker').mockImplementation((path: any, options: any) => new Worker(script, options));
    await expect(serialize([ data ])).rejects.toThrow(message);
  });
});

describe('Pieces', () => {
  let directory: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
  });

  afterEach(async() => {
    jest.restoreAllMocks();
    await remove();
  });

  async function take(pieces: Pieces): Promise<IPiece[]> {
    const taken: IPiece[] = [];
    for (let piece = await pieces.next(); piece; piece = await pieces.next()) {
      taken.push(piece);
    }
    return taken;
  }

  it('splits files at the start of lines, including lines that are longer than a read', async() => {
    const text = `${'a'.repeat(100)}\n${'b'.repeat(70_000)}\n\n${'c'.repeat(150)}\nd\ne`;
    const data = join(directory, 'data.nt');
    await writeFile(data, text);
    const pieces = new Pieces([{ input: 'a.hdt' }, { input: data, size: text.length }, { input: 'b.nt.gz' }], 100);
    // Taken at once, which is handled one after another
    const taken = await Promise.all([ pieces.next(), pieces.next(), pieces.next(), pieces.next(), pieces.next() ]);
    expect(taken).toEqual([
      { input: 'a.hdt' },
      { input: data, start: 0, end: 101 },
      { input: data, start: 101, end: 70_102 },
      // The last piece of a file is not much smaller than the others
      { input: data, start: 70_102, end: text.length },
      { input: 'b.nt.gz' },
    ]);
    await expect(pieces.next()).resolves.toBeUndefined();
    await pieces.close();
  });

  it('splits files that end with a line feed', async() => {
    const text = `${'a'.repeat(99)}\n${'b'.repeat(99)}\n`;
    const data = join(directory, 'data.nt');
    await writeFile(data, text);
    await expect(take(new Pieces([{ input: data, size: text.length }], 100))).resolves.toEqual([
      { input: data, start: 0, end: 100 },
      { input: data, start: 100, end: 200 },
    ]);
    // Without a line feed after the position
    await expect(take(new Pieces([{ input: data, size: text.length }], 101))).resolves.toEqual([
      { input: data, start: 0, end: 200 },
    ]);
  });

  it('splits streams into pieces of their bytes', async() => {
    const stdin = Readable.from([ 'a\n', 'b\nc' ]);
    const pieces = new Pieces([{ input: '-', stream: true }, { input: 'a.hdt' }], 1, { command: 'create', stdin }, 2);
    await expect(take(pieces)).resolves.toEqual([
      { input: '-', bytes: Buffer.from('a\n'), line: 0 },
      { input: '-', bytes: Buffer.from('b\n'), line: 1 },
      { input: '-', bytes: Buffer.from('c'), line: 2 },
      { input: 'a.hdt' },
    ]);
  });

  it('stops reading streams once they are closed', async() => {
    const stdin = new PassThrough();
    const pieces = new Pieces([{ input: '-', stream: true }], 1, { command: 'create', stdin });
    const piece = pieces.next();
    stdin.write('a');
    await new Promise(resolve => setTimeout(resolve, 10));
    await pieces.close();
    await expect(piece).rejects.toThrow(/^standard input: /u);
    expect(stdin.destroyed).toBe(true);
    await expect(pieces.next()).resolves.toBeUndefined();
  });

  it('closes files that are split once they are closed', async() => {
    const text = `${'a'.repeat(99)}\n`.repeat(10);
    const data = join(directory, 'data.nt');
    await writeFile(data, text);
    const pieces = new Pieces([{ input: data, size: text.length }], 100);
    await expect(pieces.next()).resolves.toEqual({ input: data, start: 0, end: 100 });
    await pieces.close();
    await expect(pieces.next()).resolves.toBeUndefined();
  });
});

describe('parts', () => {
  let directory: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
  });

  afterEach(async() => {
    await remove();
  });

  async function strings(path: string, start: number, end: number): Promise<string[]> {
    const all: string[] = [];
    for await (const batch of readRange(path, start, end)) {
      all.push(...batch);
    }
    return all;
  }

  it('write HDT files of pieces unless there are none', async() => {
    const data = join(directory, 'data.nt');
    const text = ntriples(30);
    await writeFile(data, text);
    const task = {
      output: join(directory, 'part.hdt'),
      directory,
      memoryBudget: 1_000_000,
      maxIdMapBytes: 1_000_000,
      inputOptions: { command: 'create' },
    };
    await expect(writePieces(task, async() => undefined)).resolves.toBe(false);
    await expect(readdir(directory)).resolves.toEqual([ 'data.nt' ]);
    const middle = text.indexOf('\n', 100) + 1;
    const pieces: IPiece[] = [
      { input: data, start: 0, end: middle },
      { input: data, start: middle, end: Buffer.byteLength(text) },
      { input: asset('edge.nt') },
    ];
    await expect(writePieces(task, async() => pieces.shift())).resolves.toBe(true);
    const document = await HdtDocument.fromFile(task.output);
    const expected = await HdtDocument.fromBuffer(new Uint8Array(await collect(serializeInputs(
      [ data, asset('edge.nt') ],
      { command: 'create', stdin: process.stdin },
      { threads: 1 },
    ))));
    expect(document.triples.numTriples).toBe(expected.triples.numTriples);
    await document.close();
  });

  it('read byte ranges of N-Triples files', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, '<a> <b> <c> .\n<a> <b> <d> .\n<a> <b> .\n');
    await expect(strings(data, 0, 28)).resolves.toEqual([ 'a', 'b', 'c', 'a', 'b', 'd' ]);
    await expect(strings(data, 14, 14)).resolves.toEqual([]);
    await expect(strings(data, 14, 38)).rejects.toThrow(new CliError(`${data}, line 3: Expected the object`));
    await expect(strings(join(directory, 'missing.nt'), 0, 10)).rejects
      .toThrow(`${join(directory, 'missing.nt')}: ENOENT`);
  });

  it('write HDT files of the bytes of pieces of streams', async() => {
    const text = ntriples(30);
    const task = {
      output: join(directory, 'part.hdt'),
      directory,
      memoryBudget: 1_000_000,
      maxIdMapBytes: 1_000_000,
      inputOptions: { command: 'create' },
    };
    const middle = text.indexOf('\n', 100) + 1;
    const pieces: IPiece[] = [
      { input: '-', bytes: Buffer.from(text.slice(0, middle)), line: 0 },
      { input: '-', bytes: Buffer.from(text.slice(middle)), line: 3 },
    ];
    await expect(writePieces(task, async() => pieces.shift())).resolves.toBe(true);
    const document = await HdtDocument.fromFile(task.output);
    const expected = await HdtDocument.fromBuffer(new Uint8Array(await collect(serializeInputs(
      [ '-' ],
      { command: 'create', stdin: new PassThrough().end(text) },
      { threads: 1 },
    ))));
    expect(document.triples.numTriples).toBe(expected.triples.numTriples);
    await document.close();
  });

  it('read the bytes of N-Triples', async() => {
    async function read(bytes: Buffer, lines: number): Promise<string[]> {
      const all: string[] = [];
      for await (const batch of readBytes('standard input', bytes, lines)) {
        all.push(...batch);
      }
      return all;
    }
    await expect(read(Buffer.from('<a> <b> <c> .\n'), 0)).resolves.toEqual([ 'a', 'b', 'c' ]);
    // Characters of which the bytes are decoded in different parts
    const literal = `"${'x'.repeat(65_536 - 10)}\u00E9\u{1F600}"`;
    await expect(read(Buffer.from(`<a> <b> ${literal} .\n`), 0)).resolves.toEqual([ 'a', 'b', literal ]);
    await expect(read(Buffer.from('<a> <b> <c> .\n<a> <b> .\n'), 10)).rejects
      .toThrow(new CliError('standard input, line 12: Expected the object'));
  });

  it('count lines', async() => {
    const data = join(directory, 'data.nt');
    await writeFile(data, `${'a\n'.repeat(1_000_000)}b`);
    await expect(countLines(data, 0)).resolves.toBe(0);
    await expect(countLines(data, 2_000_000)).resolves.toBe(1_000_000);
    await expect(countLines(data, 1_999_999)).resolves.toBe(999_999);
    await expect(countLines(data, 3_000_000)).resolves.toBe(1_000_000);
  });

  it('send errors between threads', () => {
    expect(deserializeError(serializeError(new CliError('failed', 3)))).toEqual(new CliError('failed', 3));
    expect(deserializeError(serializeError(new CliError('failed', 3)))).toBeInstanceOf(CliError);
    const error = Object.assign(new Error('missing'), { code: 'ENOENT' });
    expect(deserializeError(serializeError(error))).toMatchObject({ message: 'missing', code: 'ENOENT' });
    expect(deserializeError(serializeError(error))).not.toBeInstanceOf(CliError);
  });
});
