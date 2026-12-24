import { AsyncIterator } from 'asynciterator';
import type { ItemSteps } from './util/Steps';

/**
 * An async iterator over steps that produce arrays of items.
 * Items are read synchronously, and the iterator only waits when the steps must load data.
 */
export class StepsIterator<T> extends AsyncIterator<T> {
  private steps: ItemSteps<T> | undefined;
  private items: T[] = [];
  private index = 0;
  private waiting = false;

  public constructor(steps: ItemSteps<T>) {
    super();
    this.steps = steps;
    this.readable = true;
  }

  public override read(): T | null {
    while (this.index >= this.items.length) {
      if (!this.steps || this.waiting) {
        return null;
      }
      let step: IteratorResult<T[] | Promise<void>, void>;
      try {
        step = this.steps.next();
      } catch (error: unknown) {
        this.steps = undefined;
        this.destroy(<Error> error);
        return null;
      }
      if (step.done) {
        this.steps = undefined;
        this.close();
        return null;
      }
      if (step.value instanceof Promise) {
        // The steps may only continue once the data is loaded
        this.waiting = true;
        this.readable = false;
        step.value.then(() => {
          this.waiting = false;
          this.readable = true;
        }, (error: Error) => this.destroy(error));
        return null;
      }
      this.items = step.value;
      this.index = 0;
    }
    return this.items[this.index++];
  }

  // eslint-disable-next-line ts/naming-convention
  protected override _destroy(cause: Error | undefined, callback: (error?: Error) => void): void {
    // Release resources that the steps hold, such as pinned pages
    this.steps?.return();
    this.steps = undefined;
    callback();
  }
}
