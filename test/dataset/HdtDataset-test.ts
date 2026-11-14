import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { parseDeletions, serializeDeletions } from '../../lib/dataset/DeletionFile';
import { ConcurrentCommitError, HdtDataset } from '../../lib/dataset/HdtDataset';
import { TermConverter } from '../../lib/dictionary/TermConverter';
import { HdtDocument } from '../../lib/HdtDocument';
import { ASSETS, readAsset } from '../util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

function key(quad: RDF.Quad): string {
  return [ quad.subject, quad.predicate, quad.object ].map(term => TermConverter.termToString(term)).join(' ');
}

async function contents(dataset: HdtDataset): Promise<string[]> {
  return (await dataset.source.match().toArray()).map(key).sort();
}

function directory(): string {
  return mkdtempSync(join(tmpdir(), 'hdt-dataset-'));
}

let seed = 3;
function random(n: number): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed % n;
}

function quad(i: number, j: number): RDF.Quad {
  return DF.quad(
    i % 7 === 0 ? DF.blankNode(`b${i}`) : DF.namedNode(`${EX}s${i}`),
    DF.namedNode(`${EX}p${j % 3}`),
    j % 2 === 0 ? DF.literal(`o${j}`) : DF.namedNode(`${EX}s${j}`),
  );
}

describe('HdtDataset', () => {
  it('creates, opens, and lists a dataset', async() => {
    const dir = directory();
    const quads = await (await HdtDocument.fromBuffer(readAsset('edge.hdt'))).match().toArray();
    // Equal literals of the file, such as "x" and "x"^^xsd:string, are written once
    const expected = [ ...new Set(quads.map(key)) ].sort();
    const dataset = await HdtDataset.create(dir, quads);
    expect(dataset.generation).toBe(1);
    expect(dataset.segments).toHaveLength(1);
    await expect(contents(dataset)).resolves.toEqual(expected);
    expect(dataset.isStale()).toBe(false);
    const opened = await HdtDataset.open(dir);
    await expect(contents(opened)).resolves.toEqual(expected);
    await expect(HdtDataset.create(dir)).rejects.toThrow('A dataset already exists');
    await expect(HdtDataset.open(directory())).rejects.toThrow('No dataset exists');
    await dataset.close();
    await opened.close();
  });

  it('creates empty datasets', async() => {
    const dataset = await HdtDataset.create(directory());
    expect(dataset.segments).toHaveLength(0);
    await expect(contents(dataset)).resolves.toEqual([]);
    await expect(dataset.update({ delete: [ quad(1, 1) ]})).resolves.toBe(false);
    await expect(dataset.update({ insert: [ quad(1, 1) ]})).resolves.toBe(true);
    await expect(contents(dataset)).resolves.toEqual([ key(quad(1, 1)) ]);
  });

  it('rejects invalid options', async() => {
    await expect(HdtDataset.create(directory(), [], { mergeFactor: 1 })).rejects.toThrow('at least 2');
  });

  it('updates like a set of triples, durably', async() => {
    const dir = directory();
    const options = { mergeFactor: 3, minimumMergeSize: 4, compactionRatio: 0.5, maxSegments: 6, indexThreshold: 20 };
    const initial = Array.from({ length: 40 }, (value, i) => quad(i, i + 1));
    const dataset = await HdtDataset.create(dir, initial, options);
    const model = new Map(initial.map(item => [ key(item), item ]));
    let merges = 0;
    for (let step = 0; step < 60; step++) {
      const segments = dataset.segments.length;
      const deleted = [ ...model.values() ].filter(() => random(10) < 2);
      // Deleted and inserted again, inserted twice, or never present
      const inserted = [
        ...deleted.filter(() => random(4) === 0),
        ...Array.from({ length: random(6) }, () => quad(random(60), random(60))),
        quad(step, step),
        quad(step, step),
      ];
      const missing = [ quad(1_000 + step, 0) ];
      await dataset.update({ delete: [ ...deleted, ...missing ], insert: inserted });
      for (const item of deleted) {
        model.delete(key(item));
      }
      for (const item of inserted) {
        model.set(key(item), item);
      }
      await expect(contents(dataset)).resolves.toEqual([ ...model.keys() ].sort());
      expect((await dataset.source.countTriples()).count).toBe(model.size);
      // Every live triple is in exactly one segment
      expect(dataset.segments.reduce((sum, segment) => sum + segment.triples - segment.deleted, 0)).toBe(model.size);
      expect(dataset.segments.length).toBeLessThanOrEqual(options.maxSegments);
      if (dataset.segments.length < segments) {
        merges++;
      }
      // The update is on disk
      const reopened = await HdtDataset.open(dir, options);
      await expect(contents(reopened)).resolves.toEqual([ ...model.keys() ].sort());
      await reopened.close();
    }
    expect(merges).toBeGreaterThan(0);
    expect(dataset.segments.some(segment => segment.index)).toBe(true);
    await dataset.close();
  }, 60_000);

  it('changes nothing for updates without effect', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ]);
    await expect(dataset.update({})).resolves.toBe(false);
    await expect(dataset.update({ insert: [ quad(1, 1) ], delete: [ quad(2, 2) ]})).resolves.toBe(false);
    expect(dataset.generation).toBe(1);
  });

  it('treats equal literals of different ids as the same', async() => {
    const dataset = await HdtDataset.create(directory(), [
      DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('a', 'EN')),
    ]);
    await expect(dataset.update({ insert: [ DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('a', 'en')) ]}))
      .resolves.toBe(false);
    await expect(dataset.update({ delete: [ DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p`), DF.literal('a', 'en')) ]}))
      .resolves.toBe(true);
    await expect(contents(dataset)).resolves.toEqual([]);
    // Segments of which all triples are deleted are left out
    expect(dataset.segments).toHaveLength(0);
  });

  it('rejects quads with variables', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ]);
    await expect(dataset.update({ delete: [ DF.quad(DF.namedNode(`${EX}s1`), DF.variable('p'), DF.variable('o')) ]}))
      .rejects.toThrow('Quads of updates cannot contain variables');
    // Later updates still run
    await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
  });

  it('notices generations of other instances', async() => {
    const dir = directory();
    const writer = await HdtDataset.create(dir, [ quad(1, 1) ]);
    const reader = await HdtDataset.open(dir);
    const before = reader.source;
    await writer.update({ insert: [ quad(2, 2) ]});
    expect(reader.isStale()).toBe(true);
    await expect(reader.refresh()).resolves.toBe(true);
    expect(reader.generation).toBe(writer.generation);
    await expect(contents(reader)).resolves.toEqual([ key(quad(1, 1)), key(quad(2, 2)) ].sort());
    // Sources of earlier generations do not change
    await expect(before.match().toArray()).resolves.toHaveLength(1);
    await expect(reader.refresh()).resolves.toBe(false);
  });

  it('fails commits of generations that another writer committed', async() => {
    const dir = directory();
    const first = await HdtDataset.create(dir, [ quad(1, 1) ]);
    const second = await HdtDataset.open(dir);
    // The second writer commits before the first one notices
    const refresh = jest.spyOn(first, 'refresh').mockResolvedValue(false);
    await second.update({ insert: [ quad(2, 2) ]});
    await expect(first.update({ insert: [ quad(3, 3) ]})).rejects.toThrow(ConcurrentCommitError);
    refresh.mockRestore();
    await expect(first.update({ insert: [ quad(3, 3) ]})).resolves.toBe(true);
    await expect(contents(first)).resolves.toHaveLength(3);
  });

  it('rethrows other commit errors', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ]);
    const error = Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    const fs = require('node:fs/promises');
    const spy = jest.spyOn(fs, 'link').mockRejectedValueOnce(error);
    await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('disk full');
    spy.mockRestore();
  });

  it('compacts all segments into one', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1), quad(2, 2) ], { compactionRatio: 100 });
    await dataset.update({ insert: [ quad(3, 3) ], delete: [ quad(1, 1) ]});
    expect(dataset.segments).toHaveLength(2);
    await dataset.compact();
    expect(dataset.segments).toEqual([ expect.objectContaining({ triples: 2, deleted: 0, deletions: []}) ]);
    await expect(contents(dataset)).resolves.toEqual([ key(quad(2, 2)), key(quad(3, 3)) ].sort());
    const generation = dataset.generation;
    await dataset.compact();
    expect(dataset.generation).toBe(generation);
  });

  it('removes files that kept generations do not use', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { keepGenerations: 1, garbageDelay: 0 });
    // Files of crashed writers, which are of the next generation or temporary
    writeFileSync(join(dir, 'manifest.tmp-0011aabb'), '{');
    writeFileSync(join(dir, 'seg-0000000002-00aa11bb.hdt'), 'partial');
    writeFileSync(join(dir, 'unrelated.txt'), 'kept');
    await dataset.update({ insert: [ quad(2, 2) ]});
    await dataset.update({ delete: [ quad(1, 1) ]});
    const files = readdirSync(dir);
    expect(files.filter(name => name.startsWith('manifest-'))).toEqual([ `manifest-${String(dataset.generation).padStart(10, '0')}.json` ]);
    expect(files).not.toContain('manifest.tmp-0011aabb');
    expect(files).not.toContain('seg-0000000002-00aa11bb.hdt');
    expect(files).toContain('unrelated.txt');
    const manifest = JSON.parse(readFileSync(join(dir, `manifest-${String(dataset.generation).padStart(10, '0')}.json`), 'utf8'));
    const used = manifest.segments.flatMap((segment: any) => [ segment.file, ...segment.deletions ]);
    expect(files.filter(name => name.startsWith('seg-')).sort()).toEqual(used.sort());
    await expect(contents(await HdtDataset.open(dir))).resolves.toEqual([ key(quad(2, 2)) ]);
  });

  it('keeps recent files of other generations', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { keepGenerations: 1, garbageDelay: 60_000 });
    writeFileSync(join(dir, 'seg-0000000001-00aa11bb.hdt'), 'orphan');
    await dataset.update({ insert: [ quad(2, 2) ]});
    expect(readdirSync(dir)).toContain('seg-0000000001-00aa11bb.hdt');
    // Old enough files are removed
    const past = new Date(Date.now() - 120_000);
    utimesSync(join(dir, 'seg-0000000001-00aa11bb.hdt'), past, past);
    // Garbage is collected at most every half delay
    await dataset.update({ insert: [ quad(3, 3) ]});
    expect(readdirSync(dir)).toContain('seg-0000000001-00aa11bb.hdt');
    (<any> dataset).lastGarbageCollection = Number.NEGATIVE_INFINITY;
    await dataset.update({ insert: [ quad(4, 4) ]});
    expect(readdirSync(dir)).not.toContain('seg-0000000001-00aa11bb.hdt');
  });

  it('rejects unsupported manifests', async() => {
    const dir = directory();
    await HdtDataset.create(dir, [ quad(1, 1) ]);
    writeFileSync(join(dir, 'manifest-0000000002.json'), JSON.stringify({ version: 2, generation: 2, segments: []}));
    await expect(HdtDataset.open(dir)).rejects.toThrow('Unsupported dataset manifest');
  });

  async function runWriters(
    dir: string,
    writers: number,
    count: number,
    isolation: string,
    mode: string,
  ): Promise<void> {
    const script = join(__dirname, 'concurrent-writer.cjs');
    await Promise.all(Array.from({ length: writers }, (value, id) => new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, [ script, dir, String(id), String(count), isolation, mode ], {
        stdio: [ 'ignore', 'ignore', 'inherit' ],
      });
      child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Writer ${id} exited with ${code}`)));
    })));
  }

  it.each([ 'serializable', 'snapshot' ])('keeps updates of concurrent processes with %s', async(isolation) => {
    const dir = directory();
    await HdtDataset.create(dir, [ quad(0, 0) ]);
    await runWriters(dir, 4, 8, isolation, 'insert');
    const dataset = await HdtDataset.open(dir);
    const items = (await dataset.source.match(undefined, DF.namedNode(`${EX}item`)).toArray()).map(key);
    for (let id = 0; id < 4; id++) {
      for (let i = 0; i < 8; i++) {
        expect(items).toContain(`${EX}writer${id} ${EX}item "${i}"`);
      }
    }
    // Only earlier items of all writers are deleted
    expect(items).toContain(`${EX}shared ${EX}item "7"`);
    expect(new Set(items).size).toBe(items.length);
    expect(dataset.segments.reduce((sum, segment) => sum + segment.triples - segment.deleted, 0))
      .toBe((await dataset.source.match().toArray()).length);
  }, 120_000);

  it('runs serializable updates that read the dataset in multiple processes one after another', async() => {
    const dir = directory();
    await HdtDataset.create(dir, [ DF.quad(DF.namedNode(`${EX}counter`), DF.namedNode(`${EX}value`), DF.literal('0')) ]);
    await runWriters(dir, 4, 5, 'serializable', 'counter');
    const dataset = await HdtDataset.open(dir);
    // No increment is lost
    await expect(dataset.source.match(DF.namedNode(`${EX}counter`)).toArray()).resolves
      .toEqual([ DF.quad(DF.namedNode(`${EX}counter`), DF.namedNode(`${EX}value`), DF.literal('20')) ]);
  }, 120_000);

  it('survives writers that crash at any moment', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(0, 0) ]);
    await dataset.close();
    const script = join(__dirname, 'crashing-writer.cjs');
    for (let round = 0; round < 4; round++) {
      const child = spawn(process.execPath, [ script, dir, String(round) ], { stdio: [ 'ignore', 'pipe', 'inherit' ]});
      // Kill the writer once it has committed some updates, at a moment in between
      await new Promise<void>((resolve) => {
        let output = '';
        child.stdout.on('data', (data: Buffer) => {
          output += data.toString();
          if (output.split('\n').length > 3 + round) {
            setTimeout(() => child.kill('SIGKILL'), random(20));
          }
        });
        child.on('exit', () => resolve());
      });
      // Every generation contains exactly one item, of a single update
      const opened = await HdtDataset.open(dir);
      const items = (await opened.source.match(undefined, DF.namedNode(`${EX}item`)).toArray()).map(key);
      expect(items).toHaveLength(1);
      // Every live triple is in exactly one segment
      expect(opened.segments.reduce((sum, segment) => sum + segment.triples - segment.deleted, 0))
        .toBe((await opened.source.match().toArray()).length);
      await opened.update({ insert: [ quad(1, round) ]});
      await opened.close();
    }
  }, 60_000);
});

describe('HdtDataset files and instances', () => {
  it('imports HDT files with and without index', async() => {
    const withIndex = await HdtDataset.import(directory(), join(ASSETS, 'edge.hdt'));
    expect(withIndex.segments[0].index).toMatch(/\.index\.v1-1$/u);
    // The file is used as is, including equal literals of different ids
    await expect(contents(withIndex)).resolves.toHaveLength(withIndex.segments[0].triples);
    const withoutIndex = await HdtDataset.import(directory(), join(ASSETS, 'writer.hdt'));
    expect(withoutIndex.segments[0].index).toBeUndefined();
    const empty = await HdtDataset.import(directory(), join(ASSETS, 'empty.hdt'));
    expect(empty.segments).toHaveLength(0);
    await expect(HdtDataset.import(withIndex.directory, join(ASSETS, 'edge.hdt'))).rejects.toThrow('already exists');
  });

  it('copies imported files from other file systems', async() => {
    const fs = require('node:fs/promises');
    const link = fs.link;
    // Only files of the dataset itself can be linked
    const failing = (code: string) => (from: any, to: any): Promise<void> => String(to).includes('manifest-') ?
      link(from, to) :
      Promise.reject(Object.assign(new Error(code), { code }));
    const spy = jest.spyOn(fs, 'link').mockImplementation(failing('EXDEV'));
    try {
      const dataset = await HdtDataset.import(directory(), join(ASSETS, 'edge.hdt'));
      expect(dataset.segments[0].index).toBeDefined();
      await expect(contents(dataset)).resolves.not.toHaveLength(0);
      // Other errors are not recovered from
      spy.mockImplementation(failing('EACCES'));
      await expect(HdtDataset.import(directory(), join(ASSETS, 'edge.hdt'))).rejects.toThrow('EACCES');
    } finally {
      spy.mockRestore();
    }
  });

  it('shares instances per directory within a process', async() => {
    const dir = directory();
    await expect(HdtDataset.openShared(dir)).rejects.toThrow('No dataset exists');
    await expect(HdtDataset.exists(dir)).resolves.toBe(false);
    await expect(HdtDataset.exists(join(dir, 'missing'))).resolves.toBe(false);
    await HdtDataset.create(dir, [ quad(1, 1) ]);
    await expect(HdtDataset.exists(dir)).resolves.toBe(true);
    const shared = await HdtDataset.openShared(dir);
    await expect(HdtDataset.openShared(join(dir, '.'))).resolves.toBe(shared);
  });

  it('clears all triples', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1), quad(2, 2) ]);
    await dataset.clear();
    expect(dataset.segments).toHaveLength(0);
    await expect(contents(dataset)).resolves.toEqual([]);
    const generation = dataset.generation;
    await dataset.clear();
    expect(dataset.generation).toBe(generation);
  });

  it('runs updates of writers in different instances one after another', async() => {
    const dir = directory();
    const writers = await Promise.all([
      HdtDataset.create(dir, [ quad(0, 0) ]),
      ...[ 1, 2, 3 ].map(() => HdtDataset.open(dir).catch(() => undefined)),
    ]);
    const all = await Promise.all([ HdtDataset.open(dir), HdtDataset.open(dir), HdtDataset.open(dir) ]);
    void writers;
    await Promise.all(all.map((dataset, i) => Promise.all(Array.from({ length: 5 }, (value, j) =>
      dataset.update({ insert: [ quad(10 + i, j) ]})))));
    const result = await HdtDataset.open(dir);
    await expect(contents(result)).resolves.toHaveLength(16);
  });

  it('retries commits of snapshot updates after other writers committed first', async() => {
    const dir = directory();
    await HdtDataset.create(dir, [ quad(0, 0) ]);
    const writers = await Promise.all([ 1, 2, 3 ].map(() => HdtDataset.open(dir, { isolation: 'snapshot' })));
    await Promise.all(writers.map((dataset, i) => Promise.all(Array.from({ length: 5 }, (value, j) =>
      dataset.update({ insert: [ quad(10 + i, j) ], delete: [ quad(0, 0) ]})))));
    const result = await HdtDataset.open(dir);
    await expect(contents(result)).resolves.toHaveLength(15);
  });

  it('isolates single updates as requested', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 50 });
    // A held lock only blocks serializable updates
    writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: process.pid, host: hostname() }));
    await expect(dataset.update({ insert: [ quad(2, 2) ]}, { isolation: 'snapshot' })).resolves.toBe(true);
    await expect(dataset.update({ insert: [ quad(3, 3) ]})).rejects.toThrow('Timed out');
  });

  it('gives up after too many conflicts', async() => {
    const dir = directory();
    const first = await HdtDataset.create(dir, [ quad(1, 1) ], { maxRetries: 0, isolation: 'snapshot' });
    const second = await HdtDataset.open(dir);
    const refresh = jest.spyOn(first, 'refresh').mockResolvedValue(false);
    await second.update({ insert: [ quad(2, 2) ]});
    await expect(first.update({ insert: [ quad(3, 3) ]})).rejects.toThrow(ConcurrentCommitError);
    await expect(first.clear()).rejects.toThrow(ConcurrentCommitError);
    refresh.mockRestore();
  });

  it('applies the merge policy again after a conflicting merge', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ], { maxSegments: 1 });
    const merge = jest.spyOn(<any> dataset, 'mergeSegments');
    merge.mockRejectedValueOnce(new ConcurrentCommitError(3));
    await dataset.update({ insert: [ quad(2, 2) ]});
    expect(merge).toHaveBeenCalledTimes(2);
    expect(dataset.segments).toHaveLength(1);
    merge.mockRejectedValueOnce(new Error('merge failed'));
    await expect(dataset.update({ insert: [ quad(3, 3) ]})).rejects.toThrow('merge failed');
    const conflicts = jest.spyOn(<any> dataset, 'mergeSegments').mockRejectedValue(new ConcurrentCommitError(9));
    await expect(dataset.update({ insert: [ quad(4, 4) ]})).rejects.toThrow(ConcurrentCommitError);
    conflicts.mockRestore();
  });

  it('merges segments of similar sizes', async() => {
    const base = Array.from({ length: 100 }, (value, i) => quad(i, i));
    const dataset = await HdtDataset.create(directory(), base, {
      mergeFactor: 2,
      minimumMergeSize: 2,
      compactionRatio: 100,
      maxSegments: 100,
    });
    const merge = jest.spyOn(<any> dataset, 'mergeSegments');
    for (let i = 0; i < 16; i++) {
      await dataset.update({ insert: [ quad(1_000 + i, 0) ]});
      expect(dataset.segments[0].triples).toBe(100);
    }
    expect(merge.mock.calls.length).toBeGreaterThan(0);
    expect(merge.mock.calls.every(([ inputs ]) => !(<number[]> inputs).includes(0))).toBe(true);
    // With a merge factor of 2, there is at most one segment per size
    expect(dataset.segments.length).toBeLessThanOrEqual(6);
    await expect(contents(dataset)).resolves.toHaveLength(116);
  });

  it('retries loading generations of which files were removed', async() => {
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ], { maxRetries: 2 });
    const missing = Object.assign(new Error('missing'), { code: 'ENOENT' });
    const load = jest.spyOn(<any> dataset, 'loadLatestOnce');
    load.mockRejectedValueOnce(missing);
    await expect(dataset.refresh()).resolves.toBe(false);
    load.mockRejectedValue(missing);
    await expect(dataset.refresh()).rejects.toThrow('missing');
    load.mockRejectedValueOnce(new Error('other'));
    await expect(dataset.refresh()).rejects.toThrow('other');
    load.mockRestore();
  });

  it('collects garbage while other writers remove files', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { garbageDelay: 0 });
    const fs = require('node:fs/promises');
    const { readFile, stat } = fs;
    const failing = (code: string, match: string) => (path: any, ...args: any[]): Promise<any> =>
      String(path).includes(match) ? Promise.reject(Object.assign(new Error(code), { code })) : readFile(path, ...args);
    const read = jest.spyOn(fs, 'readFile').mockImplementation(failing('ENOENT', 'manifest-'));
    try {
      await expect((<any> dataset).collectGarbage()).resolves.toBeUndefined();
      read.mockImplementation(failing('EACCES', 'manifest-'));
      await expect((<any> dataset).collectGarbage()).rejects.toThrow('EACCES');
    } finally {
      read.mockRestore();
    }
    writeFileSync(join(dir, 'seg-0000000001-0000aaaa.hdt'), 'orphan');
    const statFailing = (code: string) => (path: any, ...args: any[]): Promise<any> =>
      String(path).endsWith('0000aaaa.hdt') ?
        Promise.reject(Object.assign(new Error(code), { code })) :
        stat(path, ...args);
    const statted = jest.spyOn(fs, 'stat').mockImplementation(statFailing('ENOENT'));
    try {
      // A file that another writer removed in the meantime is skipped
      await expect((<any> dataset).collectGarbage()).resolves.toBeUndefined();
      statted.mockImplementation(statFailing('EACCES'));
      await expect((<any> dataset).collectGarbage()).rejects.toThrow('EACCES');
    } finally {
      statted.mockRestore();
    }
  });

  it('removes files that could not be written completely', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, [ quad(1, 1), quad(2, 2) ], { compactionRatio: 100 });
    await dataset.update({ delete: [ quad(1, 1) ]});
    const cat = require('../../lib/write/catHdt');
    const spy = jest.spyOn(cat, 'catHdt').mockImplementation(async function* () {
      yield new Uint8Array(1);
      throw new Error('merge input failed');
    });
    try {
      await expect(dataset.compact()).rejects.toThrow('merge input failed');
    } finally {
      spy.mockRestore();
    }
    expect(readdirSync(dir).filter(name => name.startsWith(`seg-${String(dataset.generation + 1).padStart(10, '0')}`)))
      .toEqual([]);
  });

  describe('locks', () => {
    it('takes over locks of processes that no longer exist', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ]);
      const exited = spawn(process.execPath, [ '-e', '0' ]);
      await new Promise(resolve => exited.on('exit', resolve));
      writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: exited.pid, host: hostname() }));
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
      expect(readdirSync(dir)).not.toContain('LOCK');
    });

    it.each([
      [ 'a process that exists', () => ({ pid: process.pid, host: hostname() }) ],
      [ 'another host', () => ({ pid: 1, host: `${hostname()}-other` }) ],
    ])('waits for locks of %s', async(_name, holder) => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 50 });
      writeFileSync(join(dir, 'LOCK'), JSON.stringify(holder()));
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('Timed out waiting for the lock');
    });

    it('waits for locks that are being written', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 1_000 });
      writeFileSync(join(dir, 'LOCK'), '');
      setTimeout(() => rmSync(join(dir, 'LOCK')), 300);
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
    });

    it('waits for locks of processes that can not be signaled', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 50 });
      writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: 123_456_789, host: hostname() }));
      const kill = jest.spyOn(process, 'kill').mockImplementation(() => {
        throw Object.assign(new Error('not permitted'), { code: 'EPERM' });
      });
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('Timed out');
      kill.mockRestore();
    });

    it('rejects locks that can not be created', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ]);
      const fs = require('node:fs/promises');
      const open = fs.open;
      const spy = jest.spyOn(fs, 'open').mockImplementation((path: any, ...args: any[]) =>
        String(path).endsWith('LOCK') ?
          Promise.reject(Object.assign(new Error('read-only'), { code: 'EROFS' })) :
          open(path, ...args));
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('read-only');
      spy.mockRestore();
    });
  });
});

describe('deletion files', () => {
  it('round-trip positions', () => {
    expect(parseDeletions(serializeDeletions([ 1, 5, 2 ** 40 ]), 'file')).toEqual([ 1, 5, 2 ** 40 ]);
    expect(parseDeletions(serializeDeletions([]), 'file')).toEqual([]);
  });

  it('reject invalid and corrupt files', () => {
    expect(() => parseDeletions(new Uint8Array(3), 'a')).toThrow('Invalid deletion file a');
    const bytes = serializeDeletions([ 1, 2 ]);
    expect(() => parseDeletions(bytes.subarray(0, -1), 'b')).toThrow('Corrupt deletion file b');
    const corrupt = new Uint8Array(bytes);
    corrupt[20] ^= 1;
    expect(() => parseDeletions(corrupt, 'c')).toThrow('Corrupt deletion file c');
  });
});
