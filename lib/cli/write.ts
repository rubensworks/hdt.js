import { catHdt } from '../write/catHdt';
import { ChunkStorageFile } from '../write/ChunkStorageFile';
import { serializeHdtStrings } from '../write/serializeHdt';
import type { IOptionsConfig, IOptionValues } from './args';
import { parseSize } from './args';
import type { ICommand, ICommandContext } from './command';
import { expectArguments, requireOption } from './command';
import { UsageError } from './errors';
import type { IInputOptions } from './inputs';
import { readInputs, readInputStrings } from './inputs';
import { outputFile, writeIndex, writeOutput, writeRanks } from './outputs';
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
  index: { type: 'boolean', description: 'Also write the index of the HDT file' },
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
    await writeIndex(output, `${output}.index.v1-1`);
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
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1, Number.POSITIVE_INFINITY);
    const memoryBudget = parseSize(this.name, 'memory-budget', <string | undefined>values.memoryBudget);
    const triples = readInputStrings(positionals, inputOptions(this, context, values));
    await writeHdt(this, context, values, () => serializeHdtStrings(triples, {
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
        opened.push(await openSource(location, { noIndex: true }));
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
