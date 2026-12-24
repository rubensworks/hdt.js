import { HdtDataset } from '../dataset/HdtDataset';
import type { ICommand } from './command';
import { expectArguments } from './command';
import { CliError, UsageError } from './errors';
import { readInputs } from './inputs';
import { INPUT_OPTIONS, inputOptions, UPDATE_OPTIONS } from './write';

/**
 * Open a dataset, run a task with it, and close it.
 */
async function withDataset(directory: string, task: (dataset: HdtDataset) => Promise<void>): Promise<void> {
  if (!await HdtDataset.exists(directory)) {
    throw new CliError(`${directory} contains no dataset`);
  }
  const dataset = await HdtDataset.open(directory);
  try {
    await task(dataset);
  } finally {
    await dataset.close();
  }
}

export const datasetCreate: ICommand = {
  name: 'dataset create',
  arguments: '<directory> [input]... [options]',
  summary: 'Create a dataset from RDF files',
  description: `Create an updatable dataset in a directory, from RDF files, HDT files, or URLs of HDT files,
where - is standard input, which are read as by hdt-js create.`,
  options: INPUT_OPTIONS,
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1, Number.POSITIVE_INFINITY);
    const [ directory, ...inputs ] = positionals;
    const dataset = await HdtDataset.create(directory, readInputs(inputs, inputOptions(this, context, values)));
    await dataset.close();
  },
};

export const datasetImport: ICommand = {
  name: 'dataset import',
  arguments: '<directory> <file> [options]',
  summary: 'Create a dataset from an HDT file',
  description: `Create an updatable dataset in a directory from an HDT file, which becomes its first segment,
together with its index if it has one. The files are linked if possible, and copied otherwise.`,
  options: {},
  async run(context, values, positionals) {
    expectArguments(this, positionals, 2);
    const dataset = await HdtDataset.import(positionals[0], positionals[1]);
    await dataset.close();
  },
};

export const datasetUpdate: ICommand = {
  name: 'dataset update',
  arguments: '<directory> [options]',
  summary: 'Delete and insert triples of a dataset',
  description: `Delete and then insert triples of a dataset, in one update that is durable once the command ends.
Deleted triples that are not in the dataset are skipped.`,
  options: { ...UPDATE_OPTIONS, ...INPUT_OPTIONS },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    const deleted = <string[] | undefined>values.delete ?? [];
    const inserted = <string[] | undefined>values.insert ?? [];
    if (deleted.length === 0 && inserted.length === 0) {
      throw new UsageError('Expected --delete or --insert', this.name);
    }
    if ([ ...deleted, ...inserted ].filter(input => input === '-').length > 1) {
      throw new UsageError('Standard input can only be read once', this.name);
    }
    const options = inputOptions(this, context, values);
    await withDataset(positionals[0], async(dataset) => {
      await dataset.update({ delete: readInputs(deleted, options), insert: readInputs(inserted, options) });
    });
  },
};

export const datasetCompact: ICommand = {
  name: 'dataset compact',
  arguments: '<directory>',
  summary: 'Merge all segments of a dataset into one',
  description: 'Merge all segments of a dataset into one, which makes queries faster.',
  options: {},
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    await withDataset(positionals[0], dataset => dataset.compact());
  },
};

export const datasetClear: ICommand = {
  name: 'dataset clear',
  arguments: '<directory>',
  summary: 'Delete all triples of a dataset',
  description: 'Delete all triples of a dataset, which remains a dataset without triples.',
  options: {},
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    await withDataset(positionals[0], dataset => dataset.clear());
  },
};
