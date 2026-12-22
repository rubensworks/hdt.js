import { mkdtemp, open, rm, stat } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import type * as RDF from '@rdfjs/types';
import { HdtDocument } from '../HdtDocument';
import { catHdt } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { defaultMemoryBudget, serializeHdt } from '../write/serializeHdt';
import type { IHdtHeaderOptions } from '../write/writeHdt';
import { CliError } from './errors';
import type { IInputOptions } from './inputs';
import { checkStandardInput, inputFormat, readInputs } from './inputs';
import type { IPartTask, IPiece, ISerializedError } from './parts';
import { deserializeError, writePart } from './parts';

/**
 * Options for serializing inputs in parallel.
 */
export interface IParallelOptions extends IHdtHeaderOptions {
  /**
   * The number of threads, of which one is the main thread if it reads inputs itself.
   */
  threads: number;
  /**
   * The approximate maximum number of bytes of memory for collecting triples, over all threads.
   */
  memoryBudget?: number;
  /**
   * The approximate number of bytes of the pieces in which files are split,
   * which are only split if they are at least 4 times as large. Defaults to 8 MiB.
   */
  pieceSize?: number;
}

/**
 * A message from a worker.
 */
interface IWorkerMessage {
  next?: boolean;
  written?: boolean;
  error?: ISerializedError;
}

const PIECE_SIZE = 8_388_608;
// Files are split if they have at least this many pieces, since smaller ones are not written faster in parallel
const MINIMUM_PIECES = 4;
// Number of bytes that are read at once when finding the start of a line
const READ_SIZE = 65_536;

/**
 * Splits inputs into pieces that workers take one after another.
 */
export class Pieces {
  private readonly inputs: { input: string; size?: number }[];
  private readonly pieceSize: number;
  private file: FileHandle | undefined;
  private position = 0;
  private pending: Promise<unknown> = Promise.resolve();

  /**
   * @param inputs The inputs, with the size of those that can be split at the start of lines.
   * @param pieceSize The approximate number of bytes of pieces of inputs that are split.
   */
  public constructor(inputs: { input: string; size?: number }[], pieceSize: number) {
    this.inputs = [ ...inputs ];
    this.pieceSize = pieceSize;
  }

  /**
   * Take the next piece, or undefined if none are left.
   */
  public next(): Promise<IPiece | undefined> {
    const piece = this.pending.then(() => this.take());
    this.pending = piece.catch(() => {});
    return piece;
  }

  /**
   * Release all resources, after which no pieces are left.
   */
  public async close(): Promise<void> {
    await this.pending;
    this.inputs.length = 0;
    await this.file?.close();
    this.file = undefined;
  }

  private async take(): Promise<IPiece | undefined> {
    const current = this.inputs[0];
    if (!current) {
      return undefined;
    }
    if (current.size === undefined) {
      this.inputs.shift();
      return { input: current.input };
    }
    const start = this.position;
    let end: number;
    try {
      this.file ??= await open(current.input);
      end = await this.lineStart(start + this.pieceSize, current.size);
    } catch (error: unknown) {
      throw new CliError(`${current.input}: ${(<Error> error).message}`);
    }
    // The last piece of a file is not much smaller than the others
    if (current.size - end < this.pieceSize / 2) {
      end = current.size;
    }
    if (end === current.size) {
      this.inputs.shift();
      await this.file.close();
      this.file = undefined;
      this.position = 0;
    } else {
      this.position = end;
    }
    return { input: current.input, start, end };
  }

  /**
   * Find the first start of a line at or after a position in the current file, or its size if there is none.
   */
  private async lineStart(position: number, size: number): Promise<number> {
    const buffer = Buffer.alloc(READ_SIZE);
    // A line starts at the position if the byte before it is a line feed
    for (let offset = position - 1, bytesRead = 1; offset < size && bytesRead > 0; offset += bytesRead) {
      ({ bytesRead } = await this.file!.read(buffer, 0, READ_SIZE, offset));
      const index = buffer.subarray(0, bytesRead).indexOf(10);
      if (index >= 0) {
        return offset + index + 1;
      }
    }
    return size;
  }
}

/**
 * Serialize the quads of RDF files, HDT files, or URLs of HDT files into an HDT file, where `-` is standard input,
 * as `serializeHdt(readInputs(inputs, inputOptions))` does, with the same result.
 * With multiple threads, files of N-Triples and N-Quads are split into pieces, which workers read together with
 * other inputs except standard input and formats of rdf-parse, which the main thread reads.
 * Each of them writes an HDT file, which are merged at the end.
 * @param inputs The inputs.
 * @param inputOptions The options of reading the inputs.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* serializeInputs(
  inputs: string[],
  inputOptions: IInputOptions,
  options: IParallelOptions,
): AsyncGenerator<Uint8Array> {
  const memoryBudget = options.memoryBudget ?? defaultMemoryBudget();
  const plan = options.threads > 1 ? await planWorkers(inputs, inputOptions, options) : undefined;
  if (!plan) {
    yield* serializeHdt(readInputs(inputs, inputOptions), {
      memoryBudget,
      baseIri: options.baseIri,
      issued: options.issued,
    });
    return;
  }
  const directory = await mkdtemp(join(tmpdir(), 'hdt-js-'));
  try {
    const share = memoryBudget / (plan.workers + (plan.main.length > 0 ? 1 : 0));
    const parts = await writeParts(plan, directory, share, inputOptions);
    yield* mergeParts(parts, directory, memoryBudget, options);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Which inputs are read by workers and which by the main thread.
 */
interface IPlan {
  pieces: Pieces;
  workers: number;
  /**
   * The inputs of the main thread, which are standard input and formats of rdf-parse.
   */
  main: string[];
}

/**
 * Plan which inputs workers read, unless one thread would read all of them.
 */
async function planWorkers(
  inputs: string[],
  inputOptions: IInputOptions,
  options: IParallelOptions,
): Promise<IPlan | undefined> {
  checkStandardInput(inputs, inputOptions.command);
  const pieceSize = Math.max(1, options.pieceSize ?? PIECE_SIZE);
  const main: string[] = [];
  const pieces: { input: string; size?: number }[] = [];
  let count = 0;
  for (const input of inputs) {
    const format = inputFormat(input, inputOptions);
    if (format.stdin || (!format.hdt && !format.native)) {
      main.push(input);
    } else {
      const size = format.native && !format.compressed ? await fileSize(input) : undefined;
      const split = size !== undefined && size >= MINIMUM_PIECES * pieceSize;
      pieces.push({ input, size: split ? size : undefined });
      count += split ? Math.round(size / pieceSize) : 1;
    }
  }
  if (count + (main.length > 0 ? 1 : 0) < 2) {
    return undefined;
  }
  return {
    pieces: new Pieces(pieces, pieceSize),
    workers: Math.min(count, Math.max(1, options.threads - (main.length > 0 ? 1 : 0))),
    main,
  };
}

/**
 * The size of a regular file, which can be read in pieces, or undefined otherwise.
 */
async function fileSize(path: string): Promise<number | undefined> {
  try {
    const stats = await stat(path);
    return stats.isFile() ? stats.size : undefined;
  } catch {
    // Errors are reported once the file is read
    return undefined;
  }
}

/**
 * Write HDT files of the inputs of a plan, in workers and in the main thread.
 * @return The written files.
 */
async function writeParts(
  plan: IPlan,
  directory: string,
  memoryBudget: number,
  inputOptions: IInputOptions,
): Promise<string[]> {
  const workers: Worker[] = [];
  const aborted = { error: <Error | undefined> undefined };
  const tasks: Promise<string | undefined>[] = [];
  for (let index = 0; index < plan.workers; index++) {
    const output = join(directory, `part-${index}.hdt`);
    tasks.push(runWorker({
      output,
      directory,
      memoryBudget,
      inputOptions: { command: inputOptions.command, format: inputOptions.format, baseIri: inputOptions.baseIri },
    }, plan.pieces, workers).then(written => written ? output : undefined));
  }
  if (plan.main.length > 0) {
    const output = join(directory, 'part-main.hdt');
    tasks.push(writePart(output, directory, memoryBudget, abortable(readInputs(plan.main, inputOptions), aborted))
      .then(() => output));
  }
  try {
    const parts = await Promise.all(tasks);
    return parts.filter(part => part !== undefined);
  } catch (error: unknown) {
    aborted.error = <Error> error;
    await Promise.all(workers.map(worker => worker.terminate()));
    await Promise.allSettled(tasks);
    throw error;
  } finally {
    await plan.pieces.close();
  }
}

/**
 * Stop reading quads once an error is set.
 */
async function* abortable(quads: AsyncIterable<RDF.Quad>, aborted: { error?: Error }): AsyncGenerator<RDF.Quad> {
  for await (const quad of quads) {
    if (aborted.error) {
      throw aborted.error;
    }
    yield quad;
  }
}

/**
 * Write an HDT file in a worker of the quads of pieces that it takes.
 * @param task The task of the worker.
 * @param pieces The pieces.
 * @param workers The running workers, to which the worker is added.
 * @return If the worker wrote the file, which it does not if no pieces were left.
 */
async function runWorker(task: IPartTask, pieces: Pieces, workers: Worker[]): Promise<boolean> {
  const worker = new Worker(join(__dirname, 'partWorker.js'), { workerData: task });
  workers.push(worker);
  try {
    return await new Promise<boolean>((resolve, reject) => {
      worker.on('message', (message: IWorkerMessage) => {
        if (message.next) {
          pieces.next().then(piece => worker.postMessage(piece), reject);
        } else if (message.error) {
          reject(deserializeError(message.error));
        } else {
          resolve(message.written!);
        }
      });
      worker.once('error', reject);
      worker.once('exit', () => reject(new CliError('A worker stopped without a result')));
    });
  } finally {
    await worker.terminate();
  }
}

/**
 * Merge HDT files into one.
 */
async function* mergeParts(
  parts: string[],
  directory: string,
  memoryBudget: number,
  header: IHdtHeaderOptions,
): AsyncGenerator<Uint8Array> {
  // Parts are read once from start to end, so they need few pages in memory
  const documentOptions = {
    index: <const> false,
    generateIndex: false,
    cacheSize: Math.max(4_194_304, Math.floor(memoryBudget / (4 * parts.length))),
  };
  const documents: HdtDocument[] = [];
  const storage = new ChunkStorageFile(directory);
  try {
    for (const part of parts) {
      documents.push(await HdtDocument.fromFile(part, documentOptions));
    }
    yield* catHdt(documents, { storage, baseIri: header.baseIri, issued: header.issued });
  } finally {
    for (const document of documents) {
      await document.close();
    }
    await storage.close();
  }
}
