import { createReadStream } from 'node:fs';
import { open, writeFile } from 'node:fs/promises';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { serializeHdtStrings } from '../write/serializeHdt';
import { CliError } from './errors';
import type { IInputOptions } from './inputs';
import { readInputStrings } from './inputs';
import { parseNTriplesStrings } from './NTriples';

// Number of bytes that are read at once when counting lines
const READ_SIZE = 1_048_576;
const LINE = /^\d+/u;

/**
 * What a worker reads triples of: a byte range of an N-Triples or N-Quads file,
 * which starts and ends at the start of a line, or else a whole input.
 */
export interface IPiece {
  input: string;
  start?: number;
  end?: number;
}

/**
 * An HDT file that a worker writes from the triples of pieces.
 */
export interface IPartTask {
  output: string;
  /**
   * The directory of temporary files, which is removed by the main thread.
   */
  directory: string;
  memoryBudget: number;
  /**
   * The options of reading whole inputs, without standard input, which is read by the main thread.
   */
  inputOptions: Omit<IInputOptions, 'stdin'>;
}

/**
 * An error as it is sent between threads.
 */
export interface ISerializedError {
  message: string;
  code?: string;
  exitCode?: number;
}

/**
 * Write an HDT file of batches of the HDT strings of triples, as `serializeHdtStrings` takes them,
 * with temporary files in the given directory.
 */
export async function writePart(
  output: string,
  directory: string,
  memoryBudget: number,
  triples: AsyncIterable<string[]>,
): Promise<void> {
  const chunkStorage = new ChunkStorageFile(directory);
  try {
    await writeFile(output, serializeHdtStrings(triples, { memoryBudget, chunkStorage }));
  } finally {
    await chunkStorage.close();
  }
}

/**
 * Write the HDT file of a task from the triples of the pieces that are taken one after another,
 * unless there are none.
 * @param task The task.
 * @param next Takes the next piece, or undefined if none are left.
 * @return If the file was written.
 */
export async function writePieces(task: IPartTask, next: () => Promise<IPiece | undefined>): Promise<boolean> {
  const first = await next();
  if (!first) {
    return false;
  }
  const options: IInputOptions = { ...task.inputOptions, stdin: process.stdin };
  async function* triples(): AsyncGenerator<string[]> {
    for (let piece = first; piece; piece = await next()) {
      yield* piece.start === undefined ?
        readInputStrings([ piece.input ], options) :
        readRange(piece.input, piece.start, piece.end!);
    }
  }
  await writePart(task.output, task.directory, task.memoryBudget, triples());
  return true;
}

/**
 * Read the triples of a byte range of an N-Triples or N-Quads file, which starts and ends at the start of a line,
 * in batches of the HDT strings of their terms, as `readInputStrings` does.
 * Line numbers in errors count from the start of the file.
 */
export async function* readRange(path: string, start: number, end: number): AsyncGenerator<string[]> {
  if (start === end) {
    return;
  }
  try {
    yield* parseNTriplesStrings(createReadStream(path, { start, end: end - 1, encoding: 'utf8' }), path);
  } catch (error: unknown) {
    if (!(error instanceof CliError)) {
      throw new CliError(`${path}: ${(<Error>error).message}`);
    }
    // Errors of the parser start with the name of the input and the number of the line in the range
    const prefix = `${path}, line `;
    const line = LINE.exec(error.message.slice(prefix.length))![0];
    const rest = error.message.slice(prefix.length + line.length);
    throw new CliError(`${prefix}${await countLines(path, start) + Number(line)}${rest}`);
  }
}

/**
 * Count the line feeds in the first bytes of a file.
 */
export async function countLines(path: string, end: number): Promise<number> {
  const file = await open(path);
  try {
    const buffer = Buffer.alloc(READ_SIZE);
    let count = 0;
    for (let position = 0, bytesRead = 1; position < end && bytesRead > 0; position += bytesRead) {
      ({ bytesRead } = await file.read(buffer, 0, Math.min(READ_SIZE, end - position), position));
      for (let index = buffer.indexOf(10); index >= 0 && index < bytesRead; index = buffer.indexOf(10, index + 1)) {
        count++;
      }
    }
    return count;
  } finally {
    await file.close();
  }
}

/**
 * Serialize an error to send it to another thread.
 */
export function serializeError(error: Error & { code?: string }): ISerializedError {
  return {
    message: error.message,
    code: error.code,
    exitCode: error instanceof CliError ? error.exitCode : undefined,
  };
}

/**
 * Deserialize an error that was sent by another thread.
 */
export function deserializeError(error: ISerializedError): Error {
  if (error.exitCode !== undefined) {
    return new CliError(error.message, error.exitCode);
  }
  return Object.assign(new Error(error.message), { code: error.code });
}
