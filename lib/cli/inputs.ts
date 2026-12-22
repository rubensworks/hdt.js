import { createReadStream } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pipeline } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';
import type * as RDF from '@rdfjs/types';
import { CliError, UsageError } from './errors';
import { parseNTriples } from './NTriples';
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
 * Check that inputs contain standard input at most once.
 */
export function checkStandardInput(inputs: string[], command: string): void {
  if (inputs.filter(input => input === '-').length > 1) {
    throw new UsageError('Standard input can only be read once', command);
  }
}

/**
 * Read the quads of RDF files, HDT files, or URLs of HDT files, one after another, where `-` is standard input.
 * Blank nodes with the same label in different inputs are the same.
 */
export async function* readInputs(inputs: string[], options: IInputOptions): AsyncGenerator<RDF.Quad> {
  checkStandardInput(inputs, options.command);
  for (const input of inputs) {
    yield* readInput(input, options);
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
   * If the input is compressed with gzip.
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
  const name = stdin ? 'standard input' : input;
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
 * Read the quads of an RDF file, an HDT file, or a URL of an HDT file, where `-` is standard input.
 */
export async function* readInput(input: string, options: IInputOptions): AsyncGenerator<RDF.Quad> {
  const { name, path, hdt, stdin, compressed, contentType, native } = inputFormat(input, options);
  if (hdt) {
    const document = await openDocument(input, { noIndex: true });
    try {
      for await (const batch of document.matchQuadBatches()) {
        yield* batch;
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
  let stream: NodeJS.ReadableStream = stdin ? options.stdin : createReadStream(input);
  if (compressed) {
    // Errors of the file are passed on to the decompressed stream
    stream = pipeline(stream, createGunzip(), () => {});
  }
  try {
    if (parser) {
      yield* parser.parse(stream, {
        contentType,
        path: stdin ? undefined : path,
        baseIRI: options.baseIri ?? pathToFileURL(stdin ? `${process.cwd()}/` : resolve(input)).href,
      });
    } else {
      stream.setEncoding('utf8');
      yield* parseNTriples(<AsyncIterable<string>>stream, name);
    }
  } catch (error: unknown) {
    throw error instanceof CliError ? error : new CliError(`${name}: ${(<Error>error).message}`);
  }
}
