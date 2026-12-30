// Bytes per chunk of the UTF-8 bytes of strings, of which longer strings get their own chunk
const CHUNK_SIZE = 8_388_608;
// Below this number of strings, a range is sorted by insertion sort
const INSERTION_SORT_LENGTH = 12;

/**
 * Strings with ids in order of insertion, which are stored as UTF-8 bytes in buffers instead of as strings,
 * so that they take less memory, which is returned to the system once the table is released.
 */
export class TermTable {
  /**
   * The number of strings.
   */
  public size = 0;
  /**
   * The number of bytes of all strings.
   */
  public byteLength = 0;
  private chunks: Uint8Array[] = [];
  private chunk = new Uint8Array(0);
  private used = 0;
  // Per id: chunk, offset in it, number of bytes, and hash
  private chunkOf = new Uint32Array(1_024);
  private offsets = new Uint32Array(1_024);
  private lengths = new Uint32Array(1_024);
  private hashes = new Uint32Array(1_024);
  // Open addressing of ids plus one, where 0 is free
  private slots = new Uint32Array(2_048);
  private mask = 2_047;
  private scratch = new Uint8Array(1_024);
  private readonly encoder = new TextEncoder();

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
    hash = TermTable.mix(hash);
    const { slots, mask, hashes, lengths } = this;
    for (let slot = hash & mask; ; slot = (slot + 1) & mask) {
      const entry = slots[slot];
      if (entry === 0) {
        return this.insertAscii(value, hash, slot);
      }
      const id = entry - 1;
      if (hashes[id] === hash && lengths[id] === length && this.equalsAscii(id, value)) {
        return id;
      }
    }
  }

  /**
   * The UTF-8 bytes of the string with the given id, which are only valid until the table is released.
   */
  public bytes(id: number): Uint8Array {
    const offset = this.offsets[id];
    return this.chunks[this.chunkOf[id]].subarray(offset, offset + this.lengths[id]);
  }

  /**
   * Sort ids in the order of the UTF-8 bytes of their strings, in place.
   */
  public sort(ids: Uint32Array): Uint32Array {
    // Multikey quicksort: ranges of ids of which the first bytes are equal, and the number of those bytes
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
      // Partition into ids of which the byte is lower than, equal to, and higher than the pivot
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
      // As strings are unique, at most one ends at the pivot
      if (pivot >= 0) {
        stack.push(lower, higher, depth + 1);
      }
    }
    return ids;
  }

  /**
   * Remove all strings, of which the memory is returned to the system.
   */
  public release(): void {
    this.chunks = [];
    this.chunk = new Uint8Array(0);
    this.used = 0;
    this.size = 0;
    this.byteLength = 0;
    this.chunkOf = new Uint32Array(1_024);
    this.offsets = new Uint32Array(1_024);
    this.lengths = new Uint32Array(1_024);
    this.hashes = new Uint32Array(1_024);
    this.slots = new Uint32Array(2_048);
    this.mask = 2_047;
  }

  private static mix(hash: number): number {
    hash ^= hash >>> 16;
    hash = Math.imul(hash, -2_048_144_789);
    hash ^= hash >>> 13;
    hash = Math.imul(hash, -1_028_477_387);
    return (hash ^ (hash >>> 16)) >>> 0;
  }

  /**
   * The byte of a string at a position, or -1 beyond its end.
   */
  private byteAt(id: number, position: number): number {
    return position < this.lengths[id] ? this.chunks[this.chunkOf[id]][this.offsets[id] + position] : -1;
  }

  /**
   * Sort a range of ids of which the given number of first bytes are equal.
   */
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
    const leftBytes = this.chunks[this.chunkOf[left]];
    const rightBytes = this.chunks[this.chunkOf[right]];
    const leftOffset = this.offsets[left];
    const rightOffset = this.offsets[right];
    const length = Math.min(this.lengths[left], this.lengths[right]);
    for (let i = depth; i < length; i++) {
      const difference = leftBytes[leftOffset + i] - rightBytes[rightOffset + i];
      if (difference !== 0) {
        return difference;
      }
    }
    return this.lengths[left] - this.lengths[right];
  }

  private equalsAscii(id: number, value: string): boolean {
    const chunk = this.chunks[this.chunkOf[id]];
    const offset = this.offsets[id];
    for (let i = 0; i < value.length; i++) {
      if (chunk[offset + i] !== value.codePointAt(i)!) {
        return false;
      }
    }
    return true;
  }

  private equalsBytes(id: number, bytes: Uint8Array): boolean {
    const chunk = this.chunks[this.chunkOf[id]];
    const offset = this.offsets[id];
    for (const [ i, byte ] of bytes.entries()) {
      if (chunk[offset + i] !== byte) {
        return false;
      }
    }
    return true;
  }

  /**
   * The UTF-8 bytes of a string, in a buffer that is reused.
   */
  private encode(value: string): Uint8Array {
    // At most 3 bytes per UTF-16 code unit
    if (value.length * 3 > this.scratch.length) {
      this.scratch = new Uint8Array(value.length * 3);
    }
    return this.scratch.subarray(0, this.encoder.encodeInto(value, this.scratch).written);
  }

  private addBytes(bytes: Uint8Array): number {
    let hash = -2_128_831_035;
    for (const byte of bytes) {
      hash = Math.imul(hash ^ byte, 16_777_619);
    }
    hash = TermTable.mix(hash);
    const { slots, mask, hashes, lengths } = this;
    for (let slot = hash & mask; ; slot = (slot + 1) & mask) {
      const entry = slots[slot];
      if (entry === 0) {
        const id = this.allocate(bytes.length, hash, slot);
        this.chunk.set(bytes, this.offsets[id]);
        return id;
      }
      const id = entry - 1;
      if (hashes[id] === hash && lengths[id] === bytes.length && this.equalsBytes(id, bytes)) {
        return id;
      }
    }
  }

  private insertAscii(value: string, hash: number, slot: number): number {
    const id = this.allocate(value.length, hash, slot);
    const { chunk } = this;
    const offset = this.offsets[id];
    for (let i = 0; i < value.length; i++) {
      chunk[offset + i] = value.codePointAt(i)!;
    }
    return id;
  }

  /**
   * Give a new string of the given number of bytes an id and room in the current chunk.
   */
  private allocate(length: number, hash: number, slot: number): number {
    const id = this.size++;
    if (id === this.lengths.length) {
      this.chunkOf = TermTable.grow(this.chunkOf);
      this.offsets = TermTable.grow(this.offsets);
      this.lengths = TermTable.grow(this.lengths);
      this.hashes = TermTable.grow(this.hashes);
    }
    if (this.chunks.length === 0 || this.used + length > this.chunk.length) {
      this.chunk = new Uint8Array(Math.max(CHUNK_SIZE, length));
      this.chunks.push(this.chunk);
      this.used = 0;
    }
    this.chunkOf[id] = this.chunks.length - 1;
    this.offsets[id] = this.used;
    this.lengths[id] = length;
    this.hashes[id] = hash;
    this.used += length;
    this.byteLength += length;
    this.slots[slot] = id + 1;
    // At most half of the slots are used
    if (this.size * 2 > this.slots.length) {
      this.rehash();
    }
    return id;
  }

  private rehash(): void {
    const slots = new Uint32Array(this.slots.length * 2);
    const mask = slots.length - 1;
    for (let id = 0; id < this.size; id++) {
      let slot = this.hashes[id] & mask;
      while (slots[slot] !== 0) {
        slot = (slot + 1) & mask;
      }
      slots[slot] = id + 1;
    }
    this.slots = slots;
    this.mask = mask;
  }

  private static grow(array: Uint32Array<ArrayBuffer>): Uint32Array<ArrayBuffer> {
    const grown = new Uint32Array(array.length * 2);
    grown.set(array);
    return grown;
  }
}
