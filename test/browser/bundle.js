// Bundles index.js with the package as it is published, via `npm pack`, with bundlers that are not configured for it,
// to check that its browser field excludes all Node.js modules.
const { execFileSync } = require('node:child_process');
const { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const webpack = require('webpack');

const ROOT = join(__dirname, '..', '..');
// The tests import the package from here, and its dependencies from the root
const PACKAGE = join(__dirname, 'node_modules', 'hdt-js');
const DIST = join(__dirname, 'dist');

/**
 * Pack the package, which builds it, and extract it.
 */
function pack() {
  const directory = mkdtempSync(join(tmpdir(), 'hdt-js-pack-'));
  try {
    execFileSync('npm', [ 'pack', '--loglevel=warn', '--pack-destination', directory ], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    const tarball = readdirSync(directory).find(file => file.endsWith('.tgz'));
    rmSync(PACKAGE, { recursive: true, force: true });
    mkdirSync(PACKAGE, { recursive: true });
    execFileSync('tar', [ '-xzf', join(directory, tarball), '-C', PACKAGE, '--strip-components=1' ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * Bundle with webpack, failing on warnings.
 */
function bundleWithWebpack() {
  const output = join(DIST, 'webpack');
  return new Promise((resolve, reject) => {
    webpack({
      mode: 'production',
      context: __dirname,
      entry: './index.js',
      output: { path: output, filename: 'index.js' },
      devtool: 'source-map',
      // Only warns about the size of the bundle
      performance: { hints: false },
    }, (error, stats) => {
      if (error) {
        reject(error);
      } else if (stats.hasErrors() || stats.hasWarnings()) {
        reject(new Error(`webpack failed:\n${stats.toString({ preset: 'errors-warnings', errorStack: false })}`));
      } else {
        process.stdout.write(`${stats.toString('summary')}\n`);
        copyFileSync(join(__dirname, 'index.html'), join(output, 'index.html'));
        resolve();
      }
    });
  });
}

/**
 * Bundle with vite, failing on warnings.
 */
async function bundleWithVite() {
  const { build, createLogger } = await import('vite');
  const logger = createLogger();
  const warnings = [];
  const warn = (message) => {
    warnings.push(message);
  };
  await build({
    root: __dirname,
    configFile: false,
    // Relative, since bundles are served from subdirectories
    base: './',
    customLogger: { ...logger, warn, warnOnce: warn },
    build: { outDir: join(DIST, 'vite'), emptyOutDir: true, sourcemap: true },
  });
  if (warnings.length > 0) {
    throw new Error(`vite failed:\n${warnings.join('\n')}`);
  }
}

async function main() {
  pack();
  rmSync(DIST, { recursive: true, force: true });
  for (const [ name, bundle ] of [[ 'webpack', bundleWithWebpack ], [ 'vite', bundleWithVite ]]) {
    process.stdout.write(`Bundling with ${name}\n`);
    await bundle();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
