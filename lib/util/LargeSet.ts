// V8 limits sets to 2^24 values, so values are spread over sets of at most this size
const MAX_SET_SIZE = 8_388_608;

/**
 * A set that can hold more values than a single `Set`.
 */
export class LargeSet<T> {
  private readonly sets: Set<T>[] = [ new Set() ];
  private readonly maxSize: number;

  public constructor(maxSize = MAX_SET_SIZE) {
    this.maxSize = maxSize;
  }

  public has(value: T): boolean {
    for (const set of this.sets) {
      if (set.has(value)) {
        return true;
      }
    }
    return false;
  }

  public add(value: T): void {
    let last = this.sets.at(-1)!;
    if (last.size >= this.maxSize) {
      last = new Set();
      this.sets.push(last);
    }
    last.add(value);
  }
}
