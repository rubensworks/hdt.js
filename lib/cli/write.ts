import { availableParallelism } from 'node:os';
import { catHdt } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import type { IOptionsConfig, IOptionValues } from './args';
import { parseCount, parseSize } from './args';
import type { ICommand, ICommandContext } from './command';
import { expectArguments, requireOption } from './command';
import { cgroupCpuLimit } from './cpuLimit';
import { UsageError } from './errors';
import type { IInputOptions } from './inputs';
import { readInputs } from './inputs';
import { outputFile, writeIndex, writeOutput, writeRanks } from './outputs';
import { serializeInputs } from './parallel';
import type { IOpenedSource } from './sources';
import { openSource } from './sources';

/**
 * The options of commands that read RDF inputs.
 */
export const INPUT_OPTIONS: IOptionsConfig = {
  format: {
    type: 'string',
    value: 'format',
    description: 'The format of RDF inputs: ntriples, nquads, turtle, trig, n3, jsonld, rdfxml, ' +
      'or a media type. Defaults to the file extension, and to N-Triples for standard input',
  },
  baseIri: {
    type: 'string',
    value: 'iri',
    description: 'The IRI of the dataset in the header, and to resolve relative IRIs against, ' +
      'instead of the file URL of each input',
  },
};

/**
 * The options of commands that delete and insert triples.
 */
export const UPDATE_OPTIONS: IOptionsConfig = {
  delete: {
    type: 'string',
    value: 'input',
    multiple: true,
    description: 'Delete the triples of an RDF or HDT file, or - for standard input, which can be repeated',
  },
  insert: {
    type: 'string',
    value: 'input',
    multiple: true,
    description: 'Insert the triples of an RDF or HDT file, or - for standard input, which can be repeated',
  },
};

const OUTPUT_OPTIONS: IOptionsConfig = {
  output: {
    type: 'string',
    short: 'o',
    value: 'file',
    description: 'The HDT file, or - for standard output, which is required',
  },
  index: { type: 'boolean', description: 'Also write the index and the counts file of the HDT file' },
  ranks: { type: 'boolean', description: 'Also write the rank directories of the HDT file and its index' },
};

/**
 * Get the options of reading RDF inputs.
 */
export function inputOptions(command: ICommand, context: ICommandContext, values: IOptionValues): IInputOptions {
  return {
    command: command.name,
    stdin: context.stdin,
    format: <string | undefined>values.format,
    baseIri: <string | undefined>values.baseIri,
  };
}

// Each thread needs memory of its own, while one thread merges their HDT files
const MAX_THREADS = 8;

/**
 * The default number of threads of create, which is the number of CPU cores,
 * or the CPU limit of a container if that is lower, at most `MAX_THREADS`.
 */
function defaultThreads(): number {
  // Node.js does not count CPU limits, under which more threads are slower and take more memory
  return Math.min(availableParallelism(), cgroupCpuLimit() ?? MAX_THREADS, MAX_THREADS);
}

/**
 * Write an HDT file, and optionally its index and rank directories.
 */
async function writeHdt(
  command: ICommand,
  context: ICommandContext,
  values: IOptionValues,
  chunks: () => AsyncIterable<Uint8Array>,
): Promise<void> {
  const output = requireOption(command, values, 'output');
  if (values.index === true || values.ranks === true) {
    // They are generated from the written file
    if (output === '-') {
      throw new UsageError('--index and --ranks can not be written for standard output', command.name);
    }
    if (!(await outputFile(output)).regular) {
      const message = `--index and --ranks can not be written for ${output}, which is not a regular file`;
      throw new UsageError(message, command.name);
    }
  }
  await writeOutput(context, output, chunks());
  if (values.index) {
    await writeIndex(output, `${output}.index.v1-1`, undefined, `${output}.counts`);
  }
  if (values.ranks) {
    await writeRanks(output);
  }
}

export const create: ICommand = {
  name: 'create',
  arguments: '<input>... -o <file> [options]',
  summary: 'Write an HDT file from RDF files',
  description: `Write an HDT file from RDF files, HDT files, or URLs of HDT files, where - is standard input.
N-Triples and N-Quads, also compressed with gzip as .gz, are read by hdt-js itself.
Standard input is decompressed if it is compressed with gzip.
Other formats are read with rdf-parse, if it is installed next to hdt-js or in the current directory.
Graphs are ignored, and blank nodes with the same label in different inputs are the same.`,
  options: {
    ...OUTPUT_OPTIONS,
    ...INPUT_OPTIONS,
    memoryBudget: {
      type: 'string',
      value: 'size',
      description: 'The approximate maximum memory for collecting triples, such as 512M or 2G, ' +
        'beyond which they are written to temporary files and merged. Defaults to half of the JavaScript heap',
    },
    threads: {
      type: 'string',
      value: 'n',
      description: 'The number of threads that read inputs ' +
        '(only for N-Triples/Quads, also compressed or on standard input). ' +
        'Defaults to the number of CPU cores, or the CPU limit of a container if lower, ' +
        `at most ${MAX_THREADS}, which is ${defaultThreads()} here`,
    },
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1, Number.POSITIVE_INFINITY);
    const memoryBudget = parseSize(this.name, 'memory-budget', <string | undefined>values.memoryBudget);
    const threads = parseCount(this.name, 'threads', <string | undefined>values.threads) ?? defaultThreads();
    if (threads === 0) {
      throw new UsageError('--threads must be at least 1', this.name);
    }
    const options = inputOptions(this, context, values);
    await writeHdt(this, context, values, () => serializeInputs(positionals, options, {
      threads,
      memoryBudget,
      baseIri: <string | undefined>values.baseIri,
    }));
  },
};

export const cat: ICommand = {
  name: 'cat',
  arguments: '<source>... -o <file> [options]',
  summary: 'Merge HDT files, and delete or insert triples',
  description: `Merge HDT files, URLs of them, or datasets into one HDT file,
of which triples can be deleted, and to which triples can be inserted.
Equal terms are merged, including blank nodes with the same label.`,
  options: { ...OUTPUT_OPTIONS, ...UPDATE_OPTIONS, ...INPUT_OPTIONS },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1, Number.POSITIVE_INFINITY);
    const deleted = <string[] | undefined>values.delete ?? [];
    const inserted = <string[] | undefined>values.insert ?? [];
    if ([ ...deleted, ...inserted ].filter(input => input === '-').length > 1) {
      throw new UsageError('Standard input can only be read once', this.name);
    }
    const options = inputOptions(this, context, values);
    const opened: IOpenedSource[] = [];
    const storage = new ChunkStorageFile();
    try {
      for (const location of positionals) {
        opened.push(await openSource(location, { noIndex: true, noCounts: true, scan: true }));
      }
      await writeHdt(this, context, values, () => catHdt(opened.flatMap(source => source.documents), {
        delete: deleted.length > 0 ? readInputs(deleted, options) : undefined,
        insert: inserted.length > 0 ? readInputs(inserted, options) : undefined,
        storage,
        baseIri: <string | undefined>values.baseIri,
      }));
    } finally {
      await Promise.all(opened.map(source => source.close()));
      await storage.close();
    }
  },
};
