import { createReadStream } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pipeline, Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';
import type * as RDF from '@rdfjs/types';
import { TermConverter } from '../dictionary/TermConverter';
import { CliError, UsageError } from './errors';
import { parseNTriples, parseNTriplesStrings } from './NTriples';
import { loadRdfParser } from './rdfParse';
import { isUrl, openDocument } from './sources';

/**
 * Options for reading RDF inputs.
 */
export interface IInputOptions {
  /**
   * The command, for errors.
   */
  command: string;
  stdin: NodeJS.ReadableStream;
  /**
   * The format of the inputs, instead of the one of their file extension.
   */
  format?: string;
  /**
   * The IRI to resolve relative IRIs against, instead of the file URL of each input.
   */
  baseIri?: string;
}

const N_TRIPLES = 'application/n-triples';
const N_QUADS = 'application/n-quads';
// The number of quads of other formats that are collected into a batch
const QUAD_BATCH_SIZE = 1_024;

/**
 * The media types of formats by their names.
 */
export const FORMATS: Record<string, string> = {
  ntriples: N_TRIPLES,
  nquads: N_QUADS,
  turtle: 'text/turtle',
  trig: 'application/trig',
  n3: 'text/n3',
  jsonld: 'application/ld+json',
  rdfxml: 'application/rdf+xml',
};

/**
 * The formats that are parsed without rdf-parse, by their file extensions.
 */
const NATIVE_EXTENSIONS = new Map([
  [ '.nt', N_TRIPLES ],
  [ '.ntriples', N_TRIPLES ],
  [ '.nq', N_QUADS ],
  [ '.nquads', N_QUADS ],
]);

/**
 * Get the media type of a format, given by its name or media type.
 */
export function formatToContentType(command: string, format: string): string {
  if (format.includes('/')) {
    return format;
  }
  const contentType = FORMATS[format.toLowerCase()];
  if (!contentType) {
    throw new UsageError(
      `Unknown format ${format}, expected one of ${Object.keys(FORMATS).join(', ')}, or a media type`,
      command,
    );
  }
  return contentType;
}

/**
 * Read the quads of RDF files, HDT files, or URLs of HDT files, one after another, where `-` is standard input.
 * Blank nodes with the same label in different inputs are the same.
 */
export async function* readInputs(inputs: string[], options: IInputOptions): AsyncGenerator<RDF.Quad> {
  checkInputs(inputs, options);
  for (const input of inputs) {
    for await (const quads of readInput(input, options, parseNTriples, batch => batch)) {
      yield* quads;
    }
  }
}

/**
 * Read the triples of RDF files, HDT files, or URLs of HDT files, one after another, where `-` is standard input,
 * in batches of the HDT strings of their terms, three per triple, in the order subject, predicate, object.
 * N-Triples and N-Quads are parsed into these strings without creating terms.
 * Blank nodes with the same label in different inputs are the same.
 */
export async function* readInputStrings(inputs: string[], options: IInputOptions): AsyncGenerator<string[]> {
  checkInputs(inputs, options);
  for (const input of inputs) {
    yield* readInput(input, options, parseNTriplesStrings, quadsToStrings);
  }
}

/**
 * Check that standard input is read at most once.
 */
export function checkInputs(inputs: string[], options: IInputOptions): void {
  if (inputs.filter(input => input === '-').length > 1) {
    throw new UsageError('Standard input can only be read once', options.command);
  }
}

/**
 * The HDT strings of the terms of the triples of quads, three per triple.
 */
function quadsToStrings(quads: RDF.Quad[]): string[] {
  const strings: string[] = [];
  for (const quad of quads) {
    strings.push(
      TermConverter.termToString(quad.subject),
      TermConverter.termToString(quad.predicate),
      TermConverter.termToString(quad.object),
    );
  }
  return strings;
}

/**
 * Collect quads into batches.
 */
export async function* batchQuads(quads: AsyncIterable<RDF.Quad>, size = QUAD_BATCH_SIZE): AsyncGenerator<RDF.Quad[]> {
  let batch: RDF.Quad[] = [];
  for await (const quad of quads) {
    batch.push(quad);
    if (batch.length === size) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) {
    yield batch;
  }
}

/**
 * How an input is read.
 */
export interface IInputFormat {
  /**
   * The name of the input in errors.
   */
  name: string;
  /**
   * The file name without .gz, of which the extension tells the format.
   */
  path: string;
  /**
   * If the input is an HDT file or a URL of one.
   */
  hdt: boolean;
  stdin: boolean;
  /**
   * If the input is a file compressed with gzip.
   * Standard input is decompressed if it starts with the bytes of gzip.
   */
  compressed: boolean;
  /**
   * The media type of its RDF format, if known.
   */
  contentType?: string;
  /**
   * If the input is N-Triples or N-Quads, which are read without rdf-parse.
   */
  native: boolean;
}

/**
 * Find how an RDF file, an HDT file, or a URL of an HDT file is read, where `-` is standard input.
 */
export function inputFormat(input: string, options: IInputOptions): IInputFormat {
  const stdin = input === '-';
  const name = inputName(input);
  if (isUrl(input) || extname(input).toLowerCase() === '.hdt') {
    return { name, path: input, hdt: true, stdin, compressed: false, native: false };
  }
  const compressed = !stdin && extname(input).toLowerCase() === '.gz';
  const path = compressed ? input.slice(0, -3) : input;
  const contentType = options.format ?
    formatToContentType(options.command, options.format) :
    NATIVE_EXTENSIONS.get(extname(path).toLowerCase()) ?? (stdin ? N_TRIPLES : undefined);
  const native = contentType === N_TRIPLES || contentType === N_QUADS;
  return { name, path, hdt: false, stdin, compressed, contentType, native };
}

/**
 * The name of an input in errors, where `-` is standard input.
 */
export function inputName(input: string): string {
  return input === '-' ? 'standard input' : input;
}

/**
 * The bytes of an RDF file or of standard input, where `-` is standard input,
 * decompressed if the input is compressed with gzip.
 */
export interface IInputBytes {
  stream: NodeJS.ReadableStream;
  /**
   * The stream of the file or standard input, which is destroyed to stop reading.
   */
  source: NodeJS.ReadableStream;
}

/**
 * Open the bytes of an RDF file or of standard input, where `-` is standard input.
 * Files are decompressed if their name ends with .gz, and standard input if it starts with the bytes of gzip.
 */
export function openBytes(input: string, options: IInputOptions): IInputBytes {
  if (input !== '-') {
    const source = createReadStream(input);
    // Errors of the file are passed on to the decompressed stream
    const stream = inputFormat(input, options).compressed ? pipeline(source, createGunzip(), () => {}) : source;
    return { stream, source };
  }
  return { stream: Readable.from(decompress(options.stdin), { objectMode: false }), source: options.stdin };
}

/**
 * The bytes of a stream, decompressed if they start with the bytes of gzip.
 */
async function* decompress(stream: NodeJS.ReadableStream): AsyncGenerator<Buffer> {
  const iterator = <AsyncIterator<Uint8Array | string, undefined>> stream[Symbol.asyncIterator]();
  let done = false;
  async function next(): Promise<Buffer | undefined> {
    const result = await iterator.next();
    done = Boolean(result.done);
    return result.done ? undefined : toBuffer(result.value);
  }
  const head: Buffer[] = [];
  for (let length = 0; length < 2 && !done;) {
    const chunk = await next();
    if (chunk) {
      head.push(chunk);
      length += chunk.length;
    }
  }
  async function* bytes(): AsyncGenerator<Buffer> {
    yield* head;
    while (!done) {
      const chunk = await next();
      if (chunk) {
        yield chunk;
      }
    }
  }
  const first = Buffer.concat(head);
  if (first[0] === 0x1F && first[1] === 0x8B) {
    yield* <AsyncIterable<Buffer>> pipeline(Readable.from(bytes()), createGunzip(), () => {});
  } else {
    yield* bytes();
  }
}

/**
 * The bytes of a chunk of a stream, without copying them.
 */
function toBuffer(chunk: Uint8Array | string): Buffer {
  if (typeof chunk === 'string') {
    return Buffer.from(chunk);
  }
  return Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
}

/**
 * Read an RDF file, an HDT file, or a URL of an HDT file, where `-` is standard input, in batches.
 * @param input The input.
 * @param options Options.
 * @param parseNative Parses the text of N-Triples and N-Quads into batches, given the name of the input for errors.
 * @param convert Converts a batch of quads of other inputs.
 */
async function* readInput<T>(
  input: string,
  options: IInputOptions,
  parseNative: (text: AsyncIterable<string>, name: string) => AsyncIterable<T[]>,
  convert: (quads: RDF.Quad[]) => T[],
): AsyncGenerator<T[]> {
  const { name, path, hdt, stdin, contentType, native } = inputFormat(input, options);
  if (hdt) {
    const document = await openDocument(input, { noIndex: true, noCounts: true, scan: true });
    try {
      for await (const quads of document.matchQuadBatches()) {
        yield convert(quads);
      }
    } finally {
      await document.close();
    }
    return;
  }
  // Checked before opening the file, of which errors are otherwise not handled
  const parser = native ? undefined : loadRdfParser();
  if (!native && !parser) {
    throw new CliError(`Reading ${name} needs rdf-parse, which can be installed next to hdt-js, ` +
      'such as with npm install -g rdf-parse, or the input can be converted to N-Triples first');
  }
  try {
    const { stream } = openBytes(input, options);
    if (parser) {
      const quads = parser.parse(stream, {
        contentType,
        path: stdin ? undefined : path,
        baseIRI: options.baseIri ?? pathToFileURL(stdin ? `${process.cwd()}/` : resolve(input)).href,
      });
      for await (const batch of batchQuads(quads)) {
        yield convert(batch);
      }
    } else {
      stream.setEncoding('utf8');
      yield* parseNative(<AsyncIterable<string>>stream, name);
    }
  } catch (error: unknown) {
    throw error instanceof CliError ? error : new CliError(`${name}: ${(<Error>error).message}`);
  }
}
