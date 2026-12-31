import { mkdtemp, open, rm, stat } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { Worker } from 'node:worker_threads';
import { HdtDocument } from '../HdtDocument';
import { catHdt } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { defaultMemoryBudget, serializeHdtStrings } from '../write/serializeHdt';
import type { IHdtHeaderOptions } from '../write/writeHdt';
import type { IStreamChunk } from './chunks';
import { StreamChunks } from './chunks';
import { CliError } from './errors';
import type { IInputBytes, IInputOptions } from './inputs';
import { checkInputs, inputFormat, inputName, openBytes, readInputStrings } from './inputs';
import type { IPartTask, IPiece, ISerializedError } from './parts';
import { deserializeError, readBytes, writePart } from './parts';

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
   * The approximate number of bytes of the pieces in which inputs are split.
   * Files are only split if they are at least 4 times as large. Defaults to 8 MiB.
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
// The maximum size in MiB of the young generation of the V8 heap of each worker, which parsing fills with garbage.
// By default it can grow to more than 100 MiB, which each thread would take beside its share of the memory budget.
const WORKER_YOUNG_GENERATION_MB = 16;

/**
 * An input of which workers take pieces.
 */
export interface IPiecesInput {
  input: string;
  /**
   * The size of a file of N-Triples or N-Quads that is split at the start of lines.
   */
  size?: number;
  /**
   * If the input is N-Triples or N-Quads that the main thread reads and splits at the start of lines,
   * which are standard input and compressed files.
   */
  stream?: boolean;
  /**
   * The stream, if it was opened before.
   */
  opened?: IOpenedStream;
}

/**
 * A stream of which the main thread reads chunks.
 */
interface IOpenedStream {
  bytes: IInputBytes;
  chunks: StreamChunks;
}

/**
 * Open a stream of an input that is split into chunks of about a number of bytes.
 */
function openStream(input: string, options: IInputOptions, size: number, readAhead: number): IOpenedStream {
  const bytes = openBytes(input, options);
  // Streams of bytes, without an encoding
  return { bytes, chunks: new StreamChunks(<AsyncIterable<Uint8Array>> bytes.stream, size, readAhead) };
}

/**
 * Stop reading a stream.
 */
function destroyStream(opened: IOpenedStream | undefined): void {
  if (opened) {
    (<Readable> opened.bytes.source).destroy();
    (<Readable> opened.bytes.stream).destroy();
  }
}

/**
 * The result of reading a stream of an input, of which errors name the input.
 */
async function streamResult<T>(input: string, result: Promise<T>): Promise<T> {
  try {
    return await result;
  } catch (error: unknown) {
    throw new CliError(`${inputName(input)}: ${(<Error> error).message}`);
  }
}

/**
 * Splits inputs into pieces that workers take one after another.
 */
export class Pieces {
  private readonly inputs: IPiecesInput[];
  private readonly pieceSize: number;
  private readonly inputOptions: IInputOptions | undefined;
  private readonly readAhead: number;
  private file: FileHandle | undefined;
  private position = 0;
  private stream: IOpenedStream | undefined;
  private pending: Promise<unknown> = Promise.resolve();

  /**
   * @param inputs The inputs.
   * @param pieceSize The approximate number of bytes of pieces of inputs that are split.
   * @param inputOptions The options of reading inputs that are streams.
   * @param readAhead The number of pieces of a stream that are read before they are taken.
   */
  public constructor(inputs: IPiecesInput[], pieceSize: number, inputOptions?: IInputOptions, readAhead = 1) {
    this.inputs = [ ...inputs ];
    this.pieceSize = pieceSize;
    this.inputOptions = inputOptions;
    this.readAhead = readAhead;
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
    // A stream that is being read stops once it is destroyed
    destroyStream(this.stream);
    await this.pending;
    for (const input of this.inputs) {
      destroyStream(input.opened);
    }
    this.inputs.length = 0;
    await this.file?.close();
    this.file = undefined;
  }

  private async take(): Promise<IPiece | undefined> {
    const current = this.inputs[0];
    if (!current) {
      return undefined;
    }
    if (current.stream) {
      return this.takeChunk(current);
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
   * Take the next piece of a stream, or of the next inputs once it ends.
   */
  private async takeChunk(current: IPiecesInput): Promise<IPiece | undefined> {
    this.stream ??= current.opened ?? openStream(current.input, this.inputOptions!, this.pieceSize, this.readAhead);
    const chunk = await streamResult(current.input, this.stream.chunks.next());
    if (!chunk) {
      this.inputs.shift();
      this.stream = undefined;
      return this.take();
    }
    return { input: current.input, bytes: chunk.bytes, line: chunk.line };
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
 * Serialize the triples of RDF files, HDT files, or URLs of HDT files into an HDT file, where `-` is standard input,
 * as `serializeHdtStrings(readInputStrings(inputs, inputOptions))` does, with the same result.
 * With multiple threads, N-Triples and N-Quads are split into pieces, which workers read together with
 * other inputs except formats of rdf-parse, which the main thread reads.
 * Files are split by workers, and standard input and compressed files by the main thread, which reads and
 * decompresses them, and reads them itself if they are small and no other inputs are read in parallel.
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
  if (!plan || plan.workers === 0) {
    const triples = plan?.opened ? readChunks(inputs[0], plan.opened) : readInputStrings(inputs, inputOptions);
    try {
      yield* serializeHdtStrings(triples, { memoryBudget, baseIri: options.baseIri, issued: options.issued });
    } finally {
      destroyStream(plan?.opened);
    }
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
 * Read the triples of the chunks of a stream of an input as `readInputStrings` does.
 */
async function* readChunks(input: string, opened: IOpenedStream): AsyncGenerator<string[]> {
  const next = (): Promise<IStreamChunk | undefined> => streamResult(input, opened.chunks.next());
  for (let chunk = await next(); chunk; chunk = await next()) {
    yield* readBytes(inputName(input), chunk.bytes, chunk.line);
  }
}

/**
 * Which inputs are read by workers and which by the main thread.
 */
interface IPlan {
  pieces: Pieces;
  /**
   * The number of workers, or 0 if the main thread reads all inputs.
   */
  workers: number;
  /**
   * The inputs of the main thread, which are formats of rdf-parse.
   */
  main: string[];
  /**
   * The stream of the only input, if it was read to find if it is small.
   */
  opened?: IOpenedStream;
}

/**
 * Plan which inputs workers read, unless one thread would read all of them.
 */
async function planWorkers(
  inputs: string[],
  inputOptions: IInputOptions,
  options: IParallelOptions,
): Promise<IPlan> {
  checkInputs(inputs, inputOptions);
  const pieceSize = Math.max(1, options.pieceSize ?? PIECE_SIZE);
  // Pieces of streams are read ahead for each thread
  const readAhead = Math.max(options.threads, MINIMUM_PIECES);
  const main: string[] = [];
  const pieces: IPiecesInput[] = [];
  let streams = 0;
  let count = 0;
  for (const input of inputs) {
    const format = inputFormat(input, inputOptions);
    if (!format.hdt && !format.native) {
      main.push(input);
    } else if (format.stdin || format.compressed) {
      pieces.push({ input, stream: true });
      streams++;
    } else {
      const size = format.native ? await fileSize(input) : undefined;
      const split = size !== undefined && size >= MINIMUM_PIECES * pieceSize;
      pieces.push({ input, size: split ? size : undefined });
      count += split ? Math.round(size / pieceSize) : 1;
    }
  }
  // The size of streams is not known, so they are split for all threads, unless a stream is the only input,
  // which is read first to find if it has less than the minimum number of pieces, as files are not split then
  let opened: IOpenedStream | undefined;
  if (inputs.length === 1 && streams === 1) {
    opened = openStream(inputs[0], inputOptions, pieceSize, readAhead);
    pieces[0].opened = opened;
    try {
      count = await streamResult(inputs[0], opened.chunks.peek(MINIMUM_PIECES)) ? options.threads : 1;
    } catch (error: unknown) {
      destroyStream(opened);
      throw error;
    }
  } else {
    count += streams * options.threads;
  }
  const single = count + (main.length > 0 ? 1 : 0) < 2;
  const workers = single ? 0 : Math.min(count, Math.max(1, options.threads - (main.length > 0 ? 1 : 0)));
  return { pieces: new Pieces(pieces, pieceSize, inputOptions, readAhead), workers, main, opened };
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
    tasks.push(writePart(output, directory, memoryBudget, abortable(readInputStrings(plan.main, inputOptions), aborted))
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
 * Stop reading batches once an error is set.
 */
async function* abortable<T>(batches: AsyncIterable<T>, aborted: { error?: Error }): AsyncGenerator<T> {
  for await (const batch of batches) {
    if (aborted.error) {
      throw aborted.error;
    }
    yield batch;
  }
}

/**
 * Write an HDT file in a worker of the triples of pieces that it takes.
 * @param task The task of the worker.
 * @param pieces The pieces.
 * @param workers The running workers, to which the worker is added.
 * @return If the worker wrote the file, which it does not if no pieces were left.
 */
async function runWorker(task: IPartTask, pieces: Pieces, workers: Worker[]): Promise<boolean> {
  const worker = new Worker(join(__dirname, 'partWorker.js'), {
    workerData: task,
    resourceLimits: { maxYoungGenerationSizeMb: WORKER_YOUNG_GENERATION_MB },
  });
  workers.push(worker);
  try {
    return await new Promise<boolean>((resolve, reject) => {
      worker.on('message', (message: IWorkerMessage) => {
        if (message.next) {
          // The bytes of pieces of streams are moved to the worker
          pieces.next().then(
            piece => worker.postMessage(piece, piece?.bytes ? [ <ArrayBuffer> piece.bytes.buffer ] : []),
            reject,
          );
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
