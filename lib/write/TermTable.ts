// Bytes of the first chunk of the UTF-8 bytes of strings, after which each chunk is twice as large up to the
// largest size, so that small tables take little memory. Longer strings get their own chunk.
const FIRST_CHUNK_SIZE = 65_536;
const CHUNK_SIZE = 8_388_608;
// Below this number of strings, a range is sorted by insertion sort
const INSERTION_SORT_LENGTH = 12;

/**
 * Strings with ids in order of insertion, which are stored as UTF-8 bytes in buffers instead of as strings,
 * so that they take less memory, which is returned to the system once the table is released.
 * Strings are hashed and compared 4 bytes at a time, for which each starts at a multiple of 4 bytes
 * and is followed by zeros up to the next one.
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
  private chunkWords: Int32Array[] = [];
  // The current chunk as words of 4 bytes, and the number of them that are used
  private words = new Int32Array(0);
  private used = 0;
  // Per id: chunk, offset in it, number of bytes and hash
  private chunkOf = new Uint32Array(1_024);
  private offsets = new Uint32Array(1_024);
  private lengths = new Uint32Array(1_024);
  private hashes = new Uint32Array(1_024);
  // Open addressing of ids plus one, where 0 is free.
  // Hashes are per id, not in the slots: slots of twice the size made glibc keep more memory after rehashes.
  private slots = new Uint32Array(2_048);
  private mask = 2_047;
  // The bytes of the string that is added, followed by zeros up to a multiple of 4 bytes
  private scratch = new Uint8Array(1_024);
  private scratchWords = new Int32Array(this.scratch.buffer);
  private readonly encoder = new TextEncoder();

  /**
   * Get the id of a string, which is added if it is new.
   */
  public add(value: string): number {
    // At most 3 bytes per UTF-16 code unit, and 3 bytes of zeros
    if ((value.length * 3) + 3 > this.scratch.length) {
      this.scratch = new Uint8Array(4 * Math.ceil(((value.length * 3) + 3) / 4));
      this.scratchWords = new Int32Array(this.scratch.buffer);
    }
    const { scratch, scratchWords } = this;
    const length = this.encoder.encodeInto(value, scratch).written;
    scratch[length] = 0;
    scratch[length + 1] = 0;
    scratch[length + 2] = 0;
    const count = (length + 3) >>> 2;
    let hash = length;
    for (let i = 0; i < count; i++) {
      hash = Math.imul(hash ^ scratchWords[i], 16_777_619);
    }
    hash = TermTable.mix(hash);
    const { slots, mask, lengths, hashes } = this;
    for (let slot = hash & mask; ; slot = (slot + 1) & mask) {
      const entry = slots[slot];
      if (entry === 0) {
        return this.insert(length, count, hash, slot);
      }
      const id = entry - 1;
      if (hashes[id] === hash && lengths[id] === length && this.equals(id, count)) {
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
    this.chunkWords = [];
    this.words = new Int32Array(0);
    this.used = 0;
    this.size = 0;
    this.byteLength = 0;
    this.chunkOf = new Uint32Array(1_024);
    this.offsets = new Uint32Array(1_024);
    this.lengths = new Uint32Array(1_024);
    this.hashes = new Uint32Array(1_024);
    this.slots = new Uint32Array(2_048);
    this.mask = 2_047;
    this.scratch = new Uint8Array(1_024);
    this.scratchWords = new Int32Array(this.scratch.buffer);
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

  /**
   * If the string with the given id has the words of the string that is added, of which the lengths are equal.
   */
  private equals(id: number, count: number): boolean {
    const words = this.chunkWords[this.chunkOf[id]];
    const start = this.offsets[id] >>> 2;
    const { scratchWords } = this;
    for (let i = 0; i < count; i++) {
      if (words[start + i] !== scratchWords[i]) {
        return false;
      }
    }
    return true;
  }

  /**
   * Give the string that is added an id, and copy its words into the current chunk.
   */
  private insert(length: number, count: number, hash: number, slot: number): number {
    const id = this.size++;
    if (id === this.lengths.length) {
      this.chunkOf = TermTable.grow(this.chunkOf);
      this.offsets = TermTable.grow(this.offsets);
      this.lengths = TermTable.grow(this.lengths);
      this.hashes = TermTable.grow(this.hashes);
    }
    if (this.chunks.length === 0 || this.used + count > this.words.length) {
      const size = Math.min(FIRST_CHUNK_SIZE * (2 ** this.chunks.length), CHUNK_SIZE);
      const chunk = new Uint8Array(Math.max(size, 4 * count));
      this.words = new Int32Array(chunk.buffer);
      this.chunks.push(chunk);
      this.chunkWords.push(this.words);
      this.used = 0;
    }
    const { words, scratchWords, used } = this;
    for (let i = 0; i < count; i++) {
      words[used + i] = scratchWords[i];
    }
    this.chunkOf[id] = this.chunks.length - 1;
    this.offsets[id] = 4 * used;
    this.lengths[id] = length;
    this.used += count;
    this.byteLength += length;
    this.hashes[id] = hash;
    this.slots[slot] = id + 1;
    // At most half of the slots are used
    if (this.size * 2 > this.mask + 1) {
      this.rehash();
    }
    return id;
  }

  private rehash(): void {
    const slots = new Uint32Array(this.slots.length * 2);
    const mask = slots.length - 1;
    const { hashes } = this;
    for (let id = 0; id < this.size; id++) {
      let slot = hashes[id] & mask;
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
