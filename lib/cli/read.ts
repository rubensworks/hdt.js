import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../HdtDocument';
import type { HdtUnion } from '../HdtUnion';
import type { IOptionValues } from './args';
import { parseCount, parseSize } from './args';
import type { ICommand, ICommandContext } from './command';
import { expectArguments } from './command';
import { UsageError } from './errors';
import { NTriplesParser, tripleToNTriples } from './NTriples';
import { writeCounts, writeIndex, writeRanks } from './outputs';
import type { IOpenedSource, IOpenOptions } from './sources';
import { findIndexFile, isUrl, locationExists, locationNextTo, OPEN_OPTIONS, openSource } from './sources';

const VARIABLE = /^\?([\w\u00B7\u00C0-\uFFFF-]*)$/u;

/**
 * Get the options of opening sources.
 */
export function openOptions(context: ICommandContext, values: IOptionValues): IOpenOptions {
  return {
    index: <string | undefined>values.index,
    ranks: <string | undefined>values.ranks,
    indexRanks: <string | undefined>values.indexRanks,
    counts: <string | undefined>values.counts,
    onWarning: warningsTo(context),
  };
}

/**
 * Writes warnings about files that are not used to standard error, which is flushed after the command.
 */
function warningsTo(context: ICommandContext): (message: string) => void {
  return (message) => {
    context.stderr.append(`hdt-js: warning: ${message}\n`);
  };
}

/**
 * Open a source, run a task with it, and close it.
 */
async function withSource<T>(
  location: string,
  options: IOpenOptions,
  task: (opened: IOpenedSource) => Promise<T>,
): Promise<T> {
  const opened = await openSource(location, options);
  try {
    return await task(opened);
  } finally {
    await opened.close();
  }
}

/**
 * Write lines in aligned columns.
 */
function columns(rows: [ string, string | number ][]): string {
  const width = Math.max(...rows.map(([ label ]) => label.length)) + 2;
  return rows.map(([ label, value ]) => `${`${label}:`.padEnd(width)}${value}\n`).join('');
}

export const info: ICommand = {
  name: 'info',
  arguments: '<source> [options]',
  summary: 'Show the statistics of an HDT file, a URL of one, or a dataset',
  description: `Show the number of triples and distinct terms of an HDT file or a URL of one,
and the files that are used with it, or the generation and segments of a dataset directory.`,
  options: {
    header: { type: 'boolean', description: 'Print the header of the HDT file instead, as N-Triples' },
    json: { type: 'boolean', description: 'Print as JSON' },
    ...OPEN_OPTIONS,
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    const location = positionals[0];
    await withSource(location, { ...openOptions(context, values), noIndexGeneration: true }, async(opened) => {
      if (opened.dataset) {
        if (values.header) {
          throw new UsageError('--header is only available for HDT files', this.name);
        }
        const segments = opened.dataset.segments.map(segment => ({
          file: segment.file,
          triples: segment.triples,
          deleted: segment.deleted,
          index: segment.index ?? null,
        }));
        const statistics = {
          dataset: location,
          generation: opened.dataset.generation,
          triples: segments.reduce((sum, segment) => sum + segment.triples - segment.deleted, 0),
          segments,
        };
        await context.stdout.write(values.json ?
          `${JSON.stringify(statistics, null, 2)}\n` :
          columns([
            [ 'Generation', statistics.generation ],
            [ 'Triples', statistics.triples ],
            [ 'Segments', segments.length ],
          ]) + segments.map(segment => `  ${segment.file}: ${plural(segment.triples, 'triple')}${
            segment.deleted > 0 ? `, of which ${segment.deleted} deleted` : ''}${
            segment.index ? ', with index' : ''}\n`).join(''));
        return;
      }
      const document = <HdtDocument>opened.source;
      if (values.header) {
        await context.stdout.write(`${document.header.trimEnd()}\n`);
        return;
      }
      const index = <string | undefined>values.index ?? (isUrl(location) ?
        await existing(locationNextTo(location, '.index.v1-1')) :
        await findIndexFile(location));
      const statistics = {
        file: location,
        size: await document.source.getSize(),
        triples: document.triples.numTriples,
        subjects: document.dictionary.numSubjects,
        predicates: document.dictionary.numPredicates,
        objects: document.dictionary.numObjects,
        shared: document.dictionary.numShared,
        index: index ?? null,
        ranks: <string | undefined>values.ranks ?? await existing(locationNextTo(location, '.ranks')) ?? null,
        indexRanks: <string | undefined>values.indexRanks ??
          (index === undefined ? undefined : await existing(locationNextTo(index, '.ranks'))) ?? null,
        counts: <string | undefined>values.counts ?? await existing(locationNextTo(location, '.counts')) ?? null,
        header: document.header,
      };
      await context.stdout.write(values.json ?
        `${JSON.stringify(statistics, null, 2)}\n` :
        columns([
          [ 'Triples', statistics.triples ],
          [ 'Subjects', statistics.subjects ],
          [ 'Predicates', statistics.predicates ],
          [ 'Objects', statistics.objects ],
          [ 'Shared subjects and objects', statistics.shared ],
          [ 'Size', `${statistics.size} bytes` ],
          [ 'Index', statistics.index ?? 'none' ],
          [ 'Rank directory', statistics.ranks ?? 'none' ],
          [ 'Rank directory of the index', statistics.indexRanks ?? 'none' ],
          [ 'Counts', statistics.counts ?? 'none' ],
        ]));
    });
  },
};

/**
 * A number with a noun, such as 1 triple or 2 triples.
 */
function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * The location if it exists.
 */
async function existing(location: string): Promise<string | undefined> {
  return await locationExists(location) ? location : undefined;
}

/**
 * Parse a term of a pattern, which is a wildcard if it is missing, `?`, or a variable.
 */
export function parsePatternTerm(command: string, text: string | undefined): RDF.Term | undefined {
  if (text === undefined || text === '' || text === '?') {
    return undefined;
  }
  if (text.startsWith('?')) {
    const match = VARIABLE.exec(text);
    if (!match) {
      throw new UsageError(`Invalid variable ${text}`, command);
    }
    return new DataFactory().variable(match[1]);
  }
  try {
    return new NTriplesParser('argument').parseTerm(text);
  } catch (error: unknown) {
    throw new UsageError((<Error>error).message, command);
  }
}

/**
 * Count the triples that match a pattern exactly, by counting the matches if the count is only an estimate.
 */
async function countMatches(source: HdtDocument | HdtUnion, pattern: (RDF.Term | undefined)[]): Promise<number> {
  const cardinality = await source.countQuadsCardinality(...pattern);
  if (cardinality.type === 'exact') {
    return cardinality.value;
  }
  let count = 0;
  for await (const batch of matchBatches(source, pattern, {})) {
    count += batch.length;
  }
  return count;
}

/**
 * Match the triples of a pattern in arrays.
 */
async function* matchBatches(
  source: HdtDocument | HdtUnion,
  pattern: (RDF.Term | undefined)[],
  options: { offset?: number; limit?: number },
): AsyncGenerator<RDF.Quad[]> {
  const [ subject, predicate, object ] = pattern;
  if (source instanceof HdtDocument) {
    yield* source.matchQuadBatches(subject, predicate, object, undefined, options);
    return;
  }
  // Unions are sliced here, as they do not take offsets and limits
  let skip = options.offset ?? 0;
  let remaining = options.limit ?? Number.POSITIVE_INFINITY;
  for (const document of source.documents) {
    for await (const batch of document.matchQuadBatches(subject, predicate, object)) {
      if (remaining <= 0) {
        return;
      }
      const sliced = skip >= batch.length ? [] : batch.slice(skip, skip + remaining);
      skip = Math.max(0, skip - batch.length);
      remaining -= sliced.length;
      if (sliced.length > 0) {
        yield sliced;
      }
    }
  }
}

/**
 * Write the triples of a pattern as N-Triples, until the reader closes the output.
 */
async function writeMatches(
  context: ICommandContext,
  source: HdtDocument | HdtUnion,
  pattern: (RDF.Term | undefined)[],
  options: { offset?: number; limit?: number },
): Promise<void> {
  for await (const batch of matchBatches(source, pattern, options)) {
    let full = false;
    for (const quad of batch) {
      full = context.stdout.append(tripleToNTriples(quad)) || full;
    }
    if (full) {
      await context.stdout.flush();
      if (context.stdout.closed) {
        return;
      }
    }
  }
  await context.stdout.flush();
}

export const search: ICommand = {
  name: 'search',
  arguments: '<source> [subject] [predicate] [object] [options]',
  summary: 'Print the triples that match a pattern, as N-Triples',
  description: `Print the triples of an HDT file, a URL of one, or a dataset that match a pattern, as N-Triples.
Terms are written as in N-Triples, such as <http://example.org/s>, "text"@en, or _:b0.
A missing term, ?, or a variable such as ?x matches any term,
and a variable that occurs several times only matches equal terms.
Quote the terms in the shell, since <, >, and ? have special meanings there.`,
  options: {
    offset: { type: 'string', value: 'n', description: 'Skip the first n matching triples' },
    limit: { type: 'string', value: 'n', description: 'Print at most n triples' },
    count: { type: 'boolean', description: 'Print the number of matching triples instead' },
    ...OPEN_OPTIONS,
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1, 4);
    const pattern = [ 1, 2, 3 ].map(position => parsePatternTerm(this.name, positionals[position]));
    const offset = parseCount(this.name, 'offset', <string | undefined>values.offset);
    const limit = parseCount(this.name, 'limit', <string | undefined>values.limit);
    await withSource(positionals[0], openOptions(context, values), async(opened) => {
      if (values.count) {
        const count = Math.max(0, await countMatches(opened.source, pattern) - (offset ?? 0));
        await context.stdout.write(`${Math.min(count, limit ?? count)}\n`);
      } else {
        await writeMatches(context, opened.source, pattern, { offset, limit });
      }
    });
  },
};

export const dump: ICommand = {
  name: 'dump',
  arguments: '<source> [options]',
  summary: 'Print all triples, as N-Triples',
  description: 'Print all triples of an HDT file, a URL of one, or a dataset, as N-Triples.',
  options: OPEN_OPTIONS,
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    await withSource(positionals[0], { ...openOptions(context, values), noIndex: true }, async(opened) => {
      await writeMatches(context, opened.source, [], {});
    });
  },
};

export const index: ICommand = {
  name: 'index',
  arguments: '<file> [options]',
  summary: 'Write the index of an HDT file',
  description: `Write the index of an HDT file or a URL of one, which speeds up searches of which the subject is a wildcard,
to <file>.index.v1-1 next to the HDT file, where hdt-cpp also finds it.
Commands only use an index, and do not generate one, if it is needed and none exists.
The counts file of the HDT file is also written, as the counts command does, to <file>.counts for local files.`,
  options: {
    output: { type: 'string', short: 'o', value: 'file', description: 'The index file, which is required for URLs' },
    countsOutput: {
      type: 'string',
      value: 'file',
      description: 'The counts file, by default <file>.counts for local files, and none for URLs',
    },
    memoryBudget: {
      type: 'string',
      value: 'size',
      description: 'The approximate maximum memory for sorting, such as 512M or 2G. Defaults to 1G',
    },
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    const location = positionals[0];
    const memoryBudget = parseSize(this.name, 'memory-budget', <string | undefined>values.memoryBudget);
    let output = <string | undefined>values.output;
    if (output === undefined) {
      if (isUrl(location)) {
        throw new UsageError('--output is required for URLs', this.name);
      }
      output = `${location}.index.v1-1`;
    }
    const countsOutput = <string | undefined>values.countsOutput ?? (isUrl(location) ? undefined : `${location}.counts`);
    await writeIndex(location, output, memoryBudget, countsOutput);
  },
};

export const counts: ICommand = {
  name: 'counts',
  arguments: '<file> [options]',
  summary: 'Write the distinct subjects and objects of each predicate of an HDT file',
  description: `Write the number of distinct subjects and objects of each predicate of an HDT file,
to <file>.counts next to the HDT file.`,
  options: {
    output: { type: 'string', short: 'o', value: 'file', description: 'The counts file, which is required for URLs' },
    index: OPEN_OPTIONS.index,
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    const location = positionals[0];
    let output = <string | undefined>values.output;
    if (output === undefined) {
      if (isUrl(location)) {
        throw new UsageError('--output is required for URLs', this.name);
      }
      output = `${location}.counts`;
    }
    await writeCounts(location, output, <string | undefined>values.index);
  },
};

export const ranks: ICommand = {
  name: 'ranks',
  arguments: '<file> [options]',
  summary: 'Write the rank directories of an HDT file and its index',
  description: `Write the rank directories of an HDT file or a URL of one, and of its index if it has one,
which avoid that large files have to be read once when opening.
They are written as <file>.ranks and <index file>.ranks next to local files,
and to the current directory for URLs, from where they can be passed with --ranks and --index-ranks.`,
  options: {
    output: { type: 'string', short: 'o', value: 'file', description: 'The rank directory of the HDT file' },
    indexOutput: { type: 'string', value: 'file', description: 'The rank directory of the index' },
    index: OPEN_OPTIONS.index,
  },
  async run(context, values, positionals) {
    expectArguments(this, positionals, 1);
    const written = await writeRanks(positionals[0], {
      output: <string | undefined>values.output,
      indexOutput: <string | undefined>values.indexOutput,
      index: <string | undefined>values.index,
      onWarning: warningsTo(context),
    });
    if (written.length === 1) {
      await context.stderr.write('No index was found, so only the rank directory of the HDT file was written\n');
    }
  },
};
