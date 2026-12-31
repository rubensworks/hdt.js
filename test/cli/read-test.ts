import { copyFile, lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tripleToNTriples } from '../../lib/cli/NTriples';
import { parsePatternTerm } from '../../lib/cli/read';
import { HdtDocument } from '../../lib/HdtDocument';
import { readAsset } from '../util';
import { asset, lines, makePipe, readPipe, runCli, serve, temporaryDirectory } from './util';

const EDGE = asset('edge.hdt');

async function allTriples(name: string): Promise<string[]> {
  const document = await HdtDocument.fromFile(asset(name));
  const triples: string[] = [];
  for await (const quad of document.match()) {
    triples.push(tripleToNTriples(quad).trimEnd());
  }
  await document.close();
  return triples.sort();
}

describe('the command line interface', () => {
  let directory: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
  });

  afterEach(async() => {
    await remove();
  });

  async function copyAssets(...names: string[]): Promise<void> {
    for (const name of names) {
      await copyFile(asset(name), join(directory, name));
    }
  }

  describe('info', () => {
    it('shows the statistics of a file', async() => {
      await expect(runCli([ 'info', EDGE ])).resolves.toEqual(expect.objectContaining({
        code: 0,
        stdout: `Triples:                     12
Subjects:                    4
Predicates:                  3
Objects:                     10
Shared subjects and objects: 3
Size:                        2132 bytes
Index:                       ${EDGE}.index.v1-1
Rank directory:              none
Rank directory of the index: none
Counts:                      none
`,
      }));
    });

    it('shows the statistics of a file without other files', async() => {
      await copyAssets('single.hdt');
      await expect(runCli([ 'info', join(directory, 'single.hdt') ])).resolves.toMatchObject({
        stdout: expect.stringContaining('Index:                       none\n' +
          'Rank directory:              none\nRank directory of the index: none\n'),
      });
    });

    it('shows the statistics of a file as JSON', async() => {
      await copyAssets('edge.hdt');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'ranks', path ])).resolves.toMatchObject({ code: 0 });
      const result = await runCli([ 'info', path, '--json' ]);
      expect(JSON.parse(result.stdout)).toEqual({
        file: path,
        size: 2132,
        triples: 12,
        subjects: 4,
        predicates: 3,
        objects: 10,
        shared: 3,
        index: null,
        ranks: `${path}.ranks`,
        indexRanks: null,
        counts: null,
        header: expect.stringContaining('<http://rdfs.org/ns/void#triples> "12" .'),
      });
    });

    it('shows the given files', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'ranks', path ])).resolves.toMatchObject({ code: 0 });
      await expect(runCli([ 'counts', path ])).resolves.toMatchObject({ code: 0 });
      const result = await runCli([
        'info',
        EDGE,
        '--index',
        `${path}.index.v1-1`,
        '--ranks',
        `${path}.ranks`,
        '--index-ranks',
        `${path}.index.v1-1.ranks`,
        '--counts',
        `${path}.counts`,
        '--json',
      ]);
      expect(JSON.parse(result.stdout)).toMatchObject({
        index: `${path}.index.v1-1`,
        ranks: `${path}.ranks`,
        indexRanks: `${path}.index.v1-1.ranks`,
        counts: `${path}.counts`,
      });
    });

    it('warns about files that are invalid, which are not used', async() => {
      await copyAssets('edge.hdt');
      const path = join(directory, 'edge.hdt');
      await writeFile(`${path}.counts`, 'corrupt');
      await expect(runCli([ 'info', path ])).resolves.toMatchObject({
        code: 0,
        stdout: expect.stringContaining('Triples:                     12\n'),
        stderr: `hdt-js: warning: ${path}: The counts file is invalid, so it is not used (Invalid counts file)\n`,
      });
    });

    it('fails for missing given files and invalid files', async() => {
      await expect(runCli([ 'info', EDGE, '--index', asset('edge.hdt.index.v1-1'), '--ranks', join(directory, 'x') ]))
        .resolves.toMatchObject({ code: 1, stderr: `hdt-js: ${join(directory, 'x')} does not exist\n` });
      await expect(runCli([ 'info', asset('edge.nt'), '--ranks', asset('edge.hdt.index.v1-1') ]))
        .resolves.toMatchObject({ code: 1 });
    });

    it('shows the header of a file', async() => {
      const result = await runCli([ 'info', EDGE, '--header' ]);
      expect(result.code).toBe(0);
      expect(result.stdout).toMatch(/^<file:\/\/edge.nt> .* \.\n$/su);
    });

    it('shows the statistics of a file over HTTP', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      await expect(runCli([ 'ranks', join(directory, 'edge.hdt') ])).resolves.toMatchObject({ code: 0 });
      await expect(runCli([ 'counts', join(directory, 'edge.hdt') ])).resolves.toMatchObject({ code: 0 });
      const [ url, stop ] = await serve(directory);
      try {
        const result = await runCli([ 'info', `${url}/edge.hdt`, '--json' ]);
        expect(JSON.parse(result.stdout)).toMatchObject({
          file: `${url}/edge.hdt`,
          triples: 12,
          index: `${url}/edge.hdt.index.v1-1`,
          ranks: `${url}/edge.hdt.ranks`,
          indexRanks: `${url}/edge.hdt.index.v1-1.ranks`,
          counts: `${url}/edge.hdt.counts`,
        });
        await expect(runCli([ 'info', `${url}/single.hdt` ])).resolves.toMatchObject({ code: 1 });
      } finally {
        await stop();
      }
    });

    it('shows the statistics of a file over HTTP with a query string', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      await expect(runCli([ 'ranks', join(directory, 'edge.hdt') ])).resolves.toMatchObject({ code: 0 });
      await expect(runCli([ 'counts', join(directory, 'edge.hdt') ])).resolves.toMatchObject({ code: 0 });
      const [ url, stop ] = await serve(directory);
      try {
        const result = await runCli([ 'info', `${url}/edge.hdt?v=1`, '--json' ]);
        expect(JSON.parse(result.stdout)).toMatchObject({
          file: `${url}/edge.hdt?v=1`,
          triples: 12,
          index: `${url}/edge.hdt.index.v1-1?v=1`,
          ranks: `${url}/edge.hdt.ranks?v=1`,
          indexRanks: `${url}/edge.hdt.index.v1-1.ranks?v=1`,
          counts: `${url}/edge.hdt.counts?v=1`,
        });
      } finally {
        await stop();
      }
    });

    it('shows the statistics of a file over HTTP without other files', async() => {
      await copyAssets('single.hdt');
      const [ url, stop ] = await serve(directory);
      try {
        const result = await runCli([ 'info', `${url}/single.hdt`, '--json' ]);
        expect(JSON.parse(result.stdout)).toMatchObject({ index: null, ranks: null, indexRanks: null, counts: null });
      } finally {
        await stop();
      }
    });
  });

  describe('search', () => {
    it('prints all triples without pattern', async() => {
      const result = await runCli([ 'search', EDGE ]);
      expect(result.code).toBe(0);
      expect(lines(result.stdout)).toEqual(await allTriples('edge.hdt'));
    });

    it('prints the triples of a pattern', async() => {
      const result = await runCli([ 'search', EDGE, '?', '<http://ex.org/p1>', '<http://ex.org/s1>' ]);
      expect(result.stdout).toBe('_:b1 <http://ex.org/p1> <http://ex.org/s1> .\n');
      await expect(runCli([ 'search', EDGE, '', '', '"plain"' ])).resolves.toMatchObject({
        stdout: '<http://ex.org/s1> <http://ex.org/p1> "plain" .\n',
      });
    });

    it('matches equal terms for repeated variables', async() => {
      await expect(runCli([ 'search', EDGE, '?x', '?p', '?x' ])).resolves.toMatchObject({
        stdout: '<http://ex.org/o1> <http://ex.org/p1> <http://ex.org/o1> .\n',
      });
    });

    it('applies offsets and limits', async() => {
      const all = (await runCli([ 'search', EDGE ])).stdout.split('\n');
      await expect(runCli([ 'search', EDGE, '--offset', '2', '--limit', '3' ])).resolves.toMatchObject({
        stdout: `${all.slice(2, 5).join('\n')}\n`,
      });
    });

    it('counts triples exactly', async() => {
      await expect(runCli([ 'search', EDGE, '--count' ])).resolves.toMatchObject({ stdout: '12\n' });
      await expect(runCli([ 'search', EDGE, '?x', '?p', '?x', '--count' ])).resolves.toMatchObject({ stdout: '1\n' });
      await expect(runCli([ 'search', EDGE, '--count', '--offset', '10', '--limit', '5' ]))
        .resolves.toMatchObject({ stdout: '2\n' });
      await expect(runCli([ 'search', EDGE, '--count', '--offset', '20' ])).resolves.toMatchObject({ stdout: '0\n' });
      await expect(runCli([ 'search', EDGE, '--count', '--limit', '5' ])).resolves.toMatchObject({ stdout: '5\n' });
    });

    it('rejects invalid patterns and options', async() => {
      await expect(runCli([ 'search', EDGE, 'http://ex.org/s1' ])).resolves.toMatchObject({
        code: 2,
        stderr: 'hdt-js: Invalid term http://ex.org/s1: Expected the term\nRun hdt-js search --help for help.\n',
      });
      await expect(runCli([ 'search', EDGE, '?a b' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'search', EDGE, '?', '?', '?', '?' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'search', EDGE, '--limit', 'x' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'search' ])).resolves.toMatchObject({ code: 2 });
    });

    it('parses pattern terms', () => {
      expect(parsePatternTerm('search', undefined)).toBeUndefined();
      expect(parsePatternTerm('search', '?')).toBeUndefined();
      expect(parsePatternTerm('search', '?x')).toMatchObject({ termType: 'Variable', value: 'x' });
      expect(parsePatternTerm('search', '_:b')).toMatchObject({ termType: 'BlankNode', value: 'b' });
    });

    it('fails for missing files', async() => {
      const result = await runCli([ 'search', join(directory, 'missing.hdt') ]);
      expect(result.code).toBe(1);
      expect(result.stderr).toMatch(/^hdt-js: ENOENT/u);
    });
  });

  describe('dump', () => {
    it.each([ 'writer', 'synthetic' ])('prints all triples of %s', async(name) => {
      const result = await runCli([ 'dump', asset(`${name}.hdt`) ]);
      expect(result.code).toBe(0);
      expect(lines(result.stdout)).toEqual(await allTriples(`${name}.hdt`));
    });

    it('requires one source', async() => {
      await expect(runCli([ 'dump' ])).resolves.toMatchObject({ code: 2 });
      await expect(runCli([ 'dump', 'a', 'b' ])).resolves.toMatchObject({ code: 2 });
    });
  });

  describe('index', () => {
    it('writes the index next to a file, identical to hdt-cpp', async() => {
      await copyAssets('synthetic.hdt');
      const path = join(directory, 'synthetic.hdt');
      await expect(runCli([ 'index', path, '--memory-budget', '64M' ])).resolves.toMatchObject({ code: 0 });
      expect(new Uint8Array(await readFile(`${path}.index.v1-1`))).toEqual(readAsset('synthetic.hdt.index.v1-1'));
      const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
      expect(new Uint8Array(await readFile(`${path}.counts`))).toEqual(await document.serializeCounts());
    });

    it('writes the index to files that are not regular, such as named pipes, without replacing them', async() => {
      await copyAssets('synthetic.hdt');
      const pipe = join(directory, 'index.pipe');
      makePipe(pipe);
      const written = readPipe(pipe);
      await expect(runCli([ 'index', join(directory, 'synthetic.hdt'), '-o', pipe ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      expect(new Uint8Array(await written)).toEqual(readAsset('synthetic.hdt.index.v1-1'));
      expect((await lstat(pipe)).isFIFO()).toBe(true);
    });

    it('writes the index of a URL to the given file', async() => {
      await copyAssets('synthetic.hdt');
      const [ url, stop ] = await serve(directory);
      try {
        const output = join(directory, 'remote.index');
        await expect(runCli([ 'index', `${url}/synthetic.hdt`, '-o', output ])).resolves.toMatchObject({ code: 0 });
        expect(new Uint8Array(await readFile(output))).toEqual(readAsset('synthetic.hdt.index.v1-1'));
        // The counts file is only written for URLs if it is given
        await expect(lstat(join(directory, 'synthetic.hdt.counts'))).rejects.toThrow('ENOENT');
        const counts = join(directory, 'remote.counts');
        await expect(runCli([ 'index', `${url}/synthetic.hdt`, '-o', output, '--counts-output', counts ]))
          .resolves.toMatchObject({ code: 0 });
        const document = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
        expect(new Uint8Array(await readFile(counts))).toEqual(await document.serializeCounts());
        await expect(runCli([ 'index', `${url}/synthetic.hdt` ])).resolves.toMatchObject({
          code: 2,
          stderr: expect.stringContaining('--output is required for URLs'),
        });
      } finally {
        await stop();
      }
    });
  });

  describe('counts', () => {
    it('writes the counts file next to a file, from its index', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'counts', path ])).resolves.toMatchObject({ code: 0, stderr: '' });
      const expected = await (await HdtDocument.fromBuffer(readAsset('edge.hdt'))).serializeCounts();
      expect(new Uint8Array(await readFile(`${path}.counts`))).toEqual(expected);
      // An existing counts file is counted again
      await copyFile(asset('single.hdt'), `${path}.counts`);
      await expect(runCli([ 'counts', path ])).resolves.toMatchObject({ code: 0, stderr: '' });
      expect(new Uint8Array(await readFile(`${path}.counts`))).toEqual(expected);
    });

    it('writes the counts file of a URL to the given file', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const [ url, stop ] = await serve(directory);
      try {
        const output = join(directory, 'remote.counts');
        await expect(runCli([ 'counts', `${url}/edge.hdt`, '-o', output ])).resolves.toMatchObject({ code: 0 });
        expect(new Uint8Array(await readFile(output)))
          .toEqual(await (await HdtDocument.fromBuffer(readAsset('edge.hdt'))).serializeCounts());
        await expect(runCli([ 'counts', `${url}/edge.hdt` ])).resolves.toMatchObject({
          code: 2,
          stderr: expect.stringContaining('--output is required for URLs'),
        });
      } finally {
        await stop();
      }
    });

    it('fails for files without index', async() => {
      await copyAssets('edge.hdt');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'counts', path ])).resolves.toMatchObject({
        code: 1,
        stderr: `hdt-js: ${path} has no index, which can be written with the index command\n`,
      });
      await expect(lstat(`${path}.counts`)).rejects.toThrow('ENOENT');
    });
  });

  describe('ranks', () => {
    it('writes the rank directories next to a file and its index', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'ranks', path ])).resolves.toMatchObject({ code: 0, stderr: '' });
      const document = await HdtDocument.fromFile(path);
      expect(new Uint8Array(await readFile(`${path}.ranks`))).toEqual(await document.serializeRanks());
      expect(new Uint8Array(await readFile(`${path}.index.v1-1.ranks`))).toEqual(await document.serializeIndexRanks());
      await document.close();
    });

    it('writes rank directories to files that are not regular without replacing them', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const path = join(directory, 'edge.hdt');
      const pipes = [ join(directory, 'ranks.pipe'), join(directory, 'index-ranks.pipe') ];
      const written = pipes.map((pipe) => {
        makePipe(pipe);
        return readPipe(pipe);
      });
      await expect(runCli([ 'ranks', path, '-o', pipes[0], '--index-output', pipes[1] ]))
        .resolves.toMatchObject({ code: 0, stderr: '' });
      const document = await HdtDocument.fromFile(path);
      expect(new Uint8Array(await written[0])).toEqual(await document.serializeRanks());
      expect(new Uint8Array(await written[1])).toEqual(await document.serializeIndexRanks());
      await document.close();
      for (const pipe of pipes) {
        expect((await lstat(pipe)).isFIFO()).toBe(true);
      }
    });

    it('writes only the rank directory of a file without index', async() => {
      await copyAssets('edge.hdt');
      const path = join(directory, 'edge.hdt');
      await expect(runCli([ 'ranks', path ])).resolves.toMatchObject({
        code: 0,
        stderr: 'No index was found, so only the rank directory of the HDT file was written\n',
      });
    });

    it('writes the rank directories of a URL to the current directory or the given files', async() => {
      await copyAssets('edge.hdt', 'edge.hdt.index.v1-1');
      const document = await HdtDocument.fromFile(join(directory, 'edge.hdt'));
      const expectedRanks = Buffer.from(await document.serializeRanks());
      const expectedIndexRanks = Buffer.from(await document.serializeIndexRanks());
      await document.close();
      await mkdir(join(directory, 'out'));
      const [ url, stop ] = await serve(directory);
      const cwd = process.cwd();
      try {
        process.chdir(join(directory, 'out'));
        await expect(runCli([ 'ranks', `${url}/edge.hdt` ])).resolves.toMatchObject({ code: 0, stderr: '' });
        await expect(readFile('edge.hdt.ranks')).resolves.toEqual(expectedRanks);
        await expect(readFile('edge.hdt.index.v1-1.ranks')).resolves.toEqual(expectedIndexRanks);
        await expect(runCli([ 'ranks', `${url}/edge.hdt`, '-o', 'a.ranks', '--index-output', 'b.ranks' ]))
          .resolves.toMatchObject({ code: 0 });
        await expect(readFile('a.ranks')).resolves.toEqual(expectedRanks);
        await expect(readFile('b.ranks')).resolves.toEqual(expectedIndexRanks);
        await copyFile('../edge.hdt.index.v1-1', 'local.index');
        await expect(runCli([ 'ranks', `${url}/edge.hdt`, '--index', 'local.index' ]))
          .resolves.toMatchObject({ code: 0, stderr: '' });
        await expect(readFile('local.index.ranks')).resolves.toEqual(expectedIndexRanks);
      } finally {
        process.chdir(cwd);
        await stop();
      }
    });
  });
});
