// Prints the tables of the README as Markdown, from the results of lookups.sh, startup.sh and create.sh.
// Per run, the faster of passes 2 and 3 counts, and per measurement the median over reps.
// Usage: node summarize.js [results directory, default work/results]
'use strict';
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const results = process.argv[2] ?? process.env.RESULTS ?? join(__dirname, 'work', 'results');
const NAMES = {
  'hdt.js': 'hdt.js',
  'hdt-cpp': 'hdt-cpp',
  'hdt-java': 'hdt-java',
  qendpoint: 'qEndpoint',
  rust: '`hdt` crate',
  'rust-cache': '`hdt` crate (cache)',
};
const CONFIGS = {
  'hdt.js': 'hdt.js',
  'hdt.js-1-thread': 'hdt.js, 1 thread',
  'hdt-cpp': 'hdt-cpp',
  'hdt-java': 'hdt-java',
  'hdt-java-canonical': 'hdt-java, `-canonicalntfile`',
  qendpoint: 'qEndpoint',
  'qendpoint-canonical': 'qEndpoint, `-canonicalntfile`',
  'qendpoint-disk': 'qEndpoint, `-canonicalntfile -disk`',
  rust: '`hdt` crate',
};
const FAILURES = { 'killed-disk': 'out of disk space', 'killed-rss': 'out of memory' };
const SHAPES = [ 'S??', 'SP?', 'S?O', 'SPO', '?PO', '??O', '?P?' ];
const scale = ds => Number(ds.replace('watdiv', ''));
const byScale = (a, b) => scale(a) - scale(b);

function median(values) {
  const sorted = values.filter(value => value !== undefined).sort((a, b) => a - b);
  if (sorted.length === 0) {
    return;
  }
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function group(map, key, create) {
  if (!map.has(key)) {
    map.set(key, create());
  }
  return map.get(key);
}

function rows(file) {
  return existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => line.split('\t')) : [];
}

function jsonLines(file) {
  return readFileSync(file, 'utf8').split('\n').filter(line => line.startsWith('{')).map(line => JSON.parse(line));
}

function ms(value) {
  if (value === undefined) {
    return '';
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1)} s`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(2)} s`;
  }
  return `${value >= 100 ? value.toFixed(0) : (value >= 10 ? value.toFixed(1) : value.toFixed(2))} ms`;
}

const mib = kb => kb === undefined ? '' : `${Math.round(kb / 1_024)}`;
const mb = bytes => bytes === undefined ? '' : (bytes / 1e6).toFixed(bytes < 10e6 ? 2 : 0);
const seconds = value => value === undefined ? '' : value.toFixed(value < 10 ? 2 : 1);
const ratio = (value, base) => value === undefined || !base ? '' : ` (${(value / base).toFixed(2)})`;

// The section of the largest dataset, with the others collapsed
function sections(parts) {
  return parts.map(({ title, body }, i) => i === parts.length - 1 ?
    `#### ${title}\n\n${body}` :
    `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>`).join('\n\n');
}

function table(header, body) {
  return [
    `| ${header.join(' | ')} |`,
    `|${header.map((_, i) => i === 0 ? ' --- ' : ' ---: ').join('|')}|`,
    ...body.map(row => `| ${row.join(' | ')} |`),
  ].join('\n');
}

// Lookups: per mode, dataset, implementation and shape, the measurements of the best pass of each rep
function lookups() {
  const directory = join(results, 'lookups');
  if (!existsSync(directory)) {
    return;
  }
  const data = new Map();
  for (const file of readdirSync(directory)) {
    const match = /^(ids|strings|bindings)-(.+)-(watdiv\d+)-r(\d+)\.jsonl$/u.exec(file);
    if (!match) {
      continue;
    }
    const [ , mode, impl, ds ] = match;
    const lines = jsonLines(join(directory, file));
    if (!lines.at(-1)?.hwm_kb) {
      console.error(`Incomplete: ${file}`);
      continue;
    }
    const best = new Map();
    for (const line of lines.filter(entry => entry.pass >= 2)) {
      const shape = group(best, line.shape, () => ({ ...line }));
      for (const key of [ 'total_ms', 'lookup_ms', 'median_us', 'p90_us' ]) {
        shape[key] = Math.min(shape[key], line[key]);
      }
    }
    const runs = group(group(group(data, mode, () => new Map()), ds, () => new Map()), impl, () => []);
    runs.push({ open: lines[0], end: lines.at(-1), shapes: best });
  }
  return data;
}

function summarizeLookups(data, mode, title, note) {
  const datasets = data.get(mode);
  if (!datasets) {
    return '';
  }
  const out = [];
  const totals = [];
  const differences = [];
  for (const ds of [ ...datasets.keys() ].sort(byScale)) {
    const impls = Object.keys(NAMES).filter(impl => datasets.get(ds).has(impl));
    const value = (impl, shape, key) => median(datasets.get(ds).get(impl).map(run => run.shapes.get(shape)?.[key]));
    const body = [];
    const sums = {};
    const lookupSums = {};
    for (const shape of SHAPES) {
      const counts = new Set();
      const signatures = new Set();
      for (const impl of impls) {
        for (const run of datasets.get(ds).get(impl)) {
          counts.add(run.shapes.get(shape)?.results);
          signatures.add(run.shapes.get(shape)?.sig);
        }
      }
      if (counts.size !== 1 || signatures.size !== 1) {
        differences.push(`${ds} ${shape}`);
      }
      const base = value('hdt.js', shape, 'total_ms');
      body.push([ shape, [ ...counts ][0], ...impls.map((impl) => {
        const total = value(impl, shape, 'total_ms');
        sums[impl] = (sums[impl] ?? 0) + total;
        lookupSums[impl] = (lookupSums[impl] ?? 0) + value(impl, shape, 'lookup_ms');
        return `${ms(total)}${impl === 'hdt.js' ? '' : ratio(total, base)}`;
      }) ]);
    }
    body.push([ '**All**', '', ...impls.map(impl => `**${ms(sums[impl])}**${impl === 'hdt.js' ? '' : ratio(sums[impl], sums['hdt.js'])}`) ]);
    if (mode === 'ids') {
      body.push([ 'Term lookups', '', ...impls.map(impl => `${ms(lookupSums[impl])}${impl === 'hdt.js' ?
'' :
        ratio(lookupSums[impl], lookupSums['hdt.js'])}`) ]);
    }
    body.push([ 'Peak RSS', '', ...impls.map(impl => `${mib(median(datasets.get(ds).get(impl)
      .map(run => run.end.hwm_kb)))} MiB`) ]);
    totals.push({ ds, impls, sums, lookupSums });
    out.push({ title: `Per shape on WatDiv ${scale(ds)}`, body: table([ 'Shape', 'Results', ...impls.map(impl => NAMES[impl]) ], body) });
  }
  const all = Object.keys(NAMES).filter(impl => totals.some(total => total.impls.includes(impl)));
  const summary = table([ 'Dataset', ...all.map(impl => NAMES[impl]) ], totals.map(({ ds, sums }) =>
    [ `WatDiv ${scale(ds)}`, ...all.map(impl => sums[impl] === undefined ?
      'not run' :
      `${ms(sums[impl])}${impl === 'hdt.js' ? '' : ratio(sums[impl], sums['hdt.js'])}`) ]));
  const agreement = differences.length === 0 ?
    `Result counts${mode === 'ids' ? ' and sums of ids' : ''} agree across implementations and reps.` :
    `Results differ for ${differences.join(', ')}.`;
  return `### ${title}\n\n${summary}\n\n${[ agreement, note ].filter(Boolean).join(' ')}\n\n${sections(out)}`;
}

function summarizeBindings(data) {
  const ids = data.get('ids');
  const bindings = data.get('bindings');
  if (!ids || !bindings) {
    return '';
  }
  const parts = [];
  for (const ds of [ ...bindings.keys() ].sort(byScale)) {
    const total = (mode, keys) => median(mode.get(ds).get('hdt.js').map(run => [ ...run.shapes.values() ]
      .reduce((sum, shape) => sum + keys.reduce((s, key) => s + shape[key], 0), 0)));
    const encoded = total(bindings, [ 'total_ms' ]);
    const raw = total(ids, [ 'total_ms', 'lookup_ms' ]);
    const counts = [ ...bindings.get(ds).get('hdt.js')[0].shapes.values() ].map(shape => shape.results).join(',');
    const idCounts = [ ...ids.get(ds).get('hdt.js')[0].shapes.values() ].map(shape => shape.results).join(',');
    parts.push(`${ms(encoded)} (${(encoded / raw).toFixed(1)}x) on WatDiv ${scale(ds)}` +
      `${counts === idCounts ? '' : ' (counts differ)'}`);
  }
  return `With \`matchBindings\` and \`encodedTerms: true\`, which creates a binding of encoded terms per triple, ` +
    `hdt.js takes ${parts.join(', ')}, relative to its id scan with term lookups.`;
}

function startup() {
  const directory = join(results, 'startup');
  if (!existsSync(directory)) {
    return '';
  }
  const processes = new Map();
  for (const [ impl, ds, rep, code, wall, , , peak ] of rows(join(results, 'startup.tsv'))) {
    if (code === '0') {
      processes.set(`${impl} ${ds} ${rep}`, { wall: Number(wall) * 1_000, peak: Number(peak) });
    }
  }
  const data = new Map();
  for (const file of readdirSync(directory)) {
    const match = /^(.+)-(watdiv\d+)-r(\d+)\.jsonl$/u.exec(file);
    const run = match && processes.get(`${match[1]} ${match[2]} ${match[3]}`);
    if (!run) {
      continue;
    }
    const [ open ] = jsonLines(join(directory, file));
    group(group(data, match[2], () => new Map()), match[1], () => []).push({ ...run, ...open });
  }
  const datasets = [ ...data.keys() ].sort(byScale);
  const impls = Object.keys(NAMES).filter(impl => datasets.some(ds => data.get(ds).has(impl)));
  const value = (ds, impl, key) => median((data.get(ds).get(impl) ?? []).map(run => run[key]));
  const opened = table([ 'Dataset', ...impls.map(impl => NAMES[impl]) ], datasets.map(ds => [ `WatDiv ${scale(ds)}`, ...impls.map((impl) => {
    const open = value(ds, impl, 'load_ms');
    return open === undefined ?
      'not run' :
        `${ms(open)}${impl === 'hdt.js' ? '' : ratio(open, value(ds, 'hdt.js', 'load_ms'))}, ` +
        `${mib(value(ds, impl, 'rss_kb'))} MiB`;
  }) ]));
  const smallest = datasets[0];
  const start = impls.map(impl => `${NAMES[impl]} ${ms(value(smallest, impl, 'wall') - value(smallest, impl, 'load_ms'))}`);
  return `${opened}\n\nStarting and exiting the process adds, for WatDiv ${scale(smallest)}: ${start.join(', ')}.`;
}

function creation() {
  const data = new Map();
  for (const [ config, ds, phase, , code, wall, user, system, peak, size ] of rows(join(results, 'create.tsv'))) {
    const runs = group(group(group(data, ds, () => new Map()), config, () => new Map()), phase, () => []);
    runs.push(code === '0' ?
        { wall: Number(wall), cpu: Number(user) + Number(system), peak: Number(peak), size: Number(size) } :
        { failed: code });
  }
  if (data.size === 0) {
    return '';
  }
  const tables = [];
  for (const ds of [ ...data.keys() ].sort(byScale)) {
    const configs = Object.keys(CONFIGS).filter(config => data.get(ds).has(config));
    const value = (config, phase, key) => median((data.get(ds).get(config).get(phase) ?? [])
      .filter(run => !run.failed).map(run => run[key]));
    const base = value('hdt.js', 'create', 'wall');
    tables.push({ title: `WatDiv ${scale(ds)}`, body: table(
      [ 'Configuration', 'Time (s)', 'CPU (s)', 'Peak RSS (MiB)', 'File (MB)', 'Index time (s)', 'Index RSS (MiB)', 'Index (MB)' ],
      configs.map((config) => {
        const failed = data.get(ds).get(config).get('create').find(run => run.failed);
        if (failed && value(config, 'create', 'wall') === undefined) {
          return [ CONFIGS[config], FAILURES[failed.failed] ?? `exit ${failed.failed}`, '', '', '', '', '', '' ];
        }
        const wall = value(config, 'create', 'wall');
        return [
          CONFIGS[config],
          `${seconds(wall)}${config === 'hdt.js' ? '' : ratio(wall, base)}`,
          seconds(value(config, 'create', 'cpu')),
          mib(value(config, 'create', 'peak')),
          mb(value(config, 'create', 'size')),
          seconds(value(config, 'index', 'wall')),
          mib(value(config, 'index', 'peak')),
          mb(value(config, 'index', 'size')),
        ];
      }),
    ) });
  }
  const verify = new Map();
  for (const [ config, ds, triples, md5 ] of rows(join(results, 'verify.tsv'))) {
    group(verify, ds, () => new Map()).set(config, `${triples} ${md5}`);
  }
  const checks = [ ...verify.keys() ].sort(byScale).map((ds) => {
    const distinct = new Set(verify.get(ds).values());
    return `WatDiv ${scale(ds)}: ${distinct.size === 1 ?
      `${[ ...distinct ][0].split(' ')[0]} triples from ${verify.get(ds).size} configurations` :
      'triples differ'}`;
  });
  return `${sections(tables)}\n\nhdt-cpp dumps the same triples in the same order from the files of all ` +
    `configurations: ${checks.join('; ')}.`;
}

const data = lookups();
console.log([
  data && summarizeLookups(data, 'ids', 'Lookups with encoded terms', summarizeBindings(data)),
  data && summarizeLookups(data, 'strings', 'Lookups with decoded terms'),
  `### Startup\n\n${startup()}`,
  `### Creation\n\n${creation()}`,
].filter(Boolean).join('\n\n'));
