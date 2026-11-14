// Runs the bundled browser tests in the given Playwright browsers, which default to Chromium.
// Usage: node test/browser/run.js [chromium] [firefox] [webkit]
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, join, normalize } = require('node:path');
const playwright = require('playwright');

const BROWSERS = [ 'chromium', 'firefox', 'webkit' ];
const BUNDLERS = [ 'webpack', 'vite' ];
const TEST_TIMEOUT = 60_000;
const ROOTS = {
  ...Object.fromEntries(BUNDLERS.map(bundler => [ bundler, join(__dirname, 'dist', bundler) ])),
  assets: join(__dirname, '..', 'assets'),
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

/**
 * Get the contents of a request path, or undefined if it does not exist.
 * Files can be uploaded to /uploads/ via PUT, which are kept in memory.
 */
async function contents(path, uploads) {
  if (path.startsWith('/uploads/')) {
    return uploads.get(path);
  }
  const [ , root, ...rest ] = path.split('/');
  const file = normalize(rest.join('/'));
  if (ROOTS[root] && !file.startsWith('..')) {
    try {
      return await readFile(join(ROOTS[root], file));
    } catch {
      // Does not exist
    }
  }
}

/**
 * Serve files with Range requests, and with CORS headers so that they can also be read from other origins.
 */
function createHandler(uploads) {
  return async(request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    response.setHeader('access-control-allow-origin', '*');
    response.setHeader('access-control-expose-headers', 'content-range');
    response.setHeader('cache-control', 'no-store');
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { 'access-control-allow-headers': 'range' }).end();
      return;
    }
    if (request.method === 'PUT' && path.startsWith('/uploads/')) {
      const chunks = [];
      for await (const chunk of request) {
        chunks.push(chunk);
      }
      uploads.set(path, Buffer.concat(chunks));
      response.writeHead(201).end();
      return;
    }
    const body = await contents(path, uploads);
    if (!body) {
      response.writeHead(404).end();
      return;
    }
    const headers = { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
    const range = /^bytes=(\d+)-(\d*)$/u.exec(request.headers.range ?? '');
    if (!range) {
      response.writeHead(200, { ...headers, 'content-length': body.length });
      response.end(request.method === 'HEAD' ? undefined : body);
      return;
    }
    const start = Number(range[1]);
    if (start >= body.length) {
      response.writeHead(416, { 'content-range': `bytes */${body.length}` }).end();
      return;
    }
    const end = Math.min(body.length - 1, range[2] ? Number(range[2]) : body.length - 1);
    response.writeHead(206, {
      ...headers,
      'content-length': end - start + 1,
      'content-range': `bytes ${start}-${end}/${body.length}`,
    });
    response.end(request.method === 'HEAD' ? undefined : body.subarray(start, end + 1));
  };
}

/**
 * Start a server on a free port, and get its origin.
 */
async function listen(handler) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

function withTimeout(promise, milliseconds) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => {
      timer = setTimeout(() => resolve({ ok: false, error: `Timed out after ${milliseconds} ms` }), milliseconds);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Run all tests of a bundle in a new page.
 * @return The number of failed tests.
 */
async function runBundle(browser, bundler, origin, crossOrigin) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  try {
    await page.goto(`${origin}/${bundler}/index.html?crossOrigin=${encodeURIComponent(crossOrigin)}`);
    await page.waitForFunction(() => globalThis.hdtTests, undefined, { timeout: 10_000 });
  } catch (error) {
    process.stdout.write(`  FAIL loading the ${bundler} bundle: ${error.message}\n${errors.join('\n')}\n`);
    await page.close();
    return 1;
  }
  let failures = 0;
  for (const name of await page.evaluate(() => globalThis.hdtTests.names)) {
    const result = await withTimeout(page.evaluate(test => globalThis.hdtTests.run(test), name), TEST_TIMEOUT);
    if (result.ok) {
      process.stdout.write(`  ok   ${bundler}: ${name} (${Math.round(result.milliseconds)} ms)\n`);
    } else {
      failures++;
      process.stdout.write(`  FAIL ${bundler}: ${name}\n${result.error.replaceAll(/^/gmu, '       ')}\n`);
    }
  }
  if (errors.length > 0) {
    failures++;
    process.stdout.write(`  FAIL ${bundler}: uncaught errors\n${errors.join('\n')}\n`);
  }
  await page.close();
  return failures;
}

async function main() {
  const browsers = process.argv.length > 2 ? process.argv.slice(2) : [ 'chromium' ];
  const unknown = browsers.filter(name => !BROWSERS.includes(name));
  if (unknown.length > 0) {
    throw new Error(`Unknown browsers ${unknown.join(', ')}, expected any of ${BROWSERS.join(', ')}`);
  }
  const uploads = new Map();
  const handler = createHandler(uploads);
  // Another port is another origin, to test CORS
  const servers = [ await listen(handler), await listen(handler) ];
  let failures = 0;
  try {
    for (const name of browsers) {
      const browser = await playwright[name].launch();
      process.stdout.write(`${name} ${browser.version()}\n`);
      try {
        for (const bundler of BUNDLERS) {
          failures += await runBundle(browser, bundler, servers[0].origin, servers[1].origin);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    for (const { server } of servers) {
      server.close();
      server.closeAllConnections();
    }
  }
  process.stdout.write(failures > 0 ? `${failures} failed\n` : 'All passed\n');
  process.exitCode = failures > 0 ? 1 : 0;
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
