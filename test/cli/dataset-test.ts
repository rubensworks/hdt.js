import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { asset, lines, runCli, temporaryDirectory } from './util';

describe('the dataset commands', () => {
  let directory: string;
  let dataset: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
    dataset = join(directory, 'dataset');
  });

  afterEach(async() => {
    await remove();
  });

  async function info(): Promise<Record<string, unknown>> {
    const result = await runCli([ 'info', dataset, '--json' ]);
    expect(result.code).toBe(0);
    return JSON.parse(result.stdout);
  }

  it('create, update, query, compact, and clear a dataset', async() => {
    await expect(runCli([ 'dataset', 'create', dataset, asset('writer.nt') ])).resolves.toMatchObject({ code: 0 });
    await expect(info()).resolves.toMatchObject({ dataset, generation: 1, triples: 215 });

    await writeFile(join(directory, 'delete.nt'), '<http://ex.org/s/0> <http://ex.org/p/0> <http://ex.org/o/0> .\n');
    await expect(runCli([
      'dataset',
      'update',
      dataset,
      '--delete',
      join(directory, 'delete.nt'),
      '--insert',
      '-',
    ], '<http://ex.org/new> <http://ex.org/p> "n" .\n')).resolves.toMatchObject({ code: 0, stderr: '' });
    await expect(info()).resolves.toMatchObject({
      generation: 2,
      triples: 215,
      segments: [
        { triples: 215, deleted: 1, index: null },
        { triples: 1, deleted: 0, index: null },
      ],
    });
    await expect(runCli([ 'info', dataset ])).resolves.toMatchObject({
      stdout: expect.stringMatching(new RegExp(`^Generation: 2\nTriples: {4}215\nSegments: {3}2\n${
        ' {2}seg-\\S+: 215 triples, of which 1 deleted\n {2}seg-\\S+: 1 triple\n$'}`, 'u')),
    });

    await expect(runCli([ 'search', dataset, '<http://ex.org/new>' ])).resolves.toMatchObject({
      stdout: '<http://ex.org/new> <http://ex.org/p> "n" .\n',
    });
    const matches = lines((await runCli([ 'search', dataset, '?', '<http://ex.org/p/0>' ])).stdout);
    expect(matches.length).toBeGreaterThan(1);
    await expect(runCli([ 'search', dataset, '?', '<http://ex.org/p/0>', '--count' ]))
      .resolves.toMatchObject({ stdout: `${matches.length}\n` });
    const all = lines((await runCli([ 'dump', dataset ])).stdout);
    expect(all).toHaveLength(215);
    expect(all).not.toContain('<http://ex.org/s/0> <http://ex.org/p/0> <http://ex.org/o/0> .');

    await expect(runCli([ 'dataset', 'compact', dataset ])).resolves.toMatchObject({ code: 0 });
    await expect(info()).resolves
      .toMatchObject({ generation: 3, triples: 215, segments: [{ triples: 215, deleted: 0 }]});
    await expect(runCli([ 'dump', dataset ]).then(result => lines(result.stdout))).resolves.toEqual(all);

    await expect(runCli([ 'dataset', 'clear', dataset ])).resolves.toMatchObject({ code: 0 });
    await expect(info()).resolves.toMatchObject({ triples: 0, segments: []});
  });

  it('slice the triples of several segments', async() => {
    await expect(runCli([ 'dataset', 'create', dataset, asset('edge.nt') ])).resolves.toMatchObject({ code: 0 });
    await expect(runCli([ 'dataset', 'update', dataset, '--insert', asset('single.nt') ]))
      .resolves.toMatchObject({ code: 0 });
    const all = (await runCli([ 'dump', dataset ])).stdout.split('\n').slice(0, -1);
    expect(all).toHaveLength(12);
    for (const [ offset, limit ] of [[ 0, 0 ], [ 0, 1 ], [ 3, 4 ], [ 10, 5 ], [ 11, 1 ], [ 12, 1 ], [ 0, 20 ]]) {
      await expect(runCli([ 'search', dataset, '--offset', `${offset}`, '--limit', `${limit}` ]).then(result => result.stdout))
        .resolves.toBe(all.slice(offset, offset + limit).map(line => `${line}\n`).join(''));
    }
    await expect(runCli([ 'search', dataset, '--offset', '11' ]).then(result => result.stdout))
      .resolves.toBe(`${all[11]}\n`);
  });

  it('import an HDT file with its index', async() => {
    await expect(runCli([ 'dataset', 'import', dataset, asset('edge.hdt') ])).resolves.toMatchObject({ code: 0 });
    await expect(info()).resolves.toMatchObject({
      triples: 12,
      segments: [{ triples: 12, index: expect.stringMatching(/\.hdt\.index\.v1-1$/u) }],
    });
    await expect(runCli([ 'info', dataset ])).resolves
      .toMatchObject({ stdout: expect.stringContaining(', with index\n') });
  });

  it('create an empty dataset', async() => {
    await expect(runCli([ 'dataset', 'create', dataset ])).resolves.toMatchObject({ code: 0 });
    await expect(info()).resolves.toMatchObject({ generation: 1, triples: 0 });
  });

  it('reject invalid arguments', async() => {
    await expect(runCli([ 'dataset', 'update', dataset, '--insert', asset('single.nt') ])).resolves.toMatchObject({
      code: 1,
      stderr: `hdt-js: ${dataset} contains no dataset\n`,
    });
    await expect(runCli([ 'dataset', 'update', dataset ])).resolves.toMatchObject({
      code: 2,
      stderr: expect.stringContaining('Expected --delete or --insert'),
    });
    await expect(runCli([ 'dataset', 'update', dataset, '--delete', '-', '--insert', '-' ])).resolves.toMatchObject({
      code: 2,
      stderr: expect.stringContaining('Standard input can only be read once'),
    });
    await expect(runCli([ 'dataset', 'import', dataset ])).resolves.toMatchObject({ code: 2 });
    await expect(runCli([ 'dataset', 'create', dataset ])).resolves.toMatchObject({ code: 0 });
    await expect(runCli([ 'dataset', 'create', dataset ])).resolves.toMatchObject({
      code: 1,
      stderr: `hdt-js: A dataset already exists in ${dataset}\n`,
    });
    await expect(runCli([ 'info', dataset, '--header' ])).resolves.toMatchObject({ code: 2 });
  });
});
