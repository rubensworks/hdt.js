import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { COMMANDS, run, runProcess } from '../../lib/cli/run';
import { asset, runCli } from './util';

const VERSION = (<{ version: string }> JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')))
  .version;

describe('run', () => {
  it('shows the help without arguments on standard error', async() => {
    const result = await runCli([]);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(/^Usage: hdt-js <command> \[options\]\n/u);
    for (const command of COMMANDS) {
      expect(result.stderr).toContain(`  ${command.name} `);
    }
  });

  it.each([[ 'help' ], [ '--help' ], [ '-h' ]])('shows the help for %s', async(arg) => {
    await expect(runCli([ arg ])).resolves.toMatchObject({
      code: 0,
      stdout: expect.stringMatching(/^Usage: hdt-js <command>/u),
    });
  });

  it.each([[ '--version' ], [ '-v' ]])('shows the version for %s', async(arg) => {
    await expect(runCli([ arg ])).resolves.toEqual(expect.objectContaining({ code: 0, stdout: `${VERSION}\n` }));
  });

  it.each(COMMANDS.map(command => [ command.name ]))('shows the help of %s', async(name) => {
    const expected = expect.stringMatching(new RegExp(`^Usage: hdt-js ${name} .*\n {2}-h, --help {2,}Show this help\n$`, 'su'));
    await expect(runCli([ ...name.split(' '), '--help' ])).resolves.toMatchObject({ code: 0, stdout: expected });
    await expect(runCli([ 'help', ...name.split(' ') ])).resolves.toMatchObject({ code: 0, stdout: expected });
    await expect(runCli(name.split(' '))).resolves.toMatchObject({ code: 2, stdout: '', stderr: expected });
  });

  it('rejects unknown commands', async() => {
    await expect(runCli([ 'unknown' ])).resolves.toMatchObject({
      code: 2,
      stderr: 'hdt-js: Unknown command unknown\nRun hdt-js --help for help.\n',
    });
    await expect(runCli([ 'dataset' ])).resolves.toMatchObject({
      code: 2,
      stdout: '',
      stderr: expect.stringMatching(/^Usage: hdt-js <command> \[options\]\n/u),
    });
    await expect(runCli([ 'help', 'dataset' ])).resolves.toMatchObject({
      code: 2,
      stderr: expect.stringContaining('Expected a dataset command'),
    });
    await expect(runCli([ 'dataset', 'unknown' ])).resolves.toMatchObject({
      code: 2,
      stderr: expect.stringContaining('Unknown command dataset unknown'),
    });
    await expect(runCli([ 'help', 'unknown' ])).resolves.toMatchObject({ code: 2 });
  });

  it('rejects unknown options', async() => {
    await expect(runCli([ 'info', asset('edge.hdt'), '--unknown' ])).resolves.toMatchObject({
      code: 2,
      stderr: expect.stringMatching(/^hdt-js: Unknown option '--unknown'.*\nRun hdt-js info --help for help\.\n$/su),
    });
  });

  it('stops quietly once the reader closes the output', async() => {
    let writes = 0;
    const stdout = new Writable({
      write(chunk: Buffer, encoding, callback) {
        writes++;
        callback(Object.assign(new Error('closed'), { code: 'EPIPE' }));
      },
    });
    const stderr = new Writable({
      write(chunk: Buffer, encoding, callback) {
        callback(new Error(`Unexpected error output ${chunk.toString()}`));
      },
    });
    // More than the buffer of 64 KiB, so that it is written before the end
    await expect(run([ 'dump', asset('synthetic.hdt') ], { stdin: process.stdin, stdout, stderr })).resolves.toBe(0);
    expect(writes).toBe(1);
  });

  it('runs with the arguments and streams of the process', async() => {
    const argv = process.argv;
    const write = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      process.argv = [ 'node', 'hdt-js', '--version' ];
      await runProcess();
      expect(process.exitCode).toBe(0);
      expect(write).toHaveBeenCalledWith(`${VERSION}\n`);
    } finally {
      process.argv = argv;
      process.exitCode = undefined;
      write.mockRestore();
    }
  });
});
