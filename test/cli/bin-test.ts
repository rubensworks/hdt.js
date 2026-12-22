import { runProcess } from '../../lib/cli/run';

type IRunModule = typeof import('../../lib/cli/run');

jest.mock<IRunModule>('../../lib/cli/run', () => (<IRunModule> <unknown> { runProcess: jest.fn() }));

describe('bin/hdt-js', () => {
  afterEach(() => {
    process.exitCode = undefined;
  });

  it('runs the command line interface', async() => {
    jest.mocked(runProcess).mockResolvedValue();
    jest.isolateModules(() => {
      require('../../bin/hdt-js');
    });
    await new Promise(setImmediate);
    expect(runProcess).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBeUndefined();
  });

  it('reports unexpected errors', async() => {
    const write = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
    jest.mocked(runProcess).mockRejectedValue(new Error('unexpected'));
    jest.isolateModules(() => {
      require('../../bin/hdt-js');
    });
    await new Promise(setImmediate);
    expect(write).toHaveBeenCalledWith('Error: unexpected\n');
    expect(process.exitCode).toBe(1);
    write.mockRestore();
  });
});
