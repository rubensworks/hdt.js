import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { parseDeletions, serializeDeletions } from '../../lib/dataset/DeletionFile';
import { ConcurrentCommitError, HdtDataset, UpdateConflictError } from '../../lib/dataset/HdtDataset';
import { TermConverter } from '../../lib/dictionary/TermConverter';
import { HdtDocument } from '../../lib/HdtDocument';
import { ChunkStorageFile } from '../../lib/write/ChunkStorageFile';
import { ASSETS, readAsset } from '../util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

// Compactions in the background are awaited after each test, so that they do not run into mocks of later tests
const compacting = new Set<HdtDataset>();
const compaction = (<any> HdtDataset.prototype).compaction;
(<any> HdtDataset.prototype).compaction = function(this: HdtDataset, ...args: any[]): Promise<void> {
  compacting.add(this);
  return compaction.apply(this, args);
};
// eslint-disable-next-line jest/require-top-level-describe
afterEach(async() => {
  for (const dataset of compacting) {
    // Compactions that a failed test paused are not waited for
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([
      dataset.idle().catch(() => {}),
      new Promise((resolve) => {
        timer = setTimeout(resolve, 1_000);
      }),
    ]);
    clearTimeout(timer);
  }
  compacting.clear();
});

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

function live(dataset: HdtDataset): number {
  return dataset.segments.reduce((sum, segment) => sum + segment.triples - segment.deleted, 0);
}

/**
 * Pause the compactions of a dataset once they wrote their merged segment.
 */
function pauseCompaction(dataset: HdtDataset): { reached: Promise<string>; resume: () => void } {
  let reach!: (file: string) => void;
  let resume!: () => void;
  const reached = new Promise<string>((resolve) => {
    reach = resolve;
  });
  const resumed = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const current = (<any> dataset).mergeInWorker;
  if (jest.isMockFunction(current)) {
    current.mockRestore();
  }
  const mergeInWorker = (<any> dataset).mergeInWorker.bind(dataset);
  jest.spyOn(<any> dataset, 'mergeInWorker').mockImplementation(async(task: any) => {
    const segment = await mergeInWorker(task);
    reach(segment.file);
    await resumed;
    return segment;
  });
  return { reached, resume };
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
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

  it.each([ true, false ])('updates like a set of triples, durably, compacting in the background: %s', async(
    backgroundCompaction,
  ) => {
    const dir = directory();
    const options = {
      mergeFactor: 3,
      minimumMergeSize: 4,
      compactionRatio: 0.5,
      maxSegments: 6,
      indexThreshold: 20,
      backgroundCompaction,
    };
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
      // Compactions in the background commit in between, and only sometimes before the check
      if (step % 4 === 0) {
        await dataset.idle();
      }
      await expect(contents(dataset)).resolves.toEqual([ ...model.keys() ].sort());
      expect((await dataset.source.countQuadsCardinality()).value).toBe(model.size);
      // Every live triple is in exactly one segment
      expect(live(dataset)).toBe(model.size);
      // Segments are only merged into one right away without compactions in the background
      expect(backgroundCompaction || dataset.segments.length <= options.maxSegments).toBe(true);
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
    await dataset.idle();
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
    // Few retries, since each one conflicts again and backs off
    const first = await HdtDataset.create(dir, [ quad(1, 1) ], { maxRetries: 2 });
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
    const { link } = fs;
    const spy = jest.spyOn(fs, 'link').mockImplementation((from: any, to: any) =>
      String(to).includes('manifest-') ? Promise.reject(error) : link(from, to));
    try {
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('disk full');
    } finally {
      spy.mockRestore();
    }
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

  it('merges large segments via temporary files, and generates their indexes on disk if needed', async() => {
    const temporaryDirectory = directory();
    const quads = Array.from({ length: 30 }, (_, i) => quad(i, i));
    const dataset = await HdtDataset.create(directory(), quads.slice(0, 20), {
      compactionRatio: 100,
      indexThreshold: 10,
      memoryLimit: 0,
      temporaryDirectory,
    });
    await dataset.update({ insert: quads.slice(20), delete: [ quads[0] ]});
    await dataset.compact();
    const [ segment ] = dataset.segments;
    expect(segment).toEqual(expect.objectContaining({ triples: 29, index: `${segment.file}.index.v1-1` }));
    await expect(contents(dataset)).resolves.toEqual(quads.slice(1).map(key).sort());
    const reference = await HdtDocument.fromFile(join(dataset.directory, segment.file), { index: false });
    const index: Uint8Array[] = [];
    for await (const chunk of reference.serializeIndex()) {
      index.push(chunk);
    }
    await reference.close();
    expect(readFileSync(join(dataset.directory, segment.index!))).toEqual(Buffer.concat(index));
    expect(readdirSync(temporaryDirectory)).toEqual([]);
  });

  it('writes temporary files of merges to the directory of the dataset by default', async() => {
    const quads = Array.from({ length: 30 }, (_, i) => quad(i, i));
    const dataset = await HdtDataset.create(directory(), quads.slice(0, 20), { compactionRatio: 100, memoryLimit: 0 });
    await dataset.update({ insert: quads.slice(20) });
    const parents: string[] = [];
    const createFile = ChunkStorageFile.prototype.createFile;
    const spy = jest.spyOn(ChunkStorageFile.prototype, 'createFile').mockImplementation(function(this: any) {
      parents.push(this.parent);
      return createFile.call(this);
    });
    try {
      await dataset.compact();
    } finally {
      spy.mockRestore();
    }
    expect(parents.length).toBeGreaterThan(0);
    expect(new Set(parents)).toEqual(new Set([ dataset.directory ]));
    await expect(contents(dataset)).resolves.toEqual(quads.map(key).sort());
    expect(readdirSync(dataset.directory).filter(name => name.startsWith('hdt-js-'))).toEqual([]);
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
    await dataset.idle();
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
    compaction = 'inline',
  ): Promise<void> {
    const script = join(__dirname, 'concurrent-writer.cjs');
    await Promise.all(Array.from({ length: writers }, (value, id) => new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, [ script, dir, String(id), String(count), isolation, mode, compaction ], {
        stdio: [ 'ignore', 'ignore', 'inherit' ],
      });
      child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Writer ${id} exited with ${code}`)));
    })));
  }

  it.each([
    [ 'serializable', 'inline' ],
    [ 'serializable', 'background' ],
    [ 'snapshot', 'inline' ],
    [ 'snapshot', 'background' ],
  ])('keeps updates of concurrent processes with %s isolation and %s compaction', async(isolation, compaction) => {
    const dir = directory();
    await HdtDataset.create(dir, [ quad(0, 0) ]);
    await runWriters(dir, 4, 8, isolation, 'insert', compaction);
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

  it('runs snapshot updates that read the dataset in multiple processes again if they conflict', async() => {
    const dir = directory();
    await HdtDataset.create(dir, [ DF.quad(DF.namedNode(`${EX}counter`), DF.namedNode(`${EX}value`), DF.literal('0')) ]);
    await runWriters(dir, 4, 5, 'snapshot', 'counter');
    const dataset = await HdtDataset.open(dir);
    // No increment is lost
    await expect(dataset.source.match(DF.namedNode(`${EX}counter`)).toArray()).resolves
      .toEqual([ DF.quad(DF.namedNode(`${EX}counter`), DF.namedNode(`${EX}value`), DF.literal('20')) ]);
  }, 120_000);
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

  it('does not synchronize directories on Windows', async() => {
    const fs = require('node:fs/promises');
    const open = fs.open;
    // As on Windows, flushing a directory fails
    const isDirectory = (path: any): boolean => Boolean(statSync(path, { throwIfNoEntry: false })?.isDirectory());
    const spy = jest.spyOn(fs, 'open').mockImplementation((path: any, ...args: any[]) => isDirectory(path) ?
      Promise.reject(Object.assign(new Error('EPERM'), { code: 'EPERM' })) :
      open(path, ...args));
    const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
    try {
      await expect(HdtDataset.create(directory())).rejects.toThrow('EPERM');
      Object.defineProperty(process, 'platform', { value: 'win32' });
      const dataset = await HdtDataset.create(directory());
      await dataset.update({ insert: [ quad(1, 1) ]});
      await expect(contents(dataset)).resolves.toHaveLength(1);
    } finally {
      Object.defineProperty(process, 'platform', platform);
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
    await HdtDataset.create(dir, Array.from({ length: 15 }, (value, i) => quad(0, i)));
    const writers = await Promise.all([ 0, 1, 2 ].map(() => HdtDataset.open(dir, { isolation: 'snapshot' })));
    await Promise.all(writers.map((dataset, i) => Promise.all(Array.from({ length: 5 }, (value, j) =>
      dataset.update({ insert: [ quad(10 + i, j) ], delete: [ quad(0, (5 * i) + j) ]})))));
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
    const dataset = await HdtDataset.create(directory(), [ quad(1, 1) ], {
      maxSegments: 1,
      backgroundCompaction: false,
    });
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
      await expect((<any> dataset).mergeSegments([ 0 ])).rejects.toThrow('merge input failed');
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

    it('waits for locks until they are released', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 1_000 });
      writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: process.pid, host: hostname() }));
      setTimeout(() => rmSync(join(dir, 'LOCK')), 300);
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
    });

    it('takes over corrupt locks, which writers that stopped while creating them do not leave', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 50 });
      writeFileSync(join(dir, 'LOCK'), '');
      await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
      expect(readdirSync(dir)).not.toContain('LOCK');
      // A writer that stops while creating a lock leaves a temporary file, which is garbage
      writeFileSync(join(dir, 'LOCK.tmp-00aa11bb'), '{');
      const past = new Date(Date.now() - 120_000);
      utimesSync(join(dir, 'LOCK.tmp-00aa11bb'), past, past);
      (<any> dataset).lastGarbageCollection = Number.NEGATIVE_INFINITY;
      await (<any> dataset).collectGarbage();
      expect(readdirSync(dir)).not.toContain('LOCK.tmp-00aa11bb');
    });

    it('retries locks that are released while they are read', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ], { lockTimeout: 1_000 });
      writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: process.pid, host: hostname() }));
      const fs = require('node:fs/promises');
      const { open } = fs;
      const spy = jest.spyOn(fs, 'open').mockImplementation(async(path: any, ...args: any[]) => {
        if (String(path).endsWith('LOCK')) {
          rmSync(path, { force: true });
        }
        return open(path, ...args);
      });
      try {
        await expect(dataset.update({ insert: [ quad(2, 2) ]})).resolves.toBe(true);
      } finally {
        spy.mockRestore();
      }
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

    it('rejects locks that can not be created or read', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, [ quad(1, 1) ]);
      const fs = require('node:fs/promises');
      const { link, open } = fs;
      const linked = jest.spyOn(fs, 'link').mockImplementation((from: any, to: any) =>
        String(to).endsWith('LOCK') ?
          Promise.reject(Object.assign(new Error('read-only'), { code: 'EROFS' })) :
          link(from, to));
      try {
        await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('read-only');
      } finally {
        linked.mockRestore();
      }
      writeFileSync(join(dir, 'LOCK'), JSON.stringify({ pid: process.pid, host: hostname() }));
      const opened = jest.spyOn(fs, 'open').mockImplementation((path: any, ...args: any[]) =>
        String(path).endsWith('LOCK') ?
          Promise.reject(Object.assign(new Error('not readable'), { code: 'EACCES' })) :
          open(path, ...args));
      try {
        await expect(dataset.update({ insert: [ quad(2, 2) ]})).rejects.toThrow('not readable');
      } finally {
        opened.mockRestore();
      }
      expect(readdirSync(dir).filter(name => name.startsWith('LOCK.tmp-'))).toEqual([]);
    });
  });
});

describe('HdtDataset compaction', () => {
  const base = Array.from({ length: 30 }, (value, i) => quad(i, i));
  const manual = { compactionRatio: 100, maxSegments: 100, backgroundCompaction: true };
  const automatic = { compactionRatio: 0.2, backgroundCompaction: true };

  async function expectContents(dataset: HdtDataset, model: Map<string, RDF.Quad>): Promise<void> {
    await expect(contents(dataset)).resolves.toEqual([ ...model.keys() ].sort());
    expect(live(dataset)).toBe(model.size);
    const reopened = await HdtDataset.open(dataset.directory);
    await expect(contents(reopened)).resolves.toEqual([ ...model.keys() ].sort());
    await reopened.close();
  }

  function apply(model: Map<string, RDF.Quad>, change: { insert?: RDF.Quad[]; delete?: RDF.Quad[] }): typeof change {
    for (const item of change.delete ?? []) {
      model.delete(key(item));
    }
    for (const item of change.insert ?? []) {
      model.set(key(item), item);
    }
    return change;
  }

  it('deletes triples from the merged segment that updates deleted during the compaction', async() => {
    const dataset = await HdtDataset.create(directory(), base, manual);
    const model = new Map(base.map(item => [ key(item), item ]));
    await dataset.update(apply(model, { insert: [ quad(100, 1), quad(101, 2) ]}));
    await dataset.update(apply(model, { insert: [ quad(102, 3) ], delete: [ quad(100, 1) ]}));
    await dataset.update(apply(model, { delete: [ quad(0, 0) ]}));
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    const file = await pause.reached;
    // The large segment loses triples, a small one all its triples, and inserted triples are kept
    await dataset.update(apply(model, { delete: [ quad(1, 1), quad(2, 2), quad(101, 2) ], insert: [ quad(200, 1) ]}));
    await dataset.update(apply(model, { delete: [ quad(200, 1), quad(3, 3) ], insert: [ quad(201, 2) ]}));
    pause.resume();
    await compaction;
    expect(dataset.segments).toEqual([
      expect.objectContaining({ file, triples: 31, deleted: 4 }),
      expect.objectContaining({ triples: 1, deleted: 0 }),
    ]);
    await expectContents(dataset, model);
  });

  it('keeps equal literals of different ids apart', async() => {
    const dataset = await HdtDataset.import(directory(), join(ASSETS, 'edge.hdt'), manual);
    const quads = await dataset.source.match().toArray();
    await dataset.update({ insert: [ quad(1, 1) ]});
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    await pause.reached;
    // Deleting a literal deletes all of its ids
    const literal = quads.find(item => item.object.termType === 'Literal' &&
      quads.filter(other => other.equals(item)).length > 1)!;
    await dataset.update({ delete: [ literal ]});
    pause.resume();
    await compaction;
    expect(dataset.segments).toHaveLength(1);
    expect(dataset.segments[0].deleted).toBe(quads.filter(other => other.equals(literal)).length);
    await expect(dataset.source.match().toArray()).resolves.toHaveLength(live(dataset));
    await expect(dataset.source.match(literal.subject, literal.predicate, literal.object).toArray())
      .resolves.toEqual([]);
  });

  it('deletes triples of segments that other writers merged during the compaction', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, base, manual);
    const model = new Map(base.map(item => [ key(item), item ]));
    for (const i of [ 100, 101, 102 ]) {
      await dataset.update(apply(model, { insert: [ quad(i, 1) ]}));
    }
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    await pause.reached;
    const other = await HdtDataset.open(dir, manual);
    await (<any> other).mergeSegments([ 1, 2 ]);
    await other.update(apply(model, { delete: [ quad(5, 5) ]}));
    pause.resume();
    await compaction;
    // The segment of the other writer is kept, and the merged segment replaces the others
    expect(dataset.segments).toEqual([
      expect.objectContaining({ triples: 33, deleted: 3 }),
      expect.objectContaining({ triples: 2, deleted: 0 }),
    ]);
    await expectContents(dataset, model);
  });

  it('discards compactions that do not reduce the number of segments or deleted triples', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, base, manual);
    await dataset.update({ insert: [ quad(100, 1) ]});
    let pause = pauseCompaction(dataset);
    let compaction = dataset.compact();
    let file = await pause.reached;
    await dataset.update({ delete: [ quad(100, 1) ]});
    let generation = dataset.generation;
    pause.resume();
    await compaction;
    expect(dataset.generation).toBe(generation);
    expect(readdirSync(dir).filter(name => name.startsWith(file))).toEqual([]);

    // Neither are compactions of which all segments are gone
    await dataset.update({ insert: [ quad(100, 1) ]});
    pause = pauseCompaction(dataset);
    compaction = dataset.compact();
    file = await pause.reached;
    await dataset.clear();
    generation = dataset.generation;
    pause.resume();
    await compaction;
    expect(dataset.generation).toBe(generation);
    expect(dataset.segments).toEqual([]);
    expect(readdirSync(dir).filter(name => name.startsWith(file))).toEqual([]);
  });

  it.each([ true, false ])('merges other segments while compacting, if others compact in the background: %s', async(
    backgroundCompaction,
  ) => {
    const dir = directory();
    const options = { mergeFactor: 2, minimumMergeSize: 1, compactionRatio: 0, maxSegments: 100 };
    const dataset = await HdtDataset.create(dir, base, {
      ...options,
      compactionRatio: 100,
      backgroundCompaction: true,
    });
    await dataset.update({ insert: [ quad(100, 1) ]});
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    const file = await pause.reached;
    const inputs = new Set(dataset.segments.map(segment => segment.file));
    await expect((<any> dataset).mergingSegments()).resolves.toEqual(inputs);
    // Another writer reads the segments of the compaction from its lock, and leaves them and the compaction alone
    const other = await HdtDataset.open(dir, { ...options, backgroundCompaction });
    await expect((<any> other).mergingSegments()).resolves.toEqual(inputs);
    const merged: string[][] = [];
    for (const writer of [ dataset, other ]) {
      const mergeSegments = (<any> writer).mergeSegments.bind(writer);
      jest.spyOn(<any> writer, 'mergeSegments').mockImplementation((indexes: any) => {
        merged.push((<number[]> indexes).map(i => writer.segments[i].file));
        return mergeSegments(indexes);
      });
    }
    const compact = jest.spyOn(<any> other, 'compaction');
    for (let i = 0; i < 4; i++) {
      await other.update({ insert: [ quad(200 + i, 1) ]});
      await dataset.update({ insert: [ quad(300 + i, 1) ]});
    }
    expect(merged.length).toBeGreaterThan(0);
    expect(merged.flat().filter(name => inputs.has(name))).toEqual([]);
    expect(compact).not.toHaveBeenCalled();
    pause.resume();
    await compaction;
    expect(dataset.segments[0].file).toBe(file);
    await expect(contents(dataset)).resolves.toHaveLength(39);
    expect(live(dataset)).toBe(39);
  });

  it('knows which segments it merges before it read them', async() => {
    const dataset = await HdtDataset.create(directory(), base, manual);
    await dataset.update({ insert: [ quad(100, 1) ]});
    const compaction = dataset.compact();
    await expect((<any> dataset).mergingSegments())
      .resolves.toEqual(new Set(dataset.segments.map(segment => segment.file)));
    await compaction;
    await expect((<any> dataset).mergingSegments()).resolves.toBeUndefined();
    // A single segment without deleted triples is not merged again
    const generation = dataset.generation;
    await dataset.compact();
    expect(dataset.generation).toBe(generation);
  });

  it('compacts in the background once the merge policy requires it', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, base, automatic);
    await dataset.update({ insert: Array.from({ length: 7 }, (value, i) => quad(100 + i, i)) });
    await dataset.idle();
    expect(dataset.segments).toEqual([ expect.objectContaining({ triples: 37, deleted: 0 }) ]);
    // Closing waits for compactions
    await dataset.update({ delete: base.slice(0, 7) });
    await dataset.close();
    const reopened = await HdtDataset.open(dir);
    expect(reopened.segments).toEqual([ expect.objectContaining({ triples: 30, deleted: 0 }) ]);
  });

  it('reports failed compactions in the background when idle', async() => {
    const dataset = await HdtDataset.create(directory(), base, automatic);
    const spy = jest.spyOn(<any> dataset, 'mergeInWorker').mockRejectedValueOnce(new Error('merge input failed'));
    await dataset.update({ insert: Array.from({ length: 7 }, (value, i) => quad(100 + i, i)) });
    await expect(dataset.idle()).rejects.toThrow('merge input failed');
    await expect(dataset.idle()).resolves.toBeUndefined();
    expect(dataset.segments).toHaveLength(2);
    // The next update that requires it compacts again
    await dataset.update({ insert: [ quad(200, 1) ]});
    await dataset.idle();
    expect(dataset.segments).toHaveLength(1);
    spy.mockRestore();
  });

  it('fails compactions of which deleted triples are missing from the merged segment', async() => {
    const dataset = await HdtDataset.create(directory(), base, manual);
    await dataset.update({ insert: [ quad(100, 1) ]});
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    await pause.reached;
    await dataset.update({ delete: [ quad(1, 1) ]});
    const cat = require('../../lib/write/catHdt');
    const spy = jest.spyOn(cat, 'findTripleOf').mockResolvedValue(-1);
    pause.resume();
    await expect(compaction).rejects.toThrow('is missing from');
    spy.mockRestore();
    expect(dataset.segments).toHaveLength(2);
  });

  it('keeps the files of compactions until they are committed', async() => {
    const dir = directory();
    const options = { ...manual, garbageDelay: 400, keepGenerations: 1 };
    const dataset = await HdtDataset.create(dir, base, options);
    await dataset.update({ insert: [ quad(100, 1) ]});
    const other = await HdtDataset.open(dir, options);
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    const file = await pause.reached;
    // A file of the same generation that no writer keeps recent is removed meanwhile
    const orphan = file.replace(/-[\da-f]+\.hdt$/u, '-0badf00d.hdt');
    writeFileSync(join(dir, orphan), 'orphan');
    for (let i = 0; i < 8; i++) {
      await sleep(100);
      await other.update({ insert: [ quad(200 + i, 1) ]});
      await dataset.update({ insert: [ quad(300 + i, 1) ]});
      expect(readdirSync(dir)).toContain(file);
    }
    expect(readdirSync(dir)).not.toContain(orphan);
    pause.resume();
    await compaction;
    expect(dataset.segments[0].file).toBe(file);
    await expect(contents(dataset)).resolves.toHaveLength(47);
  });

  it('keeps the segments of compactions of other writers', async() => {
    const dir = directory();
    const dataset = await HdtDataset.create(dir, base, manual);
    await dataset.update({ insert: [ quad(100, 1) ]});
    const small = dataset.segments[1].file;
    const pause = pauseCompaction(dataset);
    const compaction = dataset.compact();
    await pause.reached;
    // The segment is old enough to be removed once it is garbage
    const past = new Date(Date.now() - 10_000);
    utimesSync(join(dir, small), past, past);
    const other = await HdtDataset.open(dir, { ...manual, garbageDelay: 1_000, keepGenerations: 1 });
    await other.update({ delete: [ quad(100, 1) ]});
    await other.update({ insert: [ quad(101, 1) ]});
    expect(readdirSync(dir)).toContain(small);
    pause.resume();
    await compaction;
    (<any> other).lastGarbageCollection = Number.NEGATIVE_INFINITY;
    await (<any> other).collectGarbage();
    expect(readdirSync(dir)).not.toContain(small);
  });

  describe('in worker threads', () => {
    const threads = require('node:worker_threads');
    const { Worker } = threads;

    async function task(dataset: HdtDataset): Promise<any> {
      return {
        directory: dataset.directory,
        inputs: dataset.segments.map(segment => ({ file: segment.file, deletions: new Float64Array() })),
        output: 'seg-0000000009-0000aaaa.hdt',
        triples: live(dataset),
        indexThreshold: 100,
        memoryLimit: 0,
        temporaryDirectory: dataset.directory,
      };
    }

    it('reports errors of merges', async() => {
      const dataset = await HdtDataset.create(directory(), base, manual);
      const failing = { ...await task(dataset), inputs: [{ file: 'missing.hdt', deletions: new Float64Array() }]};
      await expect((<any> dataset).mergeInWorker(failing)).rejects.toMatchObject({ code: 'ENOENT' });
    });

    it.each([
      [ 'fail to start', join(__dirname, 'missing-worker.js') ],
      [ 'stop without a result', join(__dirname, 'silent-worker.cjs') ],
    ])('fails if workers %s', async(_name, script) => {
      const dataset = await HdtDataset.create(directory(), base, manual);
      const spy = jest.spyOn(threads, 'Worker').mockImplementation((path: any, options: any) =>
        new Worker(script, options));
      try {
        await expect((<any> dataset).mergeInWorker(await task(dataset))).rejects.toThrow(/Cannot find module|without/u);
      } finally {
        spy.mockRestore();
      }
    });
  });

  describe('locks', () => {
    function lock(dir: string, holder: object | undefined, modified = new Date()): void {
      writeFileSync(join(dir, 'COMPACTION'), holder ? JSON.stringify({ inputs: [], ...holder }) : '{');
      utimesSync(join(dir, 'COMPACTION'), modified, modified);
    }

    it('waits for compactions of other writers', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, base, { ...manual, lockTimeout: 50 });
      await dataset.update({ insert: [ quad(100, 1) ]});
      lock(dir, { pid: process.pid, host: hostname() });
      await expect(dataset.compact()).rejects.toThrow('Timed out waiting for the compaction');
      const waiting = HdtDataset.open(dir, { ...manual, lockTimeout: 2_000 }).then(async(other) => {
        await other.compact();
        return other;
      });
      setTimeout(() => rmSync(join(dir, 'COMPACTION')), 200);
      await expect(waiting.then(other => other.segments.length)).resolves.toBe(1);
    });

    it('leaves compactions in the background to other writers', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, base, automatic);
      lock(dir, { pid: process.pid, host: hostname() });
      const compact = jest.spyOn(<any> dataset, 'compaction');
      await dataset.update({ insert: Array.from({ length: 7 }, (value, i) => quad(100 + i, i)) });
      expect(compact).not.toHaveBeenCalled();
      // A compaction that starts while another writer holds the lock gives up
      const generation = dataset.generation;
      await (<any> dataset).compaction(false);
      await dataset.idle();
      expect(dataset.generation).toBe(generation);
    });

    it.each([
      [ 'processes that no longer exist', async() => {
        const exited = spawn(process.execPath, [ '-e', '0' ]);
        await new Promise(resolve => exited.on('exit', resolve));
        return { holder: { pid: exited.pid, host: hostname() }, modified: new Date() };
      } ],
      [ 'writers that did not keep them recent', async() => ({
        holder: { pid: 1, host: `${hostname()}-other` },
        modified: new Date(Date.now() - 120_000),
      }) ],
      [ 'writers that left them corrupt', async() => ({ holder: undefined, modified: new Date() }) ],
    ])('takes over compactions of %s', async(_name, holder) => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, base, { ...manual, lockTimeout: 50 });
      await dataset.update({ insert: [ quad(100, 1) ]});
      const { holder: contents, modified } = await holder();
      lock(dir, contents, modified);
      await expect((<any> dataset).mergingSegments()).resolves.toBeUndefined();
      await dataset.compact();
      expect(dataset.segments).toHaveLength(1);
      expect(readdirSync(dir)).not.toContain('COMPACTION');
    });

    it('rejects compaction locks that can not be read or created', async() => {
      const dir = directory();
      const dataset = await HdtDataset.create(dir, base, manual);
      await dataset.update({ insert: [ quad(100, 1) ]});
      // A lock of another writer, which is read
      lock(dir, { pid: process.pid, host: hostname() });
      const fs = require('node:fs/promises');
      const { link, open } = fs;
      const read = jest.spyOn(fs, 'open').mockImplementation((path: any, ...args: any[]) =>
        String(path).endsWith('COMPACTION') ?
          Promise.reject(Object.assign(new Error('not readable'), { code: 'EACCES' })) :
          open(path, ...args));
      try {
        await expect(dataset.update({ insert: [ quad(101, 1) ]})).rejects.toThrow('not readable');
      } finally {
        read.mockRestore();
      }
      rmSync(join(dir, 'COMPACTION'));
      const linked = jest.spyOn(fs, 'link').mockImplementation((from: any, to: any) =>
        String(to).endsWith('COMPACTION') ?
          Promise.reject(Object.assign(new Error('read-only'), { code: 'EROFS' })) :
          link(from, to));
      try {
        await expect(dataset.compact()).rejects.toThrow('read-only');
      } finally {
        linked.mockRestore();
      }
      expect(readdirSync(dir).filter(name => name.startsWith('COMPACTION.tmp-'))).toEqual([]);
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

describe('HdtDataset isolation', () => {
  /**
   * Run an update that reads the quads that it deletes, while another update commits.
   */
  function updateWhile(
    dataset: HdtDataset,
    quads: { delete?: RDF.Quad[]; insert?: RDF.Quad[] },
    isolation: 'serializable' | 'snapshot',
    meanwhile: () => Promise<unknown>,
  ): Promise<boolean> {
    async function* read(): AsyncGenerator<RDF.Quad> {
      await meanwhile();
      yield* quads.delete ?? [];
    }
    return dataset.update({ delete: read(), insert: quads.insert }, { isolation });
  }

  async function writers(): Promise<HdtDataset[]> {
    const dir = directory();
    const first = await HdtDataset.create(dir, [ quad(1, 1), quad(2, 2) ]);
    return [ first, await HdtDataset.open(dir) ];
  }

  it('fails updates of which another writer deleted a deleted triple since', async() => {
    const [ first, second ] = await writers();
    const update = updateWhile(second, { delete: [ quad(1, 1) ], insert: [ quad(3, 3) ]}, 'snapshot', () =>
      first.update({ delete: [ quad(1, 1) ], insert: [ quad(4, 4) ]}));
    await expect(update).rejects.toThrow(UpdateConflictError);
    await expect(update).rejects.toMatchObject({
      generation: 1,
      message: 'Another writer changed triples of the update after generation 1, from which it read its quads',
    });
    // The update has no effect
    await second.refresh();
    await expect(contents(second)).resolves.toEqual([ key(quad(2, 2)), key(quad(4, 4)) ]);
  });

  it('fails updates of which another writer inserted an inserted triple since', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, { insert: [ quad(3, 3) ]}, 'snapshot', () =>
      first.update({ insert: [ quad(3, 3) ]}))).rejects.toThrow(UpdateConflictError);
  });

  it('fails updates of which another writer deleted a triple since that they delete and insert again', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, { delete: [ quad(1, 1) ], insert: [ quad(1, 1) ]}, 'snapshot', () =>
      first.update({ delete: [ quad(1, 1) ]}))).rejects.toThrow(UpdateConflictError);
    await second.refresh();
    await expect(contents(second)).resolves.toEqual([ key(quad(2, 2)) ]);
  });

  it('fails serializable updates that conflict with snapshot updates of other writers', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, { delete: [ quad(1, 1) ]}, 'serializable', () =>
      first.update({ delete: [ quad(1, 1) ]}, { isolation: 'snapshot' }))).rejects.toThrow(UpdateConflictError);
  });

  it('commits updates onto the newest generation if other writers changed other triples', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, { delete: [ quad(1, 1) ], insert: [ quad(3, 3) ]}, 'snapshot', () =>
      first.update({ delete: [ quad(2, 2) ], insert: [ quad(4, 4) ]}))).resolves.toBe(true);
    await expect(contents(second)).resolves.toEqual([ key(quad(3, 3)), key(quad(4, 4)) ]);
    await first.refresh();
    await expect(contents(first)).resolves.toEqual([ key(quad(3, 3)), key(quad(4, 4)) ]);
  });

  it('leaves triples alone that updates delete or insert without effect in the generation that they read', async() => {
    const [ first, second ] = await writers();
    // The second writer deletes a triple that is not in the dataset yet, and inserts one that is in it
    await expect(updateWhile(second, { delete: [ quad(5, 5) ], insert: [ quad(1, 1), quad(3, 3) ]}, 'snapshot', () =>
      first.update({ delete: [ quad(1, 1) ], insert: [ quad(5, 5) ]}))).resolves.toBe(true);
    await expect(contents(second)).resolves.toEqual([ key(quad(2, 2)), key(quad(3, 3)), key(quad(5, 5)) ]);
  });

  it('only changes triples once if they occur several times in an update', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, {
      delete: [ quad(1, 1), DF.quad(quad(1, 1).subject, quad(1, 1).predicate, quad(1, 1).object, DF.namedNode(EX)) ],
      insert: [ quad(3, 3), quad(3, 3) ],
    }, 'snapshot', () => first.update({ insert: [ quad(4, 4) ]}))).resolves.toBe(true);
    await expect(contents(second)).resolves.toEqual([ key(quad(2, 2)), key(quad(3, 3)), key(quad(4, 4)) ]);
  });

  it('reads the quads of updates from the generation in which they started', async() => {
    const [ first, second ] = await writers();
    let read: string[] = [];
    await expect(updateWhile(second, { delete: [ quad(2, 2) ]}, 'snapshot', async() => {
      await first.update({ delete: [ quad(1, 1) ]});
      // Newer generations can be loaded meanwhile, for example by queries
      await expect(second.refresh()).resolves.toBe(true);
      read = await contents(second);
    })).resolves.toBe(true);
    expect(read).toEqual([ key(quad(1, 1)), key(quad(2, 2)) ]);
    await expect(contents(second)).resolves.toEqual([]);
  });

  it('reads the newest generation again after updates that fail while reading their quads', async() => {
    const [ first, second ] = await writers();
    await expect(updateWhile(second, {}, 'snapshot', async() => {
      await first.update({ delete: [ quad(1, 1) ]});
      await second.refresh();
      throw new Error('read failed');
    })).rejects.toThrow('read failed');
    await expect(contents(second)).resolves.toEqual([ key(quad(2, 2)) ]);
  });
});
