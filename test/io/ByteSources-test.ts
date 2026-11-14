import { fstatSync, mkdtempSync, openSync, writeFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ByteSourceBlob } from '../../lib/io/ByteSourceBlob';
import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import {
  ByteSourceFile,
  closeDescriptor,
  closeHandle,
  fileExists,
  readFileToBuffer,
} from '../../lib/io/ByteSourceFile';
import { ByteSourceHttp } from '../../lib/io/ByteSourceHttp';
import { ByteSourceMapped, getMmapAddon, loadMmapAddon } from '../../lib/io/ByteSourceMapped';
import { createFetch, createMmapAddon } from '../util';

const DATA = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));

describe('ByteSourceBuffer', () => {
  it('reads from memory', async() => {
    const source = new ByteSourceBuffer(DATA);
    expect(source.inMemory).toBe(true);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await source.close();
  });
});

describe('ByteSourceBlob', () => {
  it('reads slices of a blob', async() => {
    const source = new ByteSourceBlob(new Blob([ DATA ]));
    expect(source.inMemory).toBe(false);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await source.close();
  });
});

describe('ByteSourceFile', () => {
  const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
  const path = join(directory, 'data.bin');
  writeFileSync(path, DATA);

  it('reads a file', async() => {
    const source = new ByteSourceFile(path);
    expect(source.inMemory).toBe(false);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await source.close();
    await source.close();
    await expect(source.read(0, 1)).resolves.toEqual(new Uint8Array([ 0 ]));
    await source.close();
  });

  it('reads synchronously', async() => {
    const source = new ByteSourceFile(path, { sync: true });
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    const target = new Uint8Array(3);
    expect(source.readInto!(10, target)).toBe(3);
    expect(target).toEqual(new Uint8Array([ 10, 11, 12 ]));
    await source.close();
    expect(source.readInto!(99, target)).toBe(1);
    await source.close();
    expect(new ByteSourceFile(path).readInto).toBeUndefined();
  });

  it('closes handles once they are opened', async() => {
    const handle = open(path, 'r');
    closeHandle(handle);
    await new Promise(resolve => setImmediate(resolve));
    await expect((await handle).stat()).rejects.toThrow('closed');
    // Handles that could not be opened are ignored
    const missing = open(join(directory, 'missing'), 'r');
    closeHandle(missing);
    await expect(missing).rejects.toThrow('ENOENT');
  });

  it('closes descriptors', () => {
    const descriptor = openSync(path, 'r');
    closeDescriptor(descriptor);
    expect(() => fstatSync(descriptor)).toThrow('EBADF');
  });

  it('reads in multiple steps if needed', async() => {
    const source = new ByteSourceFile(path);
    const handle = await (<any> source).getHandle();
    const read = handle.read.bind(handle);
    jest.spyOn(handle, 'read').mockImplementation((buffer: any, offset: any, length: any, position: any) =>
      read(buffer, offset, Math.min(length, 2), position));
    await expect(source.read(10, 5)).resolves.toEqual(new Uint8Array([ 10, 11, 12, 13, 14 ]));
    await source.close();
  });

  it('checks if files exist', async() => {
    await expect(fileExists(path)).resolves.toBe(true);
    await expect(fileExists(directory)).resolves.toBe(false);
    await expect(fileExists(join(directory, 'missing'))).resolves.toBe(false);
  });

  it('reads files into memory', async() => {
    await expect(readFileToBuffer(path)).resolves.toEqual(DATA);
  });
});

describe('ByteSourceMapped', () => {
  const directory = mkdtempSync(join(tmpdir(), 'hdt-'));
  const path = join(directory, 'data.bin');
  writeFileSync(path, DATA);

  it('views ranges of a mapped file without copying', async() => {
    const addon = createMmapAddon();
    const source = ByteSourceMapped.open(path, addon)!;
    expect(source).toBeInstanceOf(ByteSourceMapped);
    expect(source.inMemory).toBe(false);
    await expect(source.getSize()).resolves.toBe(100);
    const mapping = <ArrayBuffer> addon.map.mock.results[0].value;
    const view = source.view(10, 3);
    expect(view).toEqual(new Uint8Array([ 10, 11, 12 ]));
    expect(view.buffer).toBe(mapping);
    // Views can extend beyond the end with zeros
    expect(source.view(96, 20)).toEqual(new Uint8Array([ 96, 97, 98, 99, ...new Uint8Array(16) ]));
    source.advise(10, 20, 'random');
    expect(addon.advise).toHaveBeenCalledWith(mapping, 10, 20, 'random');
    await source.close();
    // The descriptor that was mapped is closed along with the source
    expect(() => fstatSync(addon.map.mock.calls[0][0])).toThrow('EBADF');
    expect(source.view(10, 1)).toEqual(new Uint8Array([ 10 ]));
  });

  it('reads ranges via positional reads', async() => {
    const source = ByteSourceMapped.open(path, createMmapAddon())!;
    const target = new Uint8Array(3);
    expect(source.readInto!(10, target)).toBe(3);
    expect(target).toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await source.close();
  });

  it('is not opened if the file can not be mapped', () => {
    const addon = createMmapAddon();
    addon.map.mockImplementation(() => {
      throw new Error('mmap: No such device');
    });
    expect(ByteSourceMapped.open(path, addon)).toBeUndefined();
    expect(() => fstatSync(addon.map.mock.calls[0][0])).toThrow('EBADF');
  });

  it('is not opened without memory-mapping functions', () => {
    expect(ByteSourceMapped.open(path, <any> null)).toBeUndefined();
  });

  it('throws if the file does not exist', () => {
    expect(() => ByteSourceMapped.open(join(directory, 'missing'), createMmapAddon())).toThrow('ENOENT');
  });

  it('loads optional packages of memory-mapping functions', () => {
    const addon = { map: () => new ArrayBuffer(0), advise: () => {} };
    const module = join(directory, 'addon.js');
    writeFileSync(module, 'module.exports = { map: () => new ArrayBuffer(0), advise: () => {} };');
    expect(Object.keys(loadMmapAddon(module)!)).toEqual(Object.keys(addon));
    expect(loadMmapAddon('hdt-js-missing-package')).toBeUndefined();
    // The default package is loaded once
    expect(getMmapAddon()).toBe(getMmapAddon());
  });
});

describe('ByteSourceHttp', () => {
  const url = 'http://example.org/data';

  it('reads ranges', async() => {
    const fetch = createFetch({ [url]: DATA });
    const source = new ByteSourceHttp(url, { fetch, headers: { 'x-a': 'b' }});
    expect(source.inMemory).toBe(false);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=10-12' }]);
    await expect(source.read(98, 10)).resolves.toEqual(new Uint8Array([ 98, 99 ]));
    await expect(source.read(100, 10)).resolves.toEqual(new Uint8Array([]));
    await expect(source.read(10, 0)).resolves.toEqual(new Uint8Array([]));
    expect(fetch.requests).toHaveLength(2);
    await source.close();
  });

  it('gets the size via the first range request', async() => {
    const fetch = createFetch({ [url]: DATA });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(100);
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=0-131071' }]);
  });

  it('serves reads beyond the first response', async() => {
    const large = new Uint8Array(200_000);
    large[150_000] = 7;
    const fetch = createFetch({ [url]: large });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(200_000);
    await expect(source.read(150_000, 1)).resolves.toEqual(new Uint8Array([ 7 ]));
    expect(fetch.requests).toHaveLength(2);
  });

  it('gets the size via HEAD if the content range is not exposed', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toEqual([{ url, method: 'GET', range: 'bytes=0-131071' }, { url, method: 'HEAD' }]);
  });

  it('throws if the size can not be determined', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false, head: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.getSize()).rejects.toThrow('Could not determine the size of http://example.org/data');
  });

  it('handles responses without content range', async() => {
    const fetch = createFetch({ [url]: DATA }, { exposeContentRange: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toHaveLength(3);
  });

  it('keeps the full body if ranges are not supported', async() => {
    const fetch = createFetch({ [url]: DATA }, { ranges: false });
    const source = new ByteSourceHttp(url, { fetch });
    await expect(source.read(10, 3)).resolves.toEqual(new Uint8Array([ 10, 11, 12 ]));
    await expect(source.read(20, 2)).resolves.toEqual(new Uint8Array([ 20, 21 ]));
    await expect(source.getSize()).resolves.toBe(100);
    expect(fetch.requests).toHaveLength(1);
    await source.close();
    await expect(source.read(20, 2)).resolves.toEqual(new Uint8Array([ 20, 21 ]));
    expect(fetch.requests).toHaveLength(2);
  });

  it('returns no data for unsatisfiable ranges', async() => {
    const source = new ByteSourceHttp(url, { fetch: createFetch({ [url]: DATA }) });
    await expect(source.read(200, 3)).resolves.toEqual(new Uint8Array([]));
  });

  it('throws on errors', async() => {
    const source = new ByteSourceHttp(url, { fetch: createFetch({}) });
    await expect(source.read(0, 3)).rejects.toThrow('Could not read http://example.org/data (HTTP status 404)');
    await expect(source.getSize()).rejects.toThrow('HTTP status 404');
  });

  it('uses the global fetch by default', async() => {
    const fetch = createFetch({ [url]: DATA });
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(fetch);
    const source = new ByteSourceHttp(url);
    await expect(source.read(10, 1)).resolves.toEqual(new Uint8Array([ 10 ]));
    expect(fetch.requests).toHaveLength(1);
    spy.mockRestore();
  });
});
