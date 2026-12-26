import { AsyncIterator } from 'asynciterator';
import type { ItemSteps } from './util/Steps';

// Items after which the iterator waits for other tasks
const YIELD_ITEMS = 4_096;

// Browsers have no setImmediate, and timers there wait for other tasks as well
function scheduleMacrotask(callback: () => void): void {
  if (typeof setImmediate === 'function') {
    setImmediate(callback);
  } else {
    setTimeout(callback, 0);
  }
}

/**
 * An async iterator over steps that produce arrays of items.
 * Items are read synchronously, and the iterator only waits when the steps must load data.
 */
export class StepsIterator<T> extends AsyncIterator<T> {
  private steps: ItemSteps<T> | undefined;
  private items: T[] = [];
  private index = 0;
  private waiting = false;
  private produced = 0;
  // If the steps run before anything is read, until they produce items
  private prefetching: boolean;
  // An error of prefetching, which is emitted once something is read
  private error: Error | undefined;

  /**
   * @param steps The steps.
   * @param prefetch If the steps start right away, before anything is read, until they produce their first items.
   */
  public constructor(steps: ItemSteps<T>, prefetch = false) {
    super();
    this.steps = steps;
    this.readable = true;
    this.prefetching = prefetch;
    if (prefetch) {
      queueMicrotask(() => this.fill());
    }
  }

  public override read(): T | null {
    this.prefetching = false;
    if (this.error) {
      const { error } = this;
      this.error = undefined;
      this.destroy(error);
      return null;
    }
    return this.fill() ? this.items[this.index++] : null;
  }

  /**
   * Run the steps until items are available.
   * @return If items are available, or otherwise, the steps wait for data or are done.
   */
  private fill(): boolean {
    while (this.index >= this.items.length) {
      if (!this.steps || this.waiting) {
        return false;
      }
      if (this.produced >= YIELD_ITEMS) {
        // Let consumers that handle items asynchronously catch up, as data that is loaded produces items without end
        this.produced = 0;
        this.waiting = true;
        this.readable = false;
        scheduleMacrotask(() => {
          this.waiting = false;
          this.readable = true;
        });
        return false;
      }
      let step: IteratorResult<T[] | Promise<void>, void>;
      try {
        step = this.steps.next();
      } catch (error: unknown) {
        this.steps = undefined;
        this.fail(<Error> error);
        return false;
      }
      if (step.done) {
        this.steps = undefined;
        this.close();
        return false;
      }
      if (step.value instanceof Promise) {
        // The steps may only continue once the data is loaded
        this.waiting = true;
        this.readable = false;
        step.value.then(() => {
          this.waiting = false;
          this.readable = true;
          if (this.prefetching) {
            this.fill();
          }
        }, (error: Error) => {
          this.steps = undefined;
          this.waiting = false;
          this.fail(error);
        });
        return false;
      }
      this.items = step.value;
      this.index = 0;
      this.produced += step.value.length;
    }
    this.prefetching = false;
    return true;
  }

  /**
   * Emit an error, or keep it until something is read while prefetching, as nothing may listen yet.
   */
  private fail(error: Error): void {
    if (this.prefetching) {
      this.error = error;
      this.readable = true;
    } else {
      this.destroy(error);
    }
  }

  // eslint-disable-next-line ts/naming-convention
  protected override _destroy(cause: Error | undefined, callback: (error?: Error) => void): void {
    // Release resources that the steps hold, such as pinned pages
    this.steps?.return();
    this.steps = undefined;
    callback();
  }
}
