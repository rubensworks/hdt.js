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
    await step.value;
    step = steps.next();
  }
  return step.value;
}

/**
 * Steps that yield arrays of items, or promises when data must be loaded.
 */
export type ItemSteps<T> = Generator<T[] | Promise<void>, void, undefined>;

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
 * Steps that produce nothing.
 */
export function* noSteps<T>(): ItemSteps<T> {
  // Nothing to produce
}
