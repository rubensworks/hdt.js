// Times triple patterns with hdt.js, built in the root of this repository.
// Usage: node tp.js <ids|strings|bindings> <file.hdt> <patterns.tsv> <passes>
//   ids: looks up the constants of each pattern once, then sums the three ids of every matching triple
//   strings: decodes every matching triple to terms and sums the lengths of their strings
//   bindings: matchBindings with encoded terms, as Comunica consumes them, counting the bindings
'use strict';
const { readFileSync } = require('node:fs');
const { HdtDocument } = require('../..');

function rssKb(field) {
  return Number(/\d+/u.exec(readFileSync('/proc/self/status', 'utf8')
    .split('\n').find(line => line.startsWith(field)))[0]);
}
const SEARCH = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: 4_096 };
const bindingsFactory = { bindings: entries => entries };

function literalLength(term) {
  return term.termType === 'Literal' ? term.language.length + term.datatype.value.length : 0;
}

// Ids of all combinations of the ids of the constants, of which a term can have several
function product(ids) {
  return ids.reduce((patterns, options) => patterns
    .flatMap(pattern => (options ?? [ 0 ]).map(id => [ ...pattern, id ])), [[]]);
}

async function run(document, mode, s, p, o, variables) {
  let count = 0;
  let sum = 0;
  let lookup = 0;
  let start = performance.now();
  if (mode === 'ids') {
    const ids = await Promise.all([ s, p, o ].map((term, role) => document.termToIds(term, role)));
    const combinations = product(ids);
    const scan = performance.now();
    lookup = scan - start;
    start = scan;
    for (const [ ps, pp, po ] of combinations) {
      for (const step of document.searcher.searchSteps(ps, pp, po, SEARCH)) {
        if (step instanceof Promise) {
          await step;
          continue;
        }
        const { subjects, predicates, objects, length } = step;
        for (let i = 0; i < length; i++) {
          sum += subjects[i] + predicates[i] + objects[i];
        }
        count += length;
      }
    }
    if (sum > Number.MAX_SAFE_INTEGER) {
      throw new Error('The sum of ids is inexact');
    }
  } else if (mode === 'strings') {
    for await (const batch of document.matchQuadBatches(s, p, o)) {
      for (const quad of batch) {
        sum += quad.subject.value.length + quad.predicate.value.length + quad.object.value.length +
          literalLength(quad.object);
      }
      count += batch.length;
    }
  } else {
    await new Promise((resolve, reject) => document
      .matchBindings(bindingsFactory, s ?? variables[0], p ?? variables[1], o ?? variables[2], undefined, { encodedTerms: true })
      .on('data', () => {
        count++;
      })
      .on('end', resolve)
      .on('error', reject));
  }
  return { count, sum, lookup, scan: performance.now() - start };
}

async function main() {
  const [ mode, path, patternsPath, passes ] = process.argv.slice(2);
  if (![ 'ids', 'strings', 'bindings' ].includes(mode)) {
    throw new Error(`Unknown mode ${mode}`);
  }
  const start = performance.now();
  const document = await HdtDocument.fromFile(path, { writeIndex: false });
  console.log(JSON.stringify({ load_ms: performance.now() - start, rss_kb: rssKb('VmRSS:') }));
  const DF = document.dataFactory;
  const variables = [ 's', 'p', 'o' ].map(name => DF.variable(name));
  const patterns = readFileSync(patternsPath, 'utf8').split('\n').filter(Boolean).map((line) => {
    const fields = line.split('\t');
    return [ fields[0], ...[ 1, 2, 3 ].map(i => fields[i] ? document.converter.stringToTerm(fields[i]) : null) ];
  });
  for (let pass = 1; pass <= Number(passes); pass++) {
    const shapes = new Map();
    for (const [ shape, s, p, o ] of patterns) {
      const result = await run(document, mode, s, p, o, variables);
      if (!shapes.has(shape)) {
        shapes.set(shape, { times: [], results: 0, lookup: 0, sig: 0n, chars: 0 });
      }
      const stats = shapes.get(shape);
      stats.times.push(result.scan * 1_000);
      stats.results += result.count;
      stats.lookup += result.lookup;
      // A hash of the sums of ids per pattern, or of the result counts if terms are decoded
      stats.sig = (stats.sig * 1_000_003n + BigInt(mode === 'ids' ? result.sum : result.count)) &
        0xFFFF_FFFF_FFFF_FFFFn;
      stats.chars += mode === 'strings' ? result.sum : 0;
    }
    for (const [ shape, stats ] of shapes) {
      const times = stats.times.sort((a, b) => a - b);
      console.log(JSON.stringify({
        pass,
        shape,
        n: times.length,
        results: stats.results,
        total_ms: times.reduce((a, b) => a + b, 0) / 1_000,
        lookup_ms: stats.lookup,
        median_us: times[Math.floor(times.length / 2)],
        p90_us: times[Math.floor(times.length * 9 / 10)],
        sig: String(stats.sig),
        ...mode === 'strings' ? { chars: stats.chars } : {},
      }));
    }
  }
  console.log(JSON.stringify({ rss_kb: rssKb('VmRSS:'), hwm_kb: rssKb('VmHWM:') }));
  await document.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
