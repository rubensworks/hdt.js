import { ensure, growable } from './growable';

// Strings are spread over segments by the high bits of their hashes, of which each has its own lock
const SEGMENT_BITS = 8;
const SEGMENTS = 2 ** SEGMENT_BITS;
// Slots of a segment at first, of which the number doubles up to the bits that are not used by segments
const INITIAL_SLOTS = 1_024;
const MAX_SLOTS = 2 ** (32 - SEGMENT_BITS);
// Bytes of strings are written in blocks of which each thread fills one at a time
const BLOCK_SIZE = 65_536;
const MAX_IDS = 2 ** 31;
// Arrays of ids grow by this many ids at a time
const ID_STEP = 1_048_576;
const MAX_BYTES = 2 ** 37;
// Numbers in the control array: the next id, the next block, and per segment its lock and number of doublings,
// and at the end the number of KiB of strings that threads counted so far
const NEXT_ID = 0;
const NEXT_BLOCK = 1;
// Segments are 64 bytes apart, so that their locks do not share cache lines
const SEGMENT_STRIDE = 16;
const COUNTED_KIB = 2 + (SEGMENTS * SEGMENT_STRIDE);
const LOCK = 0;
const DOUBLINGS = 1;
const COUNT = 2;
const INSERTION_SORT_LENGTH = 12;
const TOO_MANY = 'Too many terms for a shared term table';
// Bytes of memory per string besides its bytes, also for building a dictionary, as measured
const BYTES_PER_STRING = 48;

/**
 * The buffers of a shared term table, which can be sent to other threads.
 */
export interface ISharedTermTableBuffers {
  control: SharedArrayBuffer;
  bytes: SharedArrayBuffer;
  offsets: SharedArrayBuffer;
  lengths: SharedArrayBuffer;
  hashes: SharedArrayBuffer;
  roles: SharedArrayBuffer;
  segments: SharedArrayBuffer[];
}

/**
 * Strings with ids, as UTF-8 bytes in shared memory, which threads can add to at the same time.
 * Ids are given in order of insertion over all threads, and finding existing strings needs no lock.
 */
export class SharedTermTable {
  public readonly buffers: ISharedTermTableBuffers;
  private readonly control: Int32Array;
  // Views of a fixed length, as views that track the length of a growable buffer are much slower to access,
  // which are replaced once they are too short
  private bytesView: Uint8Array<ArrayBufferLike> = new Uint8Array(0);
  private offsets: Float64Array<ArrayBufferLike> = new Float64Array(0);
  private lengths: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
  private hashes: Uint32Array<ArrayBufferLike> = new Uint32Array(0);
  /**
   * Bits of roles per id, which threads can set at the same time with `setRole`.
   */
  public roles: Uint8Array<ArrayBufferLike> = new Uint8Array(0);
  private readonly segments: Uint32Array[];
  // The block of this thread
  private block = 0;
  private used = BLOCK_SIZE;
  // The bytes of strings that this thread added and did not count yet
  private uncounted = 0;
  private scratch = new Uint8Array(1_024);
  private readonly encoder = new TextEncoder();

  public constructor(buffers: ISharedTermTableBuffers = SharedTermTable.allocate()) {
    this.buffers = buffers;
    this.control = new Int32Array(buffers.control);
    this.segments = buffers.segments.map(segment => new Uint32Array(segment, 0, segment.byteLength / 4));
    this.refresh();
  }

  /**
   * Make views cover what other threads added.
   */
  public refresh(): void {
    this.refreshIds();
    this.bytesView = new Uint8Array(this.buffers.bytes, 0, this.buffers.bytes.byteLength);
  }

  private refreshIds(): void {
    const { buffers } = this;
    // Other threads may have grown some of the arrays but not yet the others, so the views cover the same ids
    const ids = Math.min(
      buffers.offsets.byteLength / 8,
      buffers.lengths.byteLength / 4,
      buffers.hashes.byteLength / 4,
      buffers.roles.byteLength,
    );
    this.offsets = new Float64Array(buffers.offsets, 0, ids);
    this.lengths = new Uint32Array(buffers.lengths, 0, ids);
    this.hashes = new Uint32Array(buffers.hashes, 0, ids);
    this.roles = new Uint8Array(buffers.roles, 0, ids);
  }

  private slotsOf(segment: number, mask: number): Uint32Array {
    let slots = this.segments[segment];
    if (slots.length <= mask) {
      const buffer = this.buffers.segments[segment];
      slots = new Uint32Array(buffer, 0, buffer.byteLength / 4);
      this.segments[segment] = slots;
    }
    return slots;
  }

  /**
   * Allocate the buffers of an empty table.
   */
  public static allocate(): ISharedTermTableBuffers {
    return {
      control: new SharedArrayBuffer((COUNTED_KIB + 1) * 4),
      bytes: growable(0, MAX_BYTES),
      offsets: growable(0, MAX_IDS * 8),
      lengths: growable(0, MAX_IDS * 4),
      hashes: growable(0, MAX_IDS * 4),
      roles: growable(0, MAX_IDS),
      segments: Array.from({ length: SEGMENTS }, () => growable(INITIAL_SLOTS * 4, MAX_SLOTS * 4)),
    };
  }

  /**
   * The number of strings.
   */
  public get size(): number {
    return Atomics.load(this.control, NEXT_ID);
  }

  /**
   * An estimate of the number of bytes of memory of the table, including what building a dictionary of it needs.
   */
  public get estimatedBytes(): number {
    // The bytes of strings are copied into the dictionary
    return (2 * 1_024 * Atomics.load(this.control, COUNTED_KIB)) + (this.size * BYTES_PER_STRING);
  }

  /**
   * Count the bytes of the strings that this thread added since it last did, for `estimatedBytes`.
   */
  public commit(): void {
    const kib = Math.floor(this.uncounted / 1_024);
    Atomics.add(this.control, COUNTED_KIB, kib);
    this.uncounted -= kib * 1_024;
  }

  /**
   * Remove all strings, while no thread adds any, after which threads call `forget`.
   * The memory of the table is kept for the strings that are added next.
   */
  public clear(): void {
    this.refresh();
    this.roles.fill(0, 0, this.size);
    this.control.fill(0);
    for (const [ segment, buffer ] of this.buffers.segments.entries()) {
      this.segments[segment] = new Uint32Array(buffer, 0, buffer.byteLength / 4).fill(0);
    }
    this.forget();
  }

  /**
   * Take a new block for the next string of this thread, as after the table was cleared.
   */
  public forget(): void {
    this.used = BLOCK_SIZE;
    this.uncounted = 0;
  }

  /**
   * Get the id of a string, which is added if it is new.
   */
  public add(value: string): number {
    const length = value.length;
    let hash = -2_128_831_035;
    for (let i = 0; i < length; i++) {
      const code = value.codePointAt(i)!;
      if (code >= 128) {
        return this.addBytes(this.encode(value));
      }
      hash = Math.imul(hash ^ code, 16_777_619);
    }
    hash = SharedTermTable.mix(hash);
    const found = this.findAscii(value, hash);
    if (found >= 0) {
      return found;
    }
    const segment = hash >>> (32 - SEGMENT_BITS);
    this.lock(segment);
    try {
      // Another thread may have added it meanwhile
      const again = this.findAscii(value, hash);
      if (again >= 0) {
        return again;
      }
      const id = this.allocate(length, hash);
      const { bytesView } = this;
      const offset = this.offsets[id];
      for (let i = 0; i < length; i++) {
        bytesView[offset + i] = value.codePointAt(i)!;
      }
      this.insert(segment, id, hash);
      return id;
    } finally {
      this.unlock(segment);
    }
  }

  /**
   * Add a role to the bits of roles of an id.
   */
  public setRole(id: number, role: number): void {
    if (id >= this.roles.length) {
      this.refreshIds();
    }
    if ((this.roles[id] & role) !== role) {
      Atomics.or(this.roles, id, role);
    }
  }

  /**
   * The UTF-8 bytes of the string with the given id.
   */
  public bytes(id: number): Uint8Array {
    const offset = this.offsets[id];
    return this.bytesView.subarray(offset, offset + this.lengths[id]);
  }

  /**
   * Sort ids in the order of the UTF-8 bytes of their strings, in place.
   */
  public sort(ids: Uint32Array): Uint32Array {
    const stack: number[] = [ 0, ids.length, 0 ];
    while (stack.length > 0) {
      const depth = stack.pop()!;
      const end = stack.pop()!;
      const start = stack.pop()!;
      if (end - start <= INSERTION_SORT_LENGTH) {
        this.insertionSort(ids, start, end, depth);
        continue;
      }
      const pivot = this.byteAt(ids[start + ((end - start) >>> 1)], depth);
      let lower = start;
      let higher = end;
      for (let i = start; i < higher;) {
        const byte = this.byteAt(ids[i], depth);
        if (byte < pivot) {
          const id = ids[i];
          ids[i++] = ids[lower];
          ids[lower++] = id;
        } else if (byte > pivot) {
          const id = ids[i];
          ids[i] = ids[--higher];
          ids[higher] = id;
        } else {
          i++;
        }
      }
      stack.push(start, lower, depth, higher, end, depth);
      if (pivot >= 0) {
        stack.push(lower, higher, depth + 1);
      }
    }
    return ids;
  }

  private static mix(hash: number): number {
    hash ^= hash >>> 16;
    hash = Math.imul(hash, -2_048_144_789);
    hash ^= hash >>> 13;
    hash = Math.imul(hash, -1_028_477_387);
    return (hash ^ (hash >>> 16)) >>> 0;
  }

  /**
   * The id of a string that has no other characters than ASCII, or -1 if it may not have been added.
   */
  private findAscii(value: string, hash: number): number {
    const segment = hash >>> (32 - SEGMENT_BITS);
    const mask = (INITIAL_SLOTS << Atomics.load(this.control, 2 + (segment * SEGMENT_STRIDE) + DOUBLINGS)) - 1;
    const slots = this.slotsOf(segment, mask);
    // Slots are at most half used, but threads that grow the segment meanwhile can fill the ones that are probed
    for (let slot = hash & mask, probes = 0; probes <= mask; slot = (slot + 1) & mask, probes++) {
      const entry = Atomics.load(slots, slot);
      if (entry === 0) {
        break;
      }
      const id = entry - 1;
      if (id >= this.hashes.length) {
        this.refreshIds();
      }
      if (this.hashes[id] === hash && this.lengths[id] === value.length && this.equalsAscii(id, value)) {
        return id;
      }
    }
    return -1;
  }

  private findBytes(bytes: Uint8Array, hash: number): number {
    const segment = hash >>> (32 - SEGMENT_BITS);
    const mask = (INITIAL_SLOTS << Atomics.load(this.control, 2 + (segment * SEGMENT_STRIDE) + DOUBLINGS)) - 1;
    const slots = this.slotsOf(segment, mask);
    // Slots are at most half used, but threads that grow the segment meanwhile can fill the ones that are probed
    for (let slot = hash & mask, probes = 0; probes <= mask; slot = (slot + 1) & mask, probes++) {
      const entry = Atomics.load(slots, slot);
      if (entry === 0) {
        break;
      }
      const id = entry - 1;
      if (id >= this.hashes.length) {
        this.refreshIds();
      }
      if (this.hashes[id] === hash && this.lengths[id] === bytes.length && this.equalsBytes(id, bytes)) {
        return id;
      }
    }
    return -1;
  }

  private addBytes(bytes: Uint8Array): number {
    let hash = -2_128_831_035;
    for (const byte of bytes) {
      hash = Math.imul(hash ^ byte, 16_777_619);
    }
    hash = SharedTermTable.mix(hash);
    const found = this.findBytes(bytes, hash);
    if (found >= 0) {
      return found;
    }
    const segment = hash >>> (32 - SEGMENT_BITS);
    this.lock(segment);
    try {
      const again = this.findBytes(bytes, hash);
      if (again >= 0) {
        return again;
      }
      const id = this.allocate(bytes.length, hash);
      this.bytesView.set(bytes, this.offsets[id]);
      this.insert(segment, id, hash);
      return id;
    } finally {
      this.unlock(segment);
    }
  }

  private equalsAscii(id: number, value: string): boolean {
    const offset = this.offsets[id];
    if (offset + this.lengths[id] > this.bytesView.length) {
      this.refresh();
    }
    const { bytesView } = this;
    for (let i = 0; i < value.length; i++) {
      if (bytesView[offset + i] !== value.codePointAt(i)!) {
        return false;
      }
    }
    return true;
  }

  private equalsBytes(id: number, bytes: Uint8Array): boolean {
    const offset = this.offsets[id];
    if (offset + this.lengths[id] > this.bytesView.length) {
      this.refresh();
    }
    const { bytesView } = this;
    for (const [ i, byte ] of bytes.entries()) {
      if (bytesView[offset + i] !== byte) {
        return false;
      }
    }
    return true;
  }

  private encode(value: string): Uint8Array {
    if (value.length * 3 > this.scratch.length) {
      this.scratch = new Uint8Array(value.length * 3);
    }
    return this.scratch.subarray(0, this.encoder.encodeInto(value, this.scratch).written);
  }

  /**
   * Give a new string of the given number of bytes an id and room in the block of this thread.
   */
  private allocate(length: number, hash: number): number {
    const id = Atomics.add(this.control, NEXT_ID, 1);
    // The next id wraps around to negative numbers after the last one
    if (id < 0) {
      throw new Error(TOO_MANY);
    }
    if (this.used + length > BLOCK_SIZE) {
      const blocks = Math.max(1, Math.ceil(length / BLOCK_SIZE));
      this.block = Atomics.add(this.control, NEXT_BLOCK, blocks);
      this.used = 0;
      if ((this.block + blocks) * BLOCK_SIZE > this.bytesView.length) {
        ensure(this.buffers.bytes, (this.block + blocks) * BLOCK_SIZE, TOO_MANY);
        this.bytesView = new Uint8Array(this.buffers.bytes, 0, this.buffers.bytes.byteLength);
      }
    }
    if (this.lengths.length <= id) {
      // Ids are spread over threads, so arrays grow by many at once
      const ids = (Math.floor(id / ID_STEP) + 1) * ID_STEP;
      ensure(this.buffers.offsets, ids * 8, TOO_MANY);
      ensure(this.buffers.lengths, ids * 4, TOO_MANY);
      ensure(this.buffers.hashes, ids * 4, TOO_MANY);
      ensure(this.buffers.roles, ids, TOO_MANY);
      this.refreshIds();
    }
    this.offsets[id] = (this.block * BLOCK_SIZE) + this.used;
    this.lengths[id] = length;
    this.hashes[id] = hash;
    this.used += length;
    this.uncounted += length;
    return id;
  }

  /**
   * Make an id findable in its segment, of which this thread holds the lock.
   */
  private insert(segment: number, id: number, hash: number): void {
    const base = 2 + (segment * SEGMENT_STRIDE);
    const { control } = this;
    let mask = (INITIAL_SLOTS << control[base + DOUBLINGS]) - 1;
    let slots = this.slotsOf(segment, mask);
    let slot = hash & mask;
    while (slots[slot] !== 0) {
      slot = (slot + 1) & mask;
    }
    // The bytes and properties of the id are written before it can be found
    Atomics.store(slots, slot, id + 1);
    const count = ++control[base + COUNT];
    // At most half of the slots are used
    if (count * 2 > mask + 1) {
      const old = slots.slice(0, mask + 1);
      ensure(this.buffers.segments[segment], (mask + 1) * 8, TOO_MANY);
      mask = (mask * 2) + 1;
      slots = this.slotsOf(segment, mask);
      // Other threads added ids that this thread may not have views of
      this.refreshIds();
      // Threads that do not find strings meanwhile retry with the lock
      slots.fill(0, 0, mask + 1);
      for (const entry of old) {
        if (entry !== 0) {
          let next = this.hashes[entry - 1] & mask;
          while (slots[next] !== 0) {
            next = (next + 1) & mask;
          }
          Atomics.store(slots, next, entry);
        }
      }
      Atomics.store(control, base + DOUBLINGS, control[base + DOUBLINGS] + 1);
    }
  }

  private lock(segment: number): void {
    const index = 2 + (segment * SEGMENT_STRIDE) + LOCK;
    const { control } = this;
    // 0 is unlocked, 1 locked, and 2 locked with threads that may wait
    let state = Atomics.compareExchange(control, index, 0, 1);
    if (state !== 0) {
      if (state !== 2) {
        state = Atomics.exchange(control, index, 2);
      }
      while (state !== 0) {
        Atomics.wait(control, index, 2);
        state = Atomics.exchange(control, index, 2);
      }
    }
  }

  private unlock(segment: number): void {
    const index = 2 + (segment * SEGMENT_STRIDE) + LOCK;
    if (Atomics.sub(this.control, index, 1) !== 1) {
      Atomics.store(this.control, index, 0);
      Atomics.notify(this.control, index, 1);
    }
  }

  private byteAt(id: number, position: number): number {
    return position < this.lengths[id] ? this.bytesView[this.offsets[id] + position] : -1;
  }

  private insertionSort(ids: Uint32Array, start: number, end: number, depth: number): void {
    for (let i = start + 1; i < end; i++) {
      const id = ids[i];
      let j = i - 1;
      while (j >= start && this.compare(ids[j], id, depth) > 0) {
        ids[j + 1] = ids[j];
        j--;
      }
      ids[j + 1] = id;
    }
  }

  private compare(left: number, right: number, depth: number): number {
    const { bytesView } = this;
    const leftOffset = this.offsets[left];
    const rightOffset = this.offsets[right];
    const length = Math.min(this.lengths[left], this.lengths[right]);
    for (let i = depth; i < length; i++) {
      const difference = bytesView[leftOffset + i] - bytesView[rightOffset + i];
      if (difference !== 0) {
        return difference;
      }
    }
    return this.lengths[left] - this.lengths[right];
  }
}
