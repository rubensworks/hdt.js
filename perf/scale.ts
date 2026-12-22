/* eslint-disable no-console */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';

/**
 * Benchmarks of real time over a generated dataset of about a million triples, for tracking performance in CI,
 * in the format of the customSmallerIsBetter tool of github-action-benchmark.
 *
 * node perf/scale.js measure [library root] > results.json
 * node perf/scale.js min <results.json>... > results.json
 * node perf/scale.js compare <head.json> <base.json> <head sha> <base sha> <run URL> <history URL> > comment.md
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
const type = DF.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type');
const person = DF.namedNode('http://xmlns.com/foaf/0.1/Person');
const name = DF.namedNode('http://xmlns.com/foaf/0.1/name');
const knows = DF.namedNode('http://xmlns.com/foaf/0.1/knows');
const label = DF.namedNode('http://www.w3.org/2000/01/rdf-schema#label');
const age = DF.namedNode(`${EX}age`);
const city = DF.namedNode(`${EX}city`);
const integer = DF.namedNode('http://www.w3.org/2001/XMLSchema#integer');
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
    entries.push({ name: entryName, unit, value: Number(value.toFixed(unit === 'ms' ? 1 : 3)) });
    console.error(`${entryName}: ${value.toFixed(3)} ${unit}`);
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
      const patterns = Array.from({ length: LOOKUPS }, pattern);
      // A first pass warms the caches and the optimizing compiler
      const run = async(): Promise<void> => {
        for (const [ subject, predicate, object ] of patterns) {
          for await (const batch of document.matchQuadBatches(subject, predicate, object, undefined, { limit: 100 })) {
            batch.at(0);
          }
        }
      };
      await run();
      add(`lookup ${shape}, up to 100 quads`, await time(5, run) * 1000 / LOOKUPS, 'us');
    }
    await document.close();

    const dataset = await library.HdtDataset.create(join(directory, 'dataset'), quads(0, 12_500));
    let next = PEOPLE;
    add('dataset update of one quad', await time(51, async() => {
      await dataset.update({ insert: [ DF.quad(personOf(next++), type, person) ]});
    }));
    await dataset.close();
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

function compare(
  head: IEntry[],
  base: IEntry[],
  headSha: string,
  baseSha: string,
  runUrl: string,
  history: string,
): string {
  const rows = head.map((entry) => {
    const previous = base.find(other => other.name === entry.name);
    if (!previous) {
      return `| ${entry.name} | ${entry.value} ${entry.unit} | | new |`;
    }
    const ratio = entry.value / previous.value;
    const flag = ratio > 1.2 ? ' :warning:' : (ratio < 0.8 ? ' :rocket:' : '');
    return `| ${entry.name} | ${entry.value} ${entry.unit} | ${previous.value} ${previous.unit} | ${ratio.toFixed(2)}${flag} |`;
  });
  const slower = head.filter((entry) => {
    const previous = base.find(other => other.name === entry.name);
    return previous && entry.value / previous.value > 1.2;
  }).length;
  return [
    '<!-- performance-comparison -->\n\n# Performance\n\n',
    slower === 0 ?
      'No benchmark is more than 20% slower.\n\n' :
      `${slower} of ${head.length} benchmarks are more than 20% slower.\n\n`,
    '| Benchmark | This pull request | Base | Ratio |\n|-|-|-|-|\n',
    rows.join('\n'),
    `\n\nThe best of 2 runs each of ${headSha} and the base commit ${baseSha}, on the same CI machine. `,
    'Shared CI machines vary by about 10% between runs, so only larger changes are meaningful.\n\n',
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
  } else if (command === 'compare' && args.length === 6) {
    const [ headFile, baseFile, headSha, baseSha, runUrl, history ] = args;
    process.stdout.write(compare(
      <IEntry[]> JSON.parse(readFileSync(headFile, 'utf8')),
      <IEntry[]> JSON.parse(readFileSync(baseFile, 'utf8')),
      headSha,
      baseSha,
      runUrl,
      history,
    ));
  } else {
    process.stderr.write([
      'Usage: scale.js measure [library root] | min <results.json>...',
      ' | compare <head.json> <base.json> <head sha> <base sha> <run URL> <history URL>\n',
    ].join(''));
    process.exitCode = 1;
  }
}

main().catch((error: Error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
