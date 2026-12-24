/**
 * A synchronous computation that yields promises whenever it needs to wait for data to be loaded,
 * so that no asynchronous overhead is incurred when all data is already loaded.
 */
export type Steps<T> = Generator<Promise<void>, T, undefined>;

/**
 * Run steps to completion, awaiting the promises they yield.
 */
export async function runSteps<T>(steps: Steps<T>): Promise<T> {
  let step = steps.next();
  while (!step.done) {
    try {
      await step.value;
    } catch (error: unknown) {
      // Lets the steps clean up, such as releasing pins
      step = steps.throw(error);
      continue;
    }
    step = steps.next();
  }
  return step.value;
}

/**
 * Run multiple steps together, so that the data they need is loaded in parallel.
 */
export function* allSteps<T>(steps: Steps<T>[]): Steps<T[]> {
  const results: T[] = [];
  let pending: number[] | undefined;
  let loads: Promise<void>[] = [];
  // Array iteration is faster than entries()
  let index = 0;
  for (const generator of steps) {
    const step = generator.next();
    if (step.done) {
      results.push(step.value);
    } else {
      results.push(<T> <unknown> undefined);
      (pending ??= []).push(index);
      loads.push(step.value);
    }
    index++;
  }
  // Without loading, this is as fast as running the steps one by one
  if (!pending) {
    return results;
  }
  try {
    while (pending.length > 0) {
      yield Promise.all(loads).then(() => {});
      const waiting: number[] = [];
      loads = [];
      for (const i of pending) {
        const step = steps[i].next();
        if (step.done) {
          results[i] = step.value;
        } else {
          waiting.push(i);
          loads.push(step.value);
        }
      }
      pending = waiting;
    }
  } finally {
    for (const i of pending) {
      steps[i].return(<T> <unknown> undefined);
    }
  }
  return results;
}

/**
 * Steps that yield arrays of items, or promises when data must be loaded.
 */
export type ItemSteps<T> = Generator<T[] | Promise<void>, void, undefined>;

/**
 * Steps that wait for the given loading, if any.
 */
export function* loadSteps(loading: Promise<void> | undefined): Steps<void> {
  if (loading) {
    yield loading;
  }
}

/**
 * Check that data was loaded synchronously, as sources with `readInto` do.
 */
export function loadedSynchronously(loading: Promise<void> | undefined): void {
  if (loading) {
    throw new Error('Data could not be loaded synchronously');
  }
}

/**
 * Run steps that must not load data asynchronously.
 */
export function runStepsSynchronously<T>(steps: Steps<T>): T {
  const step = steps.next();
  if (!step.done) {
    throw new Error('Data could not be loaded synchronously');
  }
  return step.value;
}

/**
 * The value of a step of data that must not be loaded asynchronously.
 */
export function loaded<T>(step: T | Promise<void>): T {
  if (step instanceof Promise) {
    throw new TypeError('Data could not be loaded synchronously');
  }
  return step;
}

/**
 * Collect the items of steps that must not load data asynchronously.
 */
export function runItemStepsSynchronously<T>(steps: ItemSteps<T>): T[] {
  const items: T[] = [];
  for (const step of steps) {
    if (step instanceof Promise) {
      throw new TypeError('Data could not be loaded synchronously');
    }
    items.push(...step);
  }
  return items;
}

/**
 * Steps that return the given value without loading data.
 */
// eslint-disable-next-line require-yield
export function* valueSteps<T>(value: T): Steps<T> {
  return value;
}

/**
 * Steps that produce nothing.
 */
export function* noSteps<T>(): ItemSteps<T> {
  // Nothing to produce
}
