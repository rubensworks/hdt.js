/* eslint-disable no-console */
import { execFile } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import type { IChunkStorage, IStoredChunk, ITemporaryFile } from '..';

/**
 * Benchmarks over a generated dataset of about a million triples, for tracking performance in CI,
 * in the format of the customSmallerIsBetter tool of github-action-benchmark.
 * Most are timings, which vary with the machine.
 * Reads over HTTP are also counted in requests and bytes, which do not.
 * Peak memory and disk are of temporary files and results of writing, which vary less than timings.
 *
 * node perf/scale.js measure [library root] > results.json
 * node perf/scale.js min <results.json>... > results.json
 * node perf/scale.js compare <head.json> <base.json> <run URL> <history URL> > comment.md
 *
 * The library is loaded from the given root, so that this script can measure the base commit of a pull request.
 */

type Library = typeof import('..');

interface IEntry {
  name: string;
  unit: string;
  value: number;
}

const DF = new DataFactory();
const EX = 'http://example.org/';
const PEOPLE = 125_000;
const CITIES = 1_000;
const LOOKUPS = 2_000;
// Patterns per shape over HTTP, each on a newly opened document
const REMOTE_PATTERNS = 10;
// Milliseconds before each HTTP response, so that timings over HTTP mostly count sequential round trips
const LATENCY = 10;
// Pages and costs of requests 16 times smaller than the defaults, as if this file were 16 times larger,
// and paged bitmaps, which the defaults only page in files of more than 500M triples
const SMALL_PAGES = { pageSize: 1_024, dictionaryPageSize: 4_096, readCost: 16_384, residentSize: 16_384 };
// Units of counts, which do not vary between runs
const COUNTS = new Set([ 'requests', 'bytes' ]);
// The unit of peak memory, which varies less than timings
const MEMORY = 'MiB';
// The unit of peak disk usage, of temporary files and results together
const DISK = 'MiB on disk';
const type = DF.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type');
const person = DF.namedNode('http://xmlns.com/foaf/0.1/Person');
const name = DF.namedNode('http://xmlns.com/foaf/0.1/name');
const knows = DF.namedNode('http://xmlns.com/foaf/0.1/knows');
const label = DF.namedNode('http://www.w3.org/2000/01/rdf-schema#label');
const age = DF.namedNode(`${EX}age`);
const city = DF.namedNode(`${EX}city`);
const integer = DF.namedNode('http://www.w3.org/2001/XMLSchema#integer');
const string = 'http://www.w3.org/2001/XMLSchema#string';
const [ subjectVariable, predicateVariable, objectVariable ] = [ 's', 'p', 'o' ].map(value => DF.variable(value));
// Bindings as their entries, which costs less than any bindings of an engine
const bindingsFactory = <RDF.BindingsFactory> <unknown> {
  bindings: (entries: [RDF.Variable, RDF.Term][]) => entries,
};
const personOf = (i: number): RDF.NamedNode => DF.namedNode(`${EX}person/${i}`);
const cityOf = (i: number): RDF.NamedNode => DF.namedNode(`${EX}city/${i % CITIES}`);

/**
 * Eight triples per person, with literals of several kinds, links between people, and shared cities.
 */
function* quads(from = 0, to = PEOPLE): Generator<RDF.Quad> {
  for (let i = from; i < to; i++) {
    const subject = personOf(i);
    yield DF.quad(subject, type, person);
    yield DF.quad(subject, name, DF.literal(`Person ${i}`));
    yield DF.quad(subject, label, DF.literal(`Persoon ${i}`, 'nl'));
    yield DF.quad(subject, age, DF.literal(String(i % 90), integer));
    yield DF.quad(subject, city, cityOf(i));
    for (const offset of [ 1, 7, 31 ]) {
      yield DF.quad(subject, knows, personOf((i + offset) % PEOPLE));
    }
  }
}

function toNTriples(term: RDF.Term): string {
  if (term.termType !== 'Literal') {
    return `<${term.value}>`;
  }
  if (term.language) {
    return `"${term.value}"@${term.language}`;
  }
  return term.datatype.value === string ? `"${term.value}"` : `"${term.value}"^^<${term.datatype.value}>`;
}

function writeNTriples(path: string, triples: Iterable<RDF.Quad>): void {
  const file = openSync(path, 'w');
  let lines: string[] = [];
  for (const quad of triples) {
    lines.push(`${toNTriples(quad.subject)} ${toNTriples(quad.predicate)} ${toNTriples(quad.object)} .\n`);
    if (lines.length === 65_536) {
      writeSync(file, lines.join(''));
      lines = [];
    }
  }
  writeSync(file, lines.join(''));
  closeSync(file);
}

/**
 * A fetch function that serves files from memory, answering each request after a delay, and counts them.
 */
function serve(files: Map<string, Uint8Array>): { fetch: typeof fetch; counts: { requests: number; bytes: number }} {
  const counts = { requests: 0, bytes: 0 };
  const serveFile = async(input: string, init: RequestInit = {}): Promise<Response> => {
    counts.requests++;
    await new Promise(done => setTimeout(done, LATENCY));
    const file = files.get(new URL(input).pathname.slice(1));
    if (!file) {
      return new Response(null, { status: 404 });
    }
    if (init.method === 'HEAD') {
      return new Response(null, { headers: [[ 'content-length', String(file.length) ]]});
    }
    const [ , first, last ] = /^bytes=(\d+)-(\d+)$/u.exec(new Headers(init.headers).get('range')!)!;
    const start = Number(first);
    const end = Math.min(Number(last), file.length - 1);
    if (start >= file.length) {
      return new Response(null, { status: 416 });
    }
    counts.bytes += end - start + 1;
    return new Response(file.slice(start, end + 1), {
      status: 206,
      headers: [[ 'content-range', `bytes ${start}-${end}/${file.length}` ]],
    });
  };
  return { fetch: <typeof fetch> <unknown> serveFile, counts };
}

interface ICountedFile {
  add: (bytes: number) => void;
  remove: () => Promise<void>;
}

/**
 * Chunk storage that counts the bytes of its files, of which the peak also counts the bytes of results so far.
 */
class DiskUsage implements IChunkStorage {
  public peak = 0;
  private bytes = 0;

  public constructor(private readonly storage: IChunkStorage) {}

  /**
   * Count bytes that are written, or removed if negative.
   */
  public add(bytes: number): void {
    this.bytes += bytes;
    this.peak = Math.max(this.peak, this.bytes);
  }

  public async store(chunk: AsyncIterable<Uint8Array>): Promise<IStoredChunk> {
    const file = this.counted({ remove: async() => {} });
    const stored = await this.storage.store((async function* () {
      for await (const bytes of chunk) {
        file.add(bytes.length);
        yield bytes;
      }
    })());
    return { open: options => stored.open(options), remove: () => file.remove().then(() => stored.remove()) };
  }

  public async createFile(): Promise<ITemporaryFile> {
    const created = await this.storage.createFile!();
    const file = this.counted(created);
    return {
      append: (bytes) => {
        file.add(bytes.length);
        created.append(bytes);
      },
      read: () => created.read(),
      remove: () => file.remove(),
    };
  }

  public close(): Promise<void> {
    return this.storage.close();
  }

  /**
   * A file of which the bytes are counted until it is removed.
   */
  private counted(file: { remove: () => Promise<void> }): ICountedFile {
    let size = 0;
    return {
      add: (bytes) => {
        size += bytes;
        this.add(bytes);
      },
      remove: () => {
        this.add(-size);
        size = 0;
        return file.remove();
      },
    };
  }
}

/**
 * The bytes of the files in a directory, of which files may be removed meanwhile.
 */
function directorySize(path: string): number {
  let total = 0;
  try {
    for (const entry of readdirSync(path, { recursive: true, withFileTypes: true })) {
      if (entry.isFile()) {
        total += statSync(join(entry.parentPath, entry.name), { throwIfNoEntry: false })?.size ?? 0;
      }
    }
  } catch {
    // A directory was removed while it was listed
  }
  return total;
}

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of chunks) {
    parts.push(new Uint8Array(chunk));
    length += chunk.length;
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

function median(values: number[]): number {
  const sorted = [ ...values ].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * The median time in milliseconds of running a task a number of times.
 */
async function time(runs: number, task: () => Promise<unknown>): Promise<number> {
  const times: number[] = [];
  for (let run = 0; run < runs; run++) {
    const start = performance.now();
    await task();
    times.push(performance.now() - start);
  }
  return median(times);
}

/**
 * The median time in microseconds per input of running a task on each input, after a first pass over them.
 */
async function microseconds<T>(inputs: T[], task: (input: T) => Promise<unknown>): Promise<number> {
  const run = async(): Promise<void> => {
    for (const input of inputs) {
      await task(input);
    }
  };
  // A first pass warms the caches and the optimizing compiler
  await run();
  return await time(5, run) * 1000 / inputs.length;
}

let seed = 42;
function random(n: number): number {
  seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
  return seed % n;
}

async function measure(root: string): Promise<IEntry[]> {
  // eslint-disable-next-line ts/no-var-requires, ts/no-require-imports
  const library = <Library> require(resolve(root));
  const entries: IEntry[] = [];
  const add = (entryName: string, value: number, unit = 'ms'): void => {
    const decimals = unit === 'ms' || unit === MEMORY || unit === DISK ? 1 : 3;
    entries.push({ name: entryName, unit, value: Number(value.toFixed(decimals)) });
    console.error(`${entryName}: ${COUNTS.has(unit) ? value : value.toFixed(3)} ${unit}`);
  };
  const directory = mkdtempSync(join(tmpdir(), 'hdt-js-scale-'));
  try {
    let bytes = new Uint8Array();
    add('write 1M triples', await time(3, async() => {
      bytes = await collect(library.serializeHdt(quads(), { issued: new Date(0) }));
    }));
    add('write 1M triples in chunks of 16 MB, merged via temporary files', await time(3, async() => {
      await collect(library.serializeHdt(quads(), { issued: new Date(0), memoryBudget: 16_777_216 }));
    }));
    const disk = new DiskUsage(new library.ChunkStorageFile(directory));
    for await (const bytes of library.serializeHdt(quads(), { memoryBudget: 16_777_216, chunkStorage: disk })) {
      disk.add(bytes.length);
    }
    await disk.close();
    add('write 1M triples in chunks of 16 MB: peak disk of temporary files and result', disk.peak / 1_048_576, DISK);
    const halves = [ 0, 1 ]
      .map(half => collect(library.serializeHdt(quads(half * PEOPLE / 2, (half + 1) * PEOPLE / 2))));
    const [ first, second ] = await Promise.all(halves);
    add('merge 2 files of 500k triples', await time(3, async() => {
      const documents = await Promise.all([ first, second ]
        .map(part => library.HdtDocument.fromBuffer(part, { index: false })));
      await collect(library.catHdt(documents, { issued: new Date(0) }));
    }));
    add('generate index in memory', await time(3, async() => {
      const document = await library.HdtDocument.fromBuffer(bytes, { index: false });
      await document.getIndex();
    }));
    const path = join(directory, 'people.hdt');
    writeFileSync(path, bytes);
    add('generate index on disk', await time(3, async() => {
      const document = await library.HdtDocument.fromFile(path, { index: false, writeIndex: false });
      rmSync(`${path}.index.v1-1`, { force: true });
      await document.generateIndexFile(`${path}.index.v1-1`);
      await document.close();
    }));
    add('open file with index', await time(9, async() => {
      const document = await library.HdtDocument.fromFile(path);
      await document.getIndex();
      await document.close();
    }));

    const document = await library.HdtDocument.fromFile(path);
    await document.getIndex();
    const lookups: [string, () => [RDF.Term | null, RDF.Term | null, RDF.Term | null]][] = [
      [ 'S??', () => [ personOf(random(PEOPLE)), null, null ] ],
      [ 'SPO', () => {
        const i = random(PEOPLE);
        return [ personOf(i), city, cityOf(i) ];
      } ],
      [ '??O', () => [ null, null, cityOf(random(CITIES)) ] ],
      [ '?PO', () => [ null, city, cityOf(random(CITIES)) ] ],
      [ '?P? (first 100)', () => [ null, [ name, knows, age ][random(3)], null ] ],
    ];
    for (const [ shape, pattern ] of lookups) {
      add(`lookup ${shape}, up to 100 quads`, await microseconds(
        Array.from({ length: LOOKUPS }, pattern),
        async([ subject, predicate, object ]) => {
          for await (const batch of document.matchQuadBatches(subject, predicate, object, undefined, { limit: 100 })) {
            batch.at(0);
          }
        },
      ), 'us');
    }

    // Whole patterns, which mostly take turning ids into terms
    add('scan ?P?, 375k quads', await time(5, async() => {
      for await (const batch of document.matchQuadBatches(null, knows, null)) {
        batch.at(0);
      }
    }));
    add('scan ???, 1M quads', await time(5, async() => {
      for await (const batch of document.matchQuadBatches(null, null, null)) {
        batch.at(0);
      }
    }));
    add('bindings ?P?, 375k', await time(5, () => document
      .matchBindings(bindingsFactory, subjectVariable, knows, objectVariable).toArray()));

    // Comunica matches bindings, such as for the bound terms of bind joins, and counts patterns to plan joins
    const people = (length = LOOKUPS): number[] => Array.from({ length }, () => random(PEOPLE));
    add('bindings SP?', await microseconds(people(), i => document
      .matchBindings(bindingsFactory, personOf(i), knows, objectVariable).toArray()), 'us');
    add('bindings ?PO, in the order of subjects', await microseconds(people(), i => document
      .matchBindings(bindingsFactory, subjectVariable, city, cityOf(i)).toArray()), 'us');
    add('bindings ?P? with an unused subject, up to 100', await microseconds(people(), i => document
      .matchBindings(bindingsFactory, subjectVariable, [ name, knows, age ][i % 3], objectVariable, undefined, {
        unusedVariables: [ subjectVariable ],
        limit: 100,
      }).toArray()), 'us');
    // Skipping to an offset in a predicate takes milliseconds, so there are fewer of these
    add('bindings ?P? from an offset, 10', await microseconds(people(LOOKUPS / 10), i => document
      .matchBindings(bindingsFactory, subjectVariable, knows, objectVariable, undefined, { offset: i, limit: 10 })
      .toArray()), 'us');
    add('bindings ??? from an offset, 10', await microseconds(people(), i => document
      .matchBindings(bindingsFactory, subjectVariable, predicateVariable, objectVariable, undefined, {
        offset: i * 8,
        limit: 10,
      }).toArray()), 'us');
    add('count S?O', await microseconds(people(), i => document
      .countQuadsCardinality(personOf(i), null, personOf((i + 7) % PEOPLE))), 'us');
    add('count ?PO', await microseconds(people(), i => document
      .countQuadsCardinality(null, knows, personOf(i))), 'us');
    add('count ??O', await microseconds(people(), i => document
      .countQuadsCardinality(null, null, cityOf(i))), 'us');
    const predicates = [ type, name, label, age, city, knows ];
    const distinctTimes: number[] = [];
    for (let run = 0; run < 5; run++) {
      // Distinct counts are cached, so each run counts them on a newly opened document
      const opened = await library.HdtDocument.fromFile(path);
      await opened.getIndex();
      const start = performance.now();
      for (const predicate of predicates) {
        opened.countDistinctTerms!([ 'subject' ], [ undefined, predicate ]);
        opened.countDistinctTerms!([ 'object' ], [ undefined, predicate ]);
      }
      distinctTimes.push(performance.now() - start);
      await opened.close();
    }
    add('distinct subjects and objects of each predicate', median(distinctTimes));
    const firstDistinctTimes: number[] = [];
    for (let run = 0; run < 5; run++) {
      // A query that needs the distinct objects of one predicate, on a newly opened document
      const opened = await library.HdtDocument.fromFile(path);
      await opened.getIndex();
      const start = performance.now();
      opened.countDistinctTerms!([ 'object' ], [ undefined, knows ]);
      firstDistinctTimes.push(performance.now() - start);
      await opened.close();
    }
    add('distinct objects of one predicate', median(firstDistinctTimes));
    // Earlier versions have no counts files
    if ('serializeCounts' in document) {
      writeFileSync(`${path}.counts`, await document.serializeCounts());
      const countedTimes: number[] = [];
      for (let run = 0; run < 5; run++) {
        const opened = await library.HdtDocument.fromFile(path);
        await opened.getIndex();
        const start = performance.now();
        opened.countDistinctTerms!([ 'object' ], [ undefined, knows ]);
        countedTimes.push(performance.now() - start);
        await opened.close();
      }
      add('distinct objects of one predicate, with a counts file', median(countedTimes));
      rmSync(`${path}.counts`);
    }

    // Cold patterns over HTTP, of 6 shapes, each counted and then matched like Comunica does
    const server = serve(new Map([
      [ 'people.hdt', bytes ],
      [ 'people.hdt.index.v1-1', readFileSync(`${path}.index.v1-1`) ],
      [ 'people.hdt.ranks', await document.serializeRanks() ],
      [ 'people.hdt.index.v1-1.ranks', await document.serializeIndexRanks() ],
    ]));
    // The same patterns, whichever benchmarks come before
    seed = 42;
    const remoteLookups: typeof lookups = [ ...lookups, [ 'SP?', () => [ personOf(random(PEOPLE)), knows, null ] ]];
    const remotePatterns = remoteLookups.flatMap(([ , pattern ]) => Array.from({ length: REMOTE_PATTERNS }, pattern));
    for (const [ suffix, options ] of <const> [[ '', {}], [ ' with small pages', SMALL_PAGES ]]) {
      const opening = { requests: 0, bytes: 0 };
      const milliseconds = await time(3, async() => {
        server.counts.requests = 0;
        server.counts.bytes = 0;
        const remote = await library.HdtDocument.fromUrl('http://hdt.test/people.hdt', { ...options, fetch: server.fetch });
        Object.assign(opening, server.counts);
        for (const [ subject, predicate, object ] of remotePatterns) {
          await remote.countQuadsCardinality(subject, predicate, object);
          await remote.matchBindings(
            bindingsFactory,
            subject ?? subjectVariable,
            predicate ?? predicateVariable,
            object ?? objectVariable,
            undefined,
            { limit: 100 },
          ).toArray();
        }
        await remote.close();
      });
      const patterns = `${remotePatterns.length} patterns over HTTP${suffix}`;
      if (suffix === '') {
        // Opening does not depend on the page size
        add('open over HTTP: requests', opening.requests, 'requests');
        add('open over HTTP: bytes', opening.bytes, 'bytes');
      }
      add(`${patterns}: requests`, server.counts.requests, 'requests');
      add(`${patterns}: bytes`, server.counts.bytes, 'bytes');
      add(`${patterns}, ${LATENCY} ms per request`, milliseconds);
    }
    await document.close();

    const dataset = await library.HdtDataset.create(join(directory, 'dataset'), quads(0, 12_500));
    let next = PEOPLE;
    add('dataset update of one quad', await time(51, async() => {
      await dataset.update({ insert: [ DF.quad(personOf(next++), type, person) ]});
    }));
    await dataset.close();

    // The command line interface of the given library, if it has one
    const cli = join(root, 'bin', 'hdt-js.js');
    if (existsSync(cli)) {
      const ntriples = join(directory, 'people.nt');
      writeNTriples(ntriples, quads());
      // Reports the peak memory of the process, including its worker threads, when it exits
      const report = join(directory, 'max-rss');
      const preload = join(directory, 'max-rss.js');
      writeFileSync(preload, [
        `if (require('node:worker_threads').isMainThread) {`,
        `  process.on('exit', () => require('node:fs')`,
        `    .writeFileSync(${JSON.stringify(report)}, String(process.resourceUsage().maxRSS)));`,
        '}\n',
      ].join('\n'));
      // Temporary files and the result, of which the size is sampled while writing
      const files = join(directory, 'create');
      const temporary = join(files, 'tmp');
      mkdirSync(temporary, { recursive: true });
      const output = join(files, 'created.hdt');
      for (const [ suffix, args, chunked ] of <const> [
        [ '', [], false ],
        [ ' with 1 thread', [ '--threads', '1' ], false ],
        [ ' in chunks of 16 MB', [ '--memory-budget', '16M' ], true ],
      ]) {
        let kibibytes = 0;
        let peak = 0;
        add(`hdt-js create from 1M N-Triples${suffix}`, await time(1, async() => {
          rmSync(output, { force: true });
          const sampling = setInterval(() => {
            peak = Math.max(peak, directorySize(files));
          }, 1);
          try {
            await promisify(execFile)(
              process.execPath,
              [ '--require', preload, cli, 'create', ntriples, '-o', output, ...args ],
              // eslint-disable-next-line ts/naming-convention
              { env: { ...process.env, TMPDIR: temporary }},
            );
          } finally {
            clearInterval(sampling);
          }
          kibibytes = Number(readFileSync(report, 'utf8'));
        }));
        add(`hdt-js create from 1M N-Triples${suffix}: peak memory`, kibibytes / 1024, MEMORY);
        if (chunked) {
          add(`hdt-js create from 1M N-Triples${suffix}: peak disk, sampled every ms`, peak / 1_048_576, DISK);
        }
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  return entries;
}

/**
 * The smallest value of each entry over multiple measurements, to reduce the noise of shared CI machines.
 */
function minimum(results: IEntry[][]): IEntry[] {
  return results[0].map(entry => ({
    ...entry,
    value: Math.min(...results.map(result => result.find(other => other.name === entry.name)?.value ?? entry.value)),
  }));
}

function format(entry: IEntry): string {
  return `${COUNTS.has(entry.unit) ? entry.value.toLocaleString('en-US') : entry.value} ${entry.unit}`;
}

function compare(
  head: IEntry[],
  base: IEntry[],
  runUrl: string,
  history: string,
): string {
  const rows = head.map((entry) => {
    const previous = base.find(other => other.name === entry.name);
    if (!previous) {
      return { entry, row: `| ${entry.name} | ${format(entry)} | | new |` };
    }
    const ratio = entry.value / previous.value;
    // Counts do not vary between runs, so any change is flagged
    const [ worse, better ] = COUNTS.has(entry.unit) ?
        [ 1, 1 ] :
        (entry.unit === MEMORY || entry.unit === DISK ? [ 1.1, 0.9 ] : [ 1.2, 0.8 ]);
    const change = ratio > worse ? 'worse' : (ratio < better ? 'better' : undefined);
    const flag = change === 'worse' ? ' :warning:' : (change === 'better' ? ' :rocket:' : '');
    return {
      entry,
      change,
      row: `| ${entry.name} | ${format(entry)} | ${format(previous)} | ${ratio.toFixed(2)}${flag} |`,
    };
  });
  const kinds: Record<string, string> = { [MEMORY]: 'memory', [DISK]: 'disk' };
  const kind = (unit: string): string => COUNTS.has(unit) ? 'counts' : (kinds[unit] ?? 'timings');
  const summary = (of: string, worse: string, better: string): string => {
    const compared = rows.filter(({ entry }) => kind(entry.unit) === of &&
      base.some(other => other.name === entry.name));
    const number = (change?: string): number => compared.filter(row => row.change === change).length;
    return `${number('worse')} ${worse}, ${number('better')} ${better}, ${number()} unchanged`;
  };
  const header = '| Benchmark | This pull request | Base | Ratio |\n|-|-|-|-|\n';
  const changed = rows.filter(({ change }) => change);
  return [
    '<!-- performance-comparison -->\n\n# Performance\n\n',
    `Timings: ${summary('timings', 'more than 20% slower', 'more than 20% faster')}.\n`,
    `Peak memory: ${summary('memory', 'more than 10% higher', 'more than 10% lower')}.\n`,
    `Peak disk: ${summary('disk', 'more than 10% higher', 'more than 10% lower')}.\n`,
    `Requests and bytes over HTTP: ${summary('counts', 'more', 'fewer')}.\n\n`,
    changed.length > 0 ? `${header}${changed.map(({ row }) => row).join('\n')}\n\n` : '',
    `<details><summary>All ${rows.length} benchmarks</summary>\n\n${header}`,
    rows.map(({ row }) => row).join('\n'),
    '\n\n</details>\n\n',
    `See the [history of the base branch](${history}). Measured by [this CI run](${runUrl}).\n`,
  ].join('');
}

async function main(): Promise<void> {
  const [ command, ...args ] = process.argv.slice(2);
  if (command === 'measure' && args.length <= 1) {
    process.stdout.write(`${JSON.stringify(await measure(args[0] ?? join(__dirname, '..')), null, 2)}\n`);
  } else if (command === 'min' && args.length > 0) {
    const results = args.map(file => <IEntry[]> JSON.parse(readFileSync(file, 'utf8')));
    process.stdout.write(`${JSON.stringify(minimum(results), null, 2)}\n`);
  } else if (command === 'compare' && args.length === 4) {
    const [ headFile, baseFile, runUrl, history ] = args;
    process.stdout.write(compare(
      <IEntry[]> JSON.parse(readFileSync(headFile, 'utf8')),
      <IEntry[]> JSON.parse(readFileSync(baseFile, 'utf8')),
      runUrl,
      history,
    ));
  } else {
    process.stderr.write([
      'Usage: scale.js measure [library root] | min <results.json>...',
      ' | compare <head.json> <base.json> <run URL> <history URL>\n',
    ].join(''));
    process.exitCode = 1;
  }
}

main().catch((error: Error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
