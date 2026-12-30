import { ensure, growable } from './growable';
import type { ITripleIds } from './TriplesBuilder';

// Threads take blocks of this many triples at a time
const BLOCK_SIZE = 4_096;
const MAX_TRIPLES = 2 ** 32;
const TOO_MANY = 'Too many triples for shared triples';
// Bytes of memory per triple, also for building bitmap triples, as measured
const BYTES_PER_TRIPLE = 26;

/**
 * The buffers of shared triples, which can be sent to other threads.
 */
export interface ISharedTriplesBuffers {
  /**
   * The next block, and the number of triples that threads counted.
   */
  control: SharedArrayBuffer;
  subjects: SharedArrayBuffer;
  predicates: SharedArrayBuffer;
  objects: SharedArrayBuffer;
}

/**
 * The block that a thread filled last, which may not be full.
 */
export interface ILastBlock {
  block: number;
  used: number;
}

/**
 * Triples of ids in shared memory, to which threads add in blocks of their own.
 */
export class SharedTriples {
  public readonly buffers: ISharedTriplesBuffers;
  private readonly control: Int32Array;
  private subjects: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
  private predicates: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
  private objects: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
  // The block of this thread, and the next triple in it
  private block = -1;
  private next = 0;
  // The triples that this thread added and did not count yet
  private uncounted = 0;

  public constructor(buffers: ISharedTriplesBuffers = SharedTriples.allocate()) {
    this.buffers = buffers;
    this.control = new Int32Array(buffers.control);
  }

  public static allocate(): ISharedTriplesBuffers {
    return {
      control: new SharedArrayBuffer(8),
      subjects: growable(0, MAX_TRIPLES * 4),
      predicates: growable(0, MAX_TRIPLES * 4),
      objects: growable(0, MAX_TRIPLES * 4),
    };
  }

  /**
   * The number of triples that the blocks taken so far can hold.
   */
  public get capacity(): number {
    return Atomics.load(this.control, 0) * BLOCK_SIZE;
  }

  /**
   * An estimate of the number of bytes of memory of the triples, including what building bitmap triples of them needs.
   */
  public get estimatedBytes(): number {
    return Atomics.load(this.control, 1) * BYTES_PER_TRIPLE;
  }

  /**
   * Count the triples that this thread added since it last did, for `estimatedBytes`.
   */
  public commit(): void {
    Atomics.add(this.control, 1, this.uncounted);
    this.uncounted = 0;
  }

  /**
   * The number of triples, once all threads are done.
   * @param last The last blocks of all threads.
   */
  public count(last: ILastBlock[]): number {
    return last.reduce((sum, { block, used }) => sum - (block >= 0 ? BLOCK_SIZE - used : 0), this.capacity);
  }

  /**
   * The last block of this thread.
   */
  public get last(): ILastBlock {
    return { block: this.block, used: this.next - (this.block * BLOCK_SIZE) };
  }

  public add(subject: number, predicate: number, object: number): void {
    if (this.next === (this.block + 1) * BLOCK_SIZE) {
      this.block = Atomics.add(this.control, 0, 1);
      this.next = this.block * BLOCK_SIZE;
      const bytes = (this.block + 1) * BLOCK_SIZE * 4;
      if (this.subjects.byteLength < bytes) {
        const { buffers } = this;
        ensure(buffers.subjects, bytes, TOO_MANY);
        ensure(buffers.predicates, bytes, TOO_MANY);
        ensure(buffers.objects, bytes, TOO_MANY);
        // Other threads may have grown some of the arrays but not yet the others, so the views have the same length
        const length = Math.min(
          buffers.subjects.byteLength,
          buffers.predicates.byteLength,
          buffers.objects.byteLength,
        ) / 4;
        this.subjects = new Uint32Array(buffers.subjects, 0, length);
        this.predicates = new Uint32Array(buffers.predicates, 0, length);
        this.objects = new Uint32Array(buffers.objects, 0, length);
      }
    }
    this.subjects[this.next] = subject;
    this.predicates[this.next] = predicate;
    this.objects[this.next] = object;
    this.next++;
    this.uncounted++;
  }

  /**
   * Remove all triples, once no thread adds any.
   */
  public clear(): void {
    this.control.fill(0);
    this.forget();
  }

  /**
   * Take a new block for the next triple of this thread, as after the triples were cleared.
   */
  public forget(): void {
    this.block = -1;
    this.next = 0;
    this.uncounted = 0;
  }

  /**
   * The triples, once all threads are done, without the unused ends of their last blocks.
   * @param last The last blocks of all threads.
   */
  public compact(last: ILastBlock[]): ITripleIds {
    const { buffers } = this;
    const total = this.capacity;
    const subjects = new Uint32Array(buffers.subjects, 0, total);
    const predicates = new Uint32Array(buffers.predicates, 0, total);
    const objects = new Uint32Array(buffers.objects, 0, total);
    // Ranges without triples, in order
    const holes = last.filter(({ block, used }) => block >= 0 && used < BLOCK_SIZE)
      .map(({ block, used }) => [ (block * BLOCK_SIZE) + used, (block + 1) * BLOCK_SIZE ])
      .sort((left, right) => left[0] - right[0]);
    const length = this.count(last);
    const inHole = (position: number): boolean => holes.some(([ start, end ]) => position >= start && position < end);
    // Triples beyond the length are moved into holes before it
    let source = total - 1;
    for (const [ start, end ] of holes) {
      for (let position = start; position < Math.min(end, length); position++) {
        while (inHole(source)) {
          source--;
        }
        subjects[position] = subjects[source];
        predicates[position] = predicates[source];
        objects[position] = objects[source];
        source--;
      }
    }
    return {
      subjects: subjects.subarray(0, length),
      predicates: predicates.subarray(0, length),
      objects: objects.subarray(0, length),
      length,
    };
  }
}
