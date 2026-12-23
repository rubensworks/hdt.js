import { Writable } from 'node:stream';
import { describeOptions, parseCommandArgs, parseCount, parseSize } from '../../lib/cli/args';
import type { ICommand } from '../../lib/cli/command';
import { expectArguments, requireOption } from '../../lib/cli/command';
import { CliError, UsageError } from '../../lib/cli/errors';
import { Output } from '../../lib/cli/Output';
import { collector } from './util';

describe('parseCommandArgs', () => {
  it('passes options in kebab case, and returns them in camel case', () => {
    expect(parseCommandArgs('test', [ 'a', '--memory-budget', '1G', '-h', 'b' ], {
      memoryBudget: { type: 'string', value: 'size', description: 'Memory' },
    })).toEqual({ values: { memoryBudget: '1G', help: true }, positionals: [ 'a', 'b' ]});
  });

  it('passes repeated and short options', () => {
    expect(parseCommandArgs('test', [ '--insert', 'a', '-o', 'b', '--insert', 'c', '--json' ], {
      insert: { type: 'string', value: 'input', multiple: true, description: 'Insert' },
      output: { type: 'string', short: 'o', value: 'file', description: 'Output' },
      json: { type: 'boolean', description: 'JSON' },
    })).toEqual({ values: { insert: [ 'a', 'c' ], output: 'b', json: true }, positionals: []});
  });

  it('throws usage errors for unknown options', () => {
    expect(() => parseCommandArgs('test', [ '--unknown' ], {})).toThrow(UsageError);
  });
});

describe('describeOptions', () => {
  it('describes options in kebab case, with their short names and values', () => {
    expect(describeOptions({
      output: { type: 'string', short: 'o', value: 'file', description: 'The output' },
      baseIri: { type: 'string', value: 'iri', description: 'The base' },
      index: { type: 'boolean', description: 'The index' },
    })).toEqual([
      [ '-o, --output <file>', 'The output' ],
      [ '--base-iri <iri>', 'The base' ],
      [ '--index', 'The index' ],
    ]);
  });
});

describe('parseCount', () => {
  it('parses non-negative integers', () => {
    expect(parseCount('test', 'limit', undefined)).toBeUndefined();
    expect(parseCount('test', 'limit', '0')).toBe(0);
    expect(parseCount('test', 'limit', '12')).toBe(12);
    expect(() => parseCount('test', 'limit', '-1')).toThrow('--limit must be a non-negative integer, not -1');
    expect(() => parseCount('test', 'limit', '1.5')).toThrow(UsageError);
  });
});

describe('parseSize', () => {
  it('parses numbers of bytes with units', () => {
    expect(parseSize('test', 'size', undefined)).toBeUndefined();
    expect(parseSize('test', 'size', '100')).toBe(100);
    expect(parseSize('test', 'size', '1k')).toBe(1024);
    expect(parseSize('test', 'size', '1.5M')).toBe(1.5 * 2 ** 20);
    expect(parseSize('test', 'size', '2GiB')).toBe(2 * 2 ** 30);
    expect(parseSize('test', 'size', '1TB')).toBe(2 ** 40);
    expect(() => parseSize('test', 'size', 'lots')).toThrow('--size must be a number of bytes');
  });
});

describe('expectArguments and requireOption', () => {
  const command = <ICommand> <unknown> { name: 'test', arguments: '<a> [b] [options]' };

  it('check the number of arguments', () => {
    expect(() => expectArguments(command, [ 'a' ], 1, 2)).not.toThrow();
    expect(() => expectArguments(command, [], 1, 2)).toThrow('Expected <a> [b]');
    expect(() => expectArguments(command, [ 'a', 'b', 'c' ], 1, 2)).toThrow('Unexpected argument c');
    expect(() => expectArguments(command, [ 'a', 'b' ], 1)).toThrow('Unexpected argument b');
  });

  it('require options', () => {
    expect(requireOption(command, { output: 'x' }, 'output')).toBe('x');
    expect(() => requireOption(command, {}, 'output')).toThrow('--output is required');
  });
});

describe('errors', () => {
  it('have exit codes', () => {
    expect(new CliError('a').exitCode).toBe(1);
    expect(new CliError('a', 3).exitCode).toBe(3);
    expect(new UsageError('a', 'info')).toMatchObject({ exitCode: 2, command: 'info' });
  });
});

describe('Output', () => {
  it('writes text and bytes in order', async() => {
    const { stream, chunks } = collector();
    const output = new Output(stream);
    expect(output.append('a')).toBe(false);
    expect(output.append('b'.repeat(70_000))).toBe(true);
    await output.writeBytes(new Uint8Array([ 99 ]));
    await output.write('d');
    await output.flush();
    expect(Buffer.concat(chunks).toString()).toBe(`a${'b'.repeat(70_000)}cd`);
    expect(output.closed).toBe(false);
  });

  it('waits until a full stream drains', async() => {
    const written: string[] = [];
    const stream = new Writable({
      highWaterMark: 1,
      write(chunk: Buffer, encoding, callback) {
        written.push(chunk.toString());
        setTimeout(callback, 5);
      },
    });
    const output = new Output(stream);
    await output.write('a');
    expect(written).toEqual([ 'a' ]);
    await output.write('b');
    expect(written).toEqual([ 'a', 'b' ]);
  });

  it('stops writing once the reader closes the stream', async() => {
    let writes = 0;
    const stream = new Writable({
      highWaterMark: 1,
      write(chunk: Buffer, encoding, callback) {
        writes++;
        callback(Object.assign(new Error('closed'), { code: 'EPIPE' }));
      },
    });
    const output = new Output(stream);
    await output.write('a');
    expect(output.closed).toBe(true);
    await output.write('b');
    expect(writes).toBe(1);
  });

  it('throws errors of the stream', async() => {
    const stream = new Writable({
      highWaterMark: 1,
      write(chunk: Buffer, encoding, callback) {
        callback(new Error('disk full'));
      },
    });
    const output = new Output(stream);
    await expect(output.write('a')).rejects.toThrow('disk full');
    await expect(output.write('b')).rejects.toThrow('disk full');
  });

  it('continues once a full stream closes', async() => {
    const stream = new Writable({
      highWaterMark: 1,
      write() {
        // Never completes
      },
    });
    const output = new Output(stream);
    const writing = output.write('a');
    stream.destroy();
    await expect(writing).resolves.toBeUndefined();
  });
});
