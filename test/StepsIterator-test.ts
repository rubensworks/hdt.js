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

  it('waits for other tasks after producing many items', async() => {
    function* steps(): ItemSteps<number> {
      for (let i = 0; i < 3; i++) {
        yield Array.from({ length: 4_096 }, (value, j) => (i * 4_096) + j);
      }
    }
    const iterator = new StepsIterator(steps());
    const items: number[] = [];
    for (let item = iterator.read(); item !== null; item = iterator.read()) {
      items.push(item);
    }
    expect(items).toHaveLength(4_096);
    expect(iterator.readable).toBe(false);
    await new Promise(resolve => setImmediate(resolve));
    expect(iterator.readable).toBe(true);
    await expect(iterator.toArray()).resolves.toEqual(Array.from({ length: 8_192 }, (value, i) => 4_096 + i));
  });

  it('waits with a timer where setImmediate is not available', async() => {
    const { setImmediate } = globalThis;
    function* steps(): ItemSteps<number> {
      yield Array.from({ length: 4_096 }, (value, i) => i);
      yield [ 4_096 ];
    }
    try {
      (<any> globalThis).setImmediate = undefined;
      const iterator = new StepsIterator(steps());
      await expect(iterator.toArray()).resolves.toHaveLength(4_097);
    } finally {
      globalThis.setImmediate = setImmediate;
    }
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
