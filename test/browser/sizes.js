// Measures the sizes of browser bundles of the package as it is published, with bundlers that are not configured for it,
// in the format of the customSmallerIsBetter tool of github-action-benchmark, or compares two such measurements.
//
// node test/browser/sizes.js measure [repository root] > sizes.json
// node test/browser/sizes.js compare <head.json> <base.json> <head sha> <base sha> <CI run URL> <history URL> > comment.md
//
// The package is packed from the given root, and bundled in its test/browser directory, so that its own dependencies
// are used, which lets this script measure the base commit of a pull request.
const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { constants, gzipSync } = require('node:zlib');

// What applications import: everything, or only what reading documents needs, of which bundlers leave out the rest
const ENTRIES = {
  everything: 'import * as hdt from \'hdt-js\';\nglobalThis.hdt = hdt;\n',
  'HdtDocument only': 'import { HdtDocument } from \'hdt-js\';\nglobalThis.open = url => HdtDocument.fromUrl(url);\n',
};

/**
 * Pack the package of a repository, which builds it, and extract it where its entries resolve it.
 */
function pack(root, target) {
  const directory = mkdtempSync(join(tmpdir(), 'hdt-js-pack-'));
  try {
    execFileSync('npm', [ 'pack', '--loglevel=warn', '--pack-destination', directory ], { cwd: root, stdio: 'ignore' });
    const tarball = readdirSync(directory).find(file => file.endsWith('.tgz'));
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    execFileSync('tar', [ '-xzf', join(directory, tarball), '-C', target, '--strip-components=1' ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function bundleWithWebpack(webpack, entry, output) {
  return new Promise((resolve, reject) => {
    webpack({
      mode: 'production',
      entry,
      output: { path: output, filename: 'bundle.js' },
      performance: { hints: false },
    }, (error, stats) => {
      if (error || stats.hasErrors()) {
        reject(error ?? new Error(stats.toString({ preset: 'errors-only' })));
      } else {
        resolve();
      }
    });
  });
}

async function bundleWithVite(build, directory, output) {
  await build({
    root: directory,
    configFile: false,
    logLevel: 'error',
    build: { outDir: output, emptyOutDir: true },
  });
}

/**
 * The JavaScript files of a bundle, concatenated in a stable order.
 */
function contentsOf(directory) {
  const files = readdirSync(directory, { recursive: true }).filter(file => String(file).endsWith('.js')).sort();
  return Buffer.concat(files.map(file => readFileSync(join(directory, String(file)))));
}

async function measure(directory) {
  const root = resolve(directory);
  const work = join(root, 'test', 'browser', 'dist', 'sizes');
  // Bundlers resolve the package from the node_modules directory next to the entries, and its dependencies from the root
  pack(root, join(root, 'test', 'browser', 'node_modules', 'hdt-js'));
  rmSync(work, { recursive: true, force: true });
  const webpack = require(require.resolve('webpack', { paths: [ root ]}));
  const { build } = await import(require.resolve('vite', { paths: [ root ]}));
  const entries = [];
  for (const [ name, code ] of Object.entries(ENTRIES)) {
    const directory = join(work, name.replaceAll(' ', '-'));
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, 'index.js'), code);
    writeFileSync(join(directory, 'index.html'), '<!DOCTYPE html><script type="module" src="./index.js"></script>\n');
    await bundleWithWebpack(webpack, join(directory, 'index.js'), join(directory, 'webpack'));
    await bundleWithVite(build, directory, join(directory, 'vite'));
    for (const bundler of [ 'webpack', 'vite' ]) {
      const contents = contentsOf(join(directory, bundler));
      const bundle = `${name} (${bundler})`;
      entries.push(
        { name: `${bundle} - minified`, unit: 'bytes', value: contents.length },
        { name: `${bundle} - gzipped`, unit: 'bytes', value: gzipSync(contents, { level: constants.Z_BEST_COMPRESSION }).length },
      );
    }
  }
  return entries;
}

function formatBytes(bytes, signed = false) {
  const sign = signed && bytes > 0 ? '+' : '';
  return Math.abs(bytes) < 1000 ? `${sign}${bytes} B` : `${sign}${(bytes / 1000).toFixed(2)} kB`;
}

function formatChange(current, previous) {
  const difference = current - previous;
  if (difference === 0) {
    return '`0 B`';
  }
  return `\`${formatBytes(difference, true)}\` (${difference > 0 ? '+' : ''}${(difference * 100 / previous).toFixed(2)}%)`;
}

function compare(head, base, headSha, baseSha, runUrl, history) {
  const value = (entries, name) => entries.find(entry => entry.name === name)?.value;
  const bundles = [ ...new Set([ ...head, ...base ].map(entry => entry.name.replace(/ - (?:minified|gzipped)$/u, ''))) ];
  let changed = 0;
  const rows = bundles.map((bundle) => {
    const cells = [ 'minified', 'gzipped' ].flatMap((metric) => {
      const current = value(head, `${bundle} - ${metric}`);
      const previous = value(base, `${bundle} - ${metric}`);
      if (current !== previous) {
        changed++;
      }
      if (current === undefined) {
        return [ 'removed', '' ];
      }
      return [ `\`${formatBytes(current)}\``, previous === undefined ? 'new' : formatChange(current, previous) ];
    });
    return `| \`${bundle}\` | ${cells.join(' | ')} |`;
  });
  return [
    '<!-- bundle-size-comparison -->\n\n# Bundle sizes\n\n',
    changed === 0 ? 'No bundle sizes changed.\n\n' : 'Bundle sizes changed.\n\n',
    '| Bundle | Minified | Change | Gzipped | Change |\n|-|-|-|-|-|\n',
    rows.join('\n'),
    `\n\nSizes are of ${headSha}, and changes are relative to the base commit ${baseSha}.\n\n`,
    `See the [history of the base branch](${history}). Measured by [this CI run](${runUrl}).\n`,
  ].join('');
}

async function main() {
  const [ command, ...args ] = process.argv.slice(2);
  if (command === 'measure' && args.length <= 1) {
    process.stdout.write(`${JSON.stringify(await measure(args[0] ?? join(__dirname, '..', '..')), null, 2)}\n`);
  } else if (command === 'compare' && args.length === 6) {
    const [ headFile, baseFile, headSha, baseSha, runUrl, history ] = args;
    process.stdout.write(compare(
      JSON.parse(readFileSync(headFile, 'utf8')),
      JSON.parse(readFileSync(baseFile, 'utf8')),
      headSha,
      baseSha,
      runUrl,
      history,
    ));
  } else {
    process.stderr.write('Usage: sizes.js measure [repository root] | compare <head.json> <base.json> <head sha> <base sha> <CI run URL> <history URL>\n');
    process.exitCode = 1;
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
