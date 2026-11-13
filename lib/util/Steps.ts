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
