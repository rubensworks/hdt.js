import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { run } from '../../lib/cli/run';
import { ASSETS } from '../util';

export interface ICliResult {
  code: number;
  stdout: string;
  stderr: string;
  bytes: Buffer;
}

/**
 * A stream that collects what is written to it.
 */
export function collector(): { stream: Writable; chunks: Buffer[] } {
  const chunks: Buffer[] = [];
  const stream = new Writable({
    write(chunk: Buffer | string, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    },
  });
  return { stream, chunks };
}

/**
 * Run the command line interface with the given arguments and standard input.
 */
export async function runCli(args: string[], stdin: string | Buffer = ''): Promise<ICliResult> {
  const stdout = collector();
  const stderr = collector();
  const input = new PassThrough();
  input.end(stdin);
  const code = await run(args, { stdin: input, stdout: stdout.stream, stderr: stderr.stream });
  const bytes = Buffer.concat(stdout.chunks);
  return { code, stdout: bytes.toString(), stderr: Buffer.concat(stderr.chunks).toString(), bytes };
}

/**
 * The path of a test asset.
 */
export function asset(name: string): string {
  return join(ASSETS, name);
}

/**
 * Create a named pipe.
 */
export function makePipe(path: string): void {
  execFileSync('mkfifo', [ path ]);
}

/**
 * Read what is written to a named pipe, until the writer closes it.
 */
export async function readPipe(path: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of createReadStream(path)) {
    chunks.push(<Buffer> chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Create a temporary directory, which is removed by the returned function.
 */
export async function temporaryDirectory(): Promise<[ string, () => Promise<void> ]> {
  const directory = await mkdtemp(join(tmpdir(), 'hdt-js-cli-'));
  return [ directory, () => rm(directory, { recursive: true, force: true }) ];
}

/**
 * Sorted lines of N-Triples.
 */
export function lines(text: string): string[] {
  return text.split('\n').filter(line => line.length > 0).sort();
}

/**
 * Serve the files of a directory over HTTP with Range support.
 * @return The URL of the directory, and a function that stops the server.
 */
export async function serve(directory: string): Promise<[ string, () => Promise<void> ]> {
  const server: Server = createServer((request, response) => {
    // Query strings are ignored, as by static file servers
    readFile(join(directory, decodeURIComponent(request.url!.replace(/\?.*$/u, '')))).then((data) => {
      const range = /bytes=(\d+)-(\d*)/u.exec(request.headers.range ?? '');
      if (!range) {
        response.writeHead(200, { 'content-length': data.length, 'accept-ranges': 'bytes' });
        response.end(request.method === 'HEAD' ? undefined : data);
        return;
      }
      const start = Number(range[1]);
      const end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
      response.writeHead(206, {
        'content-range': `bytes ${start}-${end}/${data.length}`,
        'content-length': end - start + 1,
      });
      response.end(data.subarray(start, end + 1));
    }, () => {
      response.writeHead(404).end();
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return [ `http://127.0.0.1:${port}`, async() => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  } ];
}
