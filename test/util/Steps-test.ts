import type { ItemSteps, Steps } from '../../lib/util/Steps';
import { noSteps, runItemStepsSynchronously, runSteps, runStepsSynchronously } from '../../lib/util/Steps';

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

  it('runs steps synchronously if nothing must be loaded', () => {
    // eslint-disable-next-line require-yield
    function* loaded(): Steps<number> {
      return 1;
    }
    expect(runStepsSynchronously(loaded())).toBe(1);
    expect(() => runStepsSynchronously(loading())).toThrow('Data could not be loaded synchronously');
  });

  it('collects items synchronously if nothing must be loaded', () => {
    expect(runItemStepsSynchronously(noSteps())).toEqual([]);
    expect(() => runItemStepsSynchronously(items())).toThrow('Data could not be loaded synchronously');
  });
});
