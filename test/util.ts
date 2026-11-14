import { fstatSync, readFileSync, readSync } from 'node:fs';
import { join } from 'node:path';
import type { IMmapAddon } from '../lib/io/ByteSourceMapped';

export const ASSETS = join(__dirname, 'assets');

/**
 * Read a test asset.
 */
export function readAsset(name: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(readFileSync(join(ASSETS, name)));
}

/**
 * Expected results of hdt-cpp for a test asset.
 */
export interface IExpected {
  dictionary: [number, number, string][];
  /**
   * Subject, predicate, object, offset, limit, count, exact, flattened result ids.
   */
  patterns: [number, number, number, number, number, number, boolean, number[]][];
}

export function readExpected(name: string): IExpected {
  return JSON.parse(readFileSync(join(ASSETS, `${name}.expected.json`), 'utf8'));
}

/**
 * Memory-mapping functions that copy files into memory instead, for tests without the native addon.
 */
export function createMmapAddon(): IMmapAddon & { map: jest.Mock; advise: jest.Mock } {
  return {
    map: jest.fn((descriptor: number, padding: number) => {
      const size = fstatSync(descriptor).size;
      const buffer = new ArrayBuffer(size + padding);
      readSync(descriptor, new Uint8Array(buffer), 0, size, 0);
      return buffer;
    }),
    advise: jest.fn(),
  };
}

/**
 * Create a fetch function that serves the given files with Range support.
 */
export function createFetch(
  files: Record<string, Uint8Array<ArrayBuffer>>,
  options: { ranges?: boolean; head?: boolean; exposeContentRange?: boolean } = {},
): typeof fetch & { requests: { url: string; method: string; range?: string }[] } {
  const requests: { url: string; method: string; range?: string }[] = [];
  const fetchFunction = async(input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : (<URL> input).href;
    const method = init?.method ?? 'GET';
    const headers = <Record<string, string>> init?.headers ?? {};
    const range = headers.range;
    requests.push({ url, method, range });
    const file = files[url];
    if (!file) {
      return new Response(null, { status: 404 });
    }
    if (method === 'HEAD') {
      return options.head === false ?
        new Response(null, { status: 405 }) :
        new Response(null, { status: 200, headers: { 'content-length': String(file.length) }});
    }
    const match = range ? /bytes=(\d+)-(\d+)/u.exec(range) : null;
    if (!match || options.ranges === false) {
      return new Response(file, { status: 200 });
    }
    const start = Number(match[1]);
    if (start >= file.length) {
      return new Response(null, { status: 416 });
    }
    const end = Math.min(file.length - 1, Number(match[2]));
    return new Response(file.slice(start, end + 1), {
      status: 206,
      headers: options.exposeContentRange === false ?
          {} :
          { 'content-range': `bytes ${start}-${end}/${file.length}` },
    });
  };
  return Object.assign(fetchFunction, { requests });
}

/**
 * Serialize control information.
 */
export function createControlInformation(type: number, format: string, properties: string): Uint8Array {
  const body = new TextEncoder().encode(`$HDT${String.fromCodePoint(type)}${format}\0${properties}\0`);
  let crc = 0;
  for (const byte of body) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xA001 : crc >>> 1;
    }
  }
  return new Uint8Array([ ...body, crc & 0xFF, crc >>> 8 ]);
}

/**
 * Create a window reader over the given bytes.
 */
export function createReader(data: Uint8Array): import('../lib/io/WindowReader').WindowReader {
  const { ByteSourceBuffer } = require('../lib/io/ByteSourceBuffer');
  const { PageCache } = require('../lib/io/PageCache');
  const { PagedRegion } = require('../lib/io/PagedRegion');
  const { WindowReader } = require('../lib/io/WindowReader');
  return new WindowReader(new PagedRegion(new ByteSourceBuffer(data), new PageCache(1_000_000), 0, data.length, 64));
}

/**
 * A minimal bindings factory, which represents bindings as their entries.
 */
export const BF = <import('@rdfjs/types').BindingsFactory> <unknown> {
  bindings: (entries: [import('@rdfjs/types').Variable, import('@rdfjs/types').Term][] = []) =>
    Object.fromEntries(entries.map(([ variable, term ]) => [ variable.value, term ])),
};
