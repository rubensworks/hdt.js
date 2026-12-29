import { lstat, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import * as cpuLimit from '../../lib/cli/cpuLimit';
import { batchQuads, formatToContentType, readInputs, readInputStrings } from '../../lib/cli/inputs';
import * as parallel from '../../lib/cli/parallel';
import * as rdfParse from '../../lib/cli/rdfParse';
import { loadRdfParser } from '../../lib/cli/rdfParse';
import { asset, lines, makePipe, readPipe, runCli, serve, temporaryDirectory } from './util';

const TURTLE = `@prefix ex: <http://ex.org/> .
ex:a ex:p ex:b, "c"@en ;
  ex:q <relative> .
`;

describe('the command line interface', () => {
  let directory: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
  });

  afterEach(async() => {
    jest.restoreAllMocks();
    await remove();
  });

  async function dump(path: string): Promise<string[]> {
    const result = await runCli([ 'dump', path ]);
    expect(result).toMatchObject({ code: 0, stderr: '' });
    return lines(result.stdout);
  }

  describe('create', () => {
    it('writes an HDT file from N-Triples like hdt-js does from quads', async() => {
      const output = join(directory, 'writer.hdt');
      await expect(runCli([ 'create', asset('writer.nt'), '-o', output ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      await expect(dump(output)).resolves.toEqual(await dump(asset('writer.hdt')));
    });

    it('writes an HDT file from standard input, gzip, N-Quads, and HDT files', async() => {
      const nt = await readFile(asset('edge.nt'));
      await writeFile(join(directory, 'edge.nt.gz'), gzipSync(nt));
      await writeFile(join(directory, 'graphs.nq'), '<http://ex.org/x> <http://ex.org/p> "q" <http://ex.org/g> .\n');
      const output = join(directory, 'all.hdt');
      await expect(runCli([
        'create',
        '-',
        join(directory, 'edge.nt.gz'),
        join(directory, 'graphs.nq'),
        asset('single.hdt'),
        '-o',
        output,
      ], nt)).resolves.toMatchObject({ code: 0, stderr: '' });
      const expected = [
        ...await dump(asset('edge.hdt')),
        ...await dump(asset('single.hdt')),
        '<http://ex.org/x> <http://ex.org/p> "q" .',
      ];
      await expect(dump(output)).resolves.toEqual([ ...new Set(expected) ].sort());
    });

    it('writes an index and rank directories', async() => {
      const output = join(directory, 'edge.hdt');
      await expect(runCli([ 'create', asset('edge.nt'), '-o', output, '--index', '--ranks', '--memory-budget', '1M' ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      await expect(runCli([ 'info', output, '--json' ]).then(result => JSON.parse(result.stdout))).resolves
        .toMatchObject({
          index: `${output}.index.v1-1`,
          ranks: `${output}.ranks`,
          indexRanks: `${output}.index.v1-1.ranks`,
          counts: `${output}.counts`,
        });
    });

    it('writes to files that are not regular, such as named pipes, without replacing them', async() => {
      const pipe = join(directory, 'pipe.hdt');
      makePipe(pipe);
      const written = readPipe(pipe);
      await expect(runCli([ 'create', asset('writer.nt'), '-o', pipe ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      const output = join(directory, 'writer.hdt');
      await writeFile(output, await written);
      await expect(dump(output)).resolves.toEqual(await dump(asset('writer.hdt')));
      expect((await lstat(pipe)).isFIFO()).toBe(true);
      await expect(runCli([ 'create', asset('writer.nt'), '-o', pipe, '--ranks' ])).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining(`--index and --ranks can not be written for ${pipe}, which is not a regular file`),
      });
    });

    it('writes to the targets of symbolic links', async() => {
      const target = join(directory, 'target.hdt');
      await writeFile(target, 'old');
      const link = join(directory, 'link.hdt');
      await symlink(target, link);
      await expect(runCli([ 'create', asset('writer.nt'), '-o', link ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      expect((await lstat(link)).isSymbolicLink()).toBe(true);
      await expect(dump(target)).resolves.toEqual(await dump(asset('writer.hdt')));
      await expect(runCli([ 'create', asset('writer.nt'), '-o', join(target, 'nested.hdt') ])).resolves.toMatchObject({
        code: 1,
        stderr: expect.stringContaining('ENOTDIR'),
      });
    });

    it('writes to standard output', async() => {
      const result = await runCli([ 'create', asset('edge.nt'), '-o', '-', '--base-iri', 'http://ex.org/dataset' ]);
      expect(result.code).toBe(0);
      const output = join(directory, 'out.hdt');
      await writeFile(output, result.bytes);
      await expect(dump(output)).resolves.toHaveLength(11);
      await expect(runCli([ 'info', output, '--header' ])).resolves.toMatchObject({
        stdout: expect.stringContaining('<http://ex.org/dataset>'),
      });
    });

    it('reads other formats with rdf-parse', async() => {
      await writeFile(join(directory, 'data.ttl'), TURTLE);
      const output = join(directory, 'out.hdt');
      await expect(runCli([ 'create', join(directory, 'data.ttl'), '-o', output ])).resolves.toMatchObject({ code: 0 });
      await expect(dump(output)).resolves.toEqual([
        '<http://ex.org/a> <http://ex.org/p> "c"@en .',
        '<http://ex.org/a> <http://ex.org/p> <http://ex.org/b> .',
        `<http://ex.org/a> <http://ex.org/q> <file://${directory}/relative> .`,
      ]);
      await expect(runCli([ 'create', '-', '--format', 'turtle', '--base-iri', 'http://base.org/', '-o', output ], TURTLE))
        .resolves.toMatchObject({ code: 0 });
      await expect(dump(output)).resolves.toContain('<http://ex.org/a> <http://ex.org/q> <http://base.org/relative> .');
      await expect(runCli([ 'create', '-', '--format', 'text/turtle', '-o', output ], TURTLE))
        .resolves.toMatchObject({ code: 0 });
      await expect(dump(output)).resolves.toContain(`<http://ex.org/a> <http://ex.org/q> <file://${process.cwd()}/relative> .`);
      await expect(runCli([ 'create', '-', '--format', 'nquads', '-o', output ], '<a> <b> <c> <d> .\n'))
        .resolves.toMatchObject({ code: 0 });
    });

    it('reports when rdf-parse is not installed', async() => {
      jest.spyOn(rdfParse, 'loadRdfParser').mockReturnValue(undefined);
      await expect(runCli([ 'create', join(directory, 'missing.ttl'), '-o', join(directory, 'out.hdt') ]))
        .resolves.toMatchObject({
          code: 1,
          stderr: expect.stringContaining(`Reading ${join(directory, 'missing.ttl')} needs rdf-parse`),
        });
    });

    it('reports errors of inputs without leaving files', async() => {
      const output = join(directory, 'out.hdt');
      await writeFile(join(directory, 'bad.ttl'), 'ex:a ex:b ex:c .');
      await expect(runCli([ 'create', join(directory, 'bad.ttl'), '-o', output ])).resolves.toMatchObject({
        code: 1,
        stderr: `hdt-js: ${join(directory, 'bad.ttl')}: Undefined prefix "ex:" on line 1.\n`,
      });
      await expect(runCli([ 'create', '-', '-o', output ], '<a> <b> .\n')).resolves.toMatchObject({
        code: 1,
        stderr: 'hdt-js: standard input, line 1: Expected the object\n',
      });
      await expect(runCli([ 'create', join(directory, 'missing.nt.gz'), '-o', output ])).resolves.toMatchObject({
        code: 1,
        stderr: expect.stringContaining('ENOENT'),
      });
      await expect(readFile(output)).rejects.toThrow('ENOENT');
    });

    it('reads inputs in parallel threads', async() => {
      const inputs = [ 'create', asset('edge.nt'), asset('writer.nt'), '-o' ];
      const output = join(directory, 'out.hdt');
      await expect(runCli([ ...inputs, output, '--threads', '2' ])).resolves.toMatchObject({ code: 0, stderr: '' });
      const single = join(directory, 'single.hdt');
      await expect(runCli([ ...inputs, single, '--threads', '1' ])).resolves.toMatchObject({ code: 0, stderr: '' });
      const triples = await dump(output);
      expect(triples).toEqual(await dump(single));
      expect(triples).toEqual(expect.arrayContaining(await dump(asset('writer.hdt'))));
      // Errors of workers leave no files
      await writeFile(join(directory, 'bad.nt'), '<a> <b> .\n');
      const failed = join(directory, 'failed.hdt');
      await expect(runCli([ 'create', asset('edge.nt'), join(directory, 'bad.nt'), '-o', failed, '--threads', '2' ]))
        .resolves.toMatchObject({ code: 1, stderr: `hdt-js: ${join(directory, 'bad.nt')}, line 1: Expected the object\n` });
      await expect(readdir(directory).then(names => names.sort())).resolves
        .toEqual([ 'bad.nt', 'out.hdt', 'single.hdt' ]);
    });

    it('uses at most as many threads as the CPU limit of a container by default', async() => {
      const serialize = jest.spyOn(parallel, 'serializeInputs');
      const limit = jest.spyOn(cpuLimit, 'cgroupCpuLimit').mockReturnValue(1);
      const output = join(directory, 'out.hdt');
      const args = [ 'create', asset('edge.nt'), '-o', output ];
      await expect(runCli(args)).resolves.toMatchObject({ code: 0, stderr: '' });
      expect(serialize).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), expect.objectContaining({
        threads: 1,
      }));
      limit.mockReturnValue(undefined);
      await expect(runCli(args)).resolves.toMatchObject({ code: 0, stderr: '' });
      expect(serialize).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), expect.objectContaining({
        threads: Math.min(availableParallelism(), 8),
      }));
    });

    it('rejects invalid arguments', async() => {
      await expect(runCli([ 'create', asset('edge.nt'), '-o', '-', '--threads', '0' ])).resolves.toMatchObject({
        code: 2,
        stderr: 'hdt-js: --threads must be at least 1\nRun hdt-js create --help for help.\n',
      });
      await expect(runCli([ 'create', asset('edge.nt'), '-o', '-', '--threads', 'all' ])).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining('--threads must be a non-negative integer, not all'),
      });
      await expect(runCli([ 'create', asset('edge.nt') ])).resolves.toMatchObject({
        code: 2,
        stderr: 'hdt-js: --output is required\nRun hdt-js create --help for help.\n',
      });
      await expect(runCli([ 'create', asset('edge.nt'), '-o', '-', '--index' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'create', '-', '-', '-o', '-' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'create', '-', '--format', 'unknown', '-o', '-' ])).resolves.toMatchObject({
        code: 2,
        stderr: expect.stringContaining('Unknown format unknown'),
      });
      await expect(runCli([ 'create', '-o', '-' ])).resolves.toMatchObject({ code: 2 });
    });
  });

  describe('cat', () => {
    it('merges HDT files, URLs, and datasets', async() => {
      const [ url, stop ] = await serve(join(__dirname, '..', 'assets'));
      try {
        const dataset = join(directory, 'dataset');
        await expect(runCli([ 'dataset', 'create', dataset, asset('single.nt') ])).resolves.toMatchObject({ code: 0 });
        const output = join(directory, 'merged.hdt');
        await expect(runCli([ 'cat', asset('edge.hdt'), `${url}/writer.hdt`, dataset, '-o', output ]))
          .resolves.toMatchObject({ code: 0, stderr: '' });
        // Merging keeps the strings of terms, such as both "x" and "x"^^xsd:string of edge.hdt of hdt-cpp
        await expect(dump(output)).resolves.toEqual([
          ...await dump(asset('edge.hdt')),
          ...await dump(asset('writer.hdt')),
          ...await dump(asset('single.hdt')),
        ].sort());
      } finally {
        await stop();
      }
    });

    it('does not read the counts files of HDT files', async() => {
      const input = join(directory, 'edge.hdt');
      await writeFile(input, await readFile(asset('edge.hdt')));
      await writeFile(`${input}.counts`, 'corrupt');
      const output = join(directory, 'out.hdt');
      await expect(runCli([ 'create', input, '-o', output ])).resolves.toMatchObject({ code: 0, stderr: '' });
      await expect(runCli([ 'cat', input, '-o', output ])).resolves.toMatchObject({ code: 0, stderr: '' });
      await expect(dump(output)).resolves.toEqual(await dump(asset('edge.hdt')));
    });

    it('deletes and inserts triples', async() => {
      await writeFile(join(directory, 'delete.nt'), '<http://ex.org/s1> <http://ex.org/p1> <http://ex.org/o1> .\n');
      const output = join(directory, 'out.hdt');
      await expect(runCli([
        'cat',
        asset('edge.hdt'),
        '--delete',
        join(directory, 'delete.nt'),
        '--delete',
        asset('single.hdt'),
        '--insert',
        '-',
        '-o',
        output,
        '--index',
      ], '<http://ex.org/new> <http://ex.org/p> "n" .\n')).resolves.toMatchObject({ code: 0, stderr: '' });
      const triples = await dump(output);
      expect(triples).toContain('<http://ex.org/new> <http://ex.org/p> "n" .');
      expect(triples).not.toContain('<http://ex.org/s1> <http://ex.org/p1> <http://ex.org/o1> .');
      expect(triples).toHaveLength(12);
    });

    it('writes to standard output', async() => {
      const result = await runCli([ 'cat', asset('edge.hdt'), '-o', '-' ]);
      expect(result.code).toBe(0);
      const output = join(directory, 'out.hdt');
      await writeFile(output, result.bytes);
      await expect(dump(output)).resolves.toEqual(await dump(asset('edge.hdt')));
    });

    it('rejects invalid arguments', async() => {
      await expect(runCli([ 'cat', '-o', '-' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'cat', asset('edge.hdt'), '--delete', '-', '--insert', '-', '-o', '-' ]))
        .resolves.toMatchObject({ code: 2, stderr: expect.stringContaining('Standard input can only be read once') });
      await expect(runCli([ 'cat', join(directory, 'missing.hdt'), '-o', '-' ])).resolves.toMatchObject({ code: 1 });
    });
  });

  describe('inputs', () => {
    it('get media types of formats', () => {
      expect(formatToContentType('create', 'Turtle')).toBe('text/turtle');
      expect(formatToContentType('create', 'text/n3')).toBe('text/n3');
    });

    it('read nothing without inputs', async() => {
      const quads = [];
      for await (const quad of readInputs([], { command: 'create', stdin: process.stdin })) {
        quads.push(quad);
      }
      expect(quads).toEqual([]);
      const batches = [];
      for await (const batch of readInputStrings([], { command: 'create', stdin: process.stdin })) {
        batches.push(batch);
      }
      expect(batches).toEqual([]);
    });

    it('collect quads into batches', async() => {
      const DF = new DataFactory();
      const quads = [ 'a', 'b', 'c', 'd' ]
        .map(value => DF.quad(DF.namedNode(value), DF.namedNode('p'), DF.literal(value)));
      async function batches(count: number): Promise<RDF.Quad[][]> {
        const result: RDF.Quad[][] = [];
        for await (const batch of batchQuads((async function* () {
          yield* quads.slice(0, count);
        })(), 2)) {
          result.push(batch);
        }
        return result;
      }
      await expect(batches(3)).resolves.toEqual([ quads.slice(0, 2), quads.slice(2, 3) ]);
      await expect(batches(4)).resolves.toEqual([ quads.slice(0, 2), quads.slice(2, 4) ]);
      await expect(batches(0)).resolves.toEqual([]);
    });

    it('load rdf-parse if it is installed', () => {
      expect(loadRdfParser()).toBeDefined();
      expect(loadRdfParser('rdf-parse-that-does-not-exist')).toBeUndefined();
    });
  });
});
