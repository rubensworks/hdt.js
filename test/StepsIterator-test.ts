import { StepsIterator } from '../lib/StepsIterator';
import type { ItemSteps } from '../lib/util/Steps';

describe('StepsIterator', () => {
  it('produces the items of all steps', async() => {
    function* steps(): ItemSteps<number> {
      yield [ 1, 2 ];
      yield [];
      yield Promise.resolve();
      yield [ 3 ];
    }
    await expect(new StepsIterator(steps()).toArray()).resolves.toEqual([ 1, 2, 3 ]);
  });

  it('emits errors that steps throw', async() => {
    // eslint-disable-next-line require-yield
    function* steps(): ItemSteps<number> {
      throw new Error('fail');
    }
    await expect(new StepsIterator(steps()).toArray()).rejects.toThrow('fail');
  });

  it('emits errors of loading data', async() => {
    function* steps(): ItemSteps<number> {
      yield Promise.reject(new Error('load'));
    }
    await expect(new StepsIterator(steps()).toArray()).rejects.toThrow('load');
  });

  it('finishes steps when destroyed', async() => {
    const finished = jest.fn();
    function* steps(): ItemSteps<number> {
      try {
        yield [ 1 ];
        yield [ 2 ];
      } finally {
        finished();
      }
    }
    const iterator = new StepsIterator(steps());
    expect(iterator.read()).toBe(1);
    iterator.destroy();
    expect(finished).toHaveBeenCalledTimes(1);
    expect(iterator.read()).toBeNull();
  });
});
