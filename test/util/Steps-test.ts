import type { ItemSteps, Steps } from '../../lib/util/Steps';
import {
  allSteps,
  noSteps,
  runItemStepsSynchronously,
  runSteps,
  loaded,
  loadedSynchronously,
  runStepsSynchronously,
  valueSteps,
} from '../../lib/util/Steps';

describe('Steps', () => {
  function* loading(): Steps<number> {
    yield Promise.resolve();
    return 1;
  }

  function* items(): ItemSteps<number> {
    yield [ 1 ];
    yield Promise.resolve();
    yield [ 2 ];
  }

  it('runs steps', async() => {
    await expect(runSteps(loading())).resolves.toBe(1);
  });

  it('passes loading errors to steps', async() => {
    function* recovering(): Steps<string> {
      try {
        yield Promise.reject(new Error('load'));
        return 'loaded';
      } catch {
        return 'recovered';
      }
    }
    await expect(runSteps(recovering())).resolves.toBe('recovered');
  });

  it('runs steps synchronously if nothing must be loaded', () => {
    // eslint-disable-next-line require-yield
    function* loaded(): Steps<number> {
      return 1;
    }
    expect(runStepsSynchronously(loaded())).toBe(1);
    expect(() => runStepsSynchronously(loading())).toThrow('Data could not be loaded synchronously');
  });

  it('checks that data was loaded synchronously', () => {
    expect(() => loadedSynchronously(undefined)).not.toThrow();
    expect(() => loadedSynchronously(Promise.resolve())).toThrow('Data could not be loaded synchronously');
  });

  it('collects items synchronously if nothing must be loaded', () => {
    expect(runItemStepsSynchronously(noSteps())).toEqual([]);
    expect(loaded([ 1 ])).toEqual([ 1 ]);
    expect(() => loaded(Promise.resolve())).toThrow('Data could not be loaded synchronously');
    expect(() => runItemStepsSynchronously(items())).toThrow('Data could not be loaded synchronously');
  });

  it('runs multiple steps together', async() => {
    const order: string[] = [];
    function* twice(name: string): Steps<string> {
      order.push(`${name}1`);
      yield Promise.resolve();
      order.push(`${name}2`);
      yield Promise.resolve();
      return name;
    }
    await expect(runSteps(allSteps([ twice('a'), valueSteps('b'), twice('c') ]))).resolves.toEqual([ 'a', 'b', 'c' ]);
    expect(order).toEqual([ 'a1', 'c1', 'a2', 'c2' ]);
    expect(runStepsSynchronously(allSteps([ valueSteps(1), valueSteps(2) ]))).toEqual([ 1, 2 ]);
  });

  it('finishes other steps if one fails', async() => {
    const finished = jest.fn();
    function* waiting(): Steps<number> {
      try {
        yield Promise.resolve();
        yield Promise.resolve();
        return 1;
      } finally {
        finished();
      }
    }
    function* failing(): Steps<number> {
      yield Promise.reject(new Error('load'));
      return 2;
    }
    await expect(runSteps(allSteps([ waiting(), failing() ]))).rejects.toThrow('load');
    expect(finished).toHaveBeenCalledTimes(1);
  });
});
