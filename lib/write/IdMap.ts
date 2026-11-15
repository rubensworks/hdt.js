import { bitsFor } from '../util/Bits';

/**
 * Maps 1-based local ids of a dictionary section of an input to ids of the merged dictionary.
 */
export interface IIdMap {
  /**
   * The merged id of a local id, which is undefined for local ids that are not mapped.
   */
  get: (id: number) => number;
}

/**
 * Collects the merged ids of local ids in increasing order, of which local ids that are skipped are not mapped.
 * Merged ids of shared terms are final, while those of other terms only count the terms of their section,
 * as the number of shared terms is only known at the end.
 */
export interface IIdMapBuilder {
  /**
   * Map a local id, which is larger than the previous one.
   * @param id The local id.
   * @param kind The kind of the merged term, of which 0 is shared, and others are counted from the shared terms.
   * @param value The merged id among the terms of its kind.
   */
  add: (id: number, kind: number, value: number) => void;
  /**
   * @param numShared The number of shared terms of the merged dictionary.
   */
  build: (numShared: number) => IIdMap;
}

/**
 * A map of local ids to merged ids in an array.
 */
export class PlainIdMap implements IIdMap, IIdMapBuilder {
  private readonly values: Int32Array | Float64Array;

  /**
   * @param length The number of local ids.
   * @param maximum An upper bound of the merged ids.
   */
  public constructor(length: number, maximum: number) {
    // Ids that are not shared are stored as negative numbers until the number of shared terms is known
    this.values = PlainIdMap.bytesPerId(maximum) === 4 ? new Int32Array(length + 1) : new Float64Array(length + 1);
  }

  /**
   * The number of bytes per id of maps of which the merged ids are smaller than the given maximum.
   */
  public static bytesPerId(maximum: number): number {
    return maximum < 2_147_483_647 ? 4 : 8;
  }

  public add(id: number, kind: number, value: number): void {
    this.values[id] = kind === 0 ? value : -value;
  }

  public build(numShared: number): PlainIdMap {
    const { values } = this;
    for (let i = 1; i < values.length; i++) {
      if (values[i] < 0) {
        values[i] = numShared - values[i];
      }
    }
    return this;
  }

  public get(id: number): number {
    return this.values[id];
  }
}

// Ids per block, of which each stores the differences to the smallest merged id of each kind in the block
const BLOCK = 64;
const PAGE_WORDS = 65_536;
// The width of blocks of which the ids are stored as numbers, if their differences take more than 32 bits
const WIDE = 63;

/**
 * A compressed map of local ids to merged ids, which takes about 8 to 16 bits per id instead of 32 or 64.
 * Merged ids of a kind increase with local ids, since merging preserves the order of terms,
 * so the ids of each block are stored as the differences to the smallest merged id of their kind in the block,
 * with as many bits as the largest difference needs, after the bits of their kind.
 * Lookups take a few times longer than lookups in arrays.
 */
export class CompactIdMap implements IIdMap, IIdMapBuilder {
  private readonly kinds: number;
  private readonly kindBits: number;
  private readonly kindMask: number;
  private readonly stride: number;
  /**
   * Per block, the smallest merged id of each kind, followed by its word offset times 64 plus its width.
   */
  private readonly blocks: Float64Array;
  private readonly pages: Uint32Array[] = [];
  private words = 0;
  private wide = new Float64Array(0);
  private numWide = 0;
  // The ids of the current block
  private readonly blockKinds = new Uint8Array(BLOCK);
  private readonly blockValues = new Float64Array(BLOCK);
  private block = 0;

  /**
   * @param length The number of local ids.
   * @param kinds The number of kinds of merged terms, which are numbered from 0.
   */
  public constructor(length: number, kinds: number) {
    this.kinds = kinds;
    this.kindBits = bitsFor(kinds - 1);
    this.kindMask = (1 << this.kindBits) - 1;
    this.stride = kinds + 1;
    this.blocks = new Float64Array((Math.floor(length / BLOCK) + 1) * this.stride);
    // A block takes at most a word per id, of which small maps need fewer
    this.pages.push(new Uint32Array(Math.min(PAGE_WORDS, (Math.floor(length / BLOCK) + 1) * BLOCK)));
    this.blockValues.fill(Number.NaN);
  }

  public add(id: number, kind: number, value: number): void {
    const block = Math.floor(id / BLOCK);
    while (this.block < block) {
      this.flush();
    }
    const index = id - (block * BLOCK);
    this.blockKinds[index] = kind;
    this.blockValues[index] = value;
  }

  public build(numShared: number): CompactIdMap {
    this.flush();
    const { blocks, stride } = this;
    for (let offset = 0; offset < blocks.length; offset += stride) {
      for (let kind = 1; kind < this.kinds; kind++) {
        blocks[offset + kind] += numShared;
      }
    }
    for (let i = 0; i < this.numWide; i++) {
      if (this.wide[i] < 0) {
        this.wide[i] = numShared - this.wide[i];
      }
    }
    this.wide = this.wide.slice(0, this.numWide);
    const last = this.pages.length - 1;
    this.pages[last] = this.pages[last].slice(0, this.words - (last * PAGE_WORDS));
    return this;
  }

  /**
   * The number of bytes of the encoded ids.
   */
  public get byteLength(): number {
    return this.blocks.byteLength + this.wide.byteLength +
      this.pages.reduce((sum, page) => sum + page.byteLength, 0);
  }

  public get(id: number): number {
    const index = id & (BLOCK - 1);
    const offset = ((id - index) / BLOCK) * this.stride;
    const packed = this.blocks[offset + this.kinds];
    const width = packed & 63;
    const start = (packed - width) / 64;
    if (width === WIDE) {
      return this.wide[start + index];
    }
    const bit = index * width;
    const word = start + (bit >>> 5);
    const shift = bit & 31;
    const local = word & (PAGE_WORDS - 1);
    const page = this.pages[(word - local) / PAGE_WORDS];
    let entry = page[local] >>> shift;
    if (shift + width > 32) {
      entry |= page[local + 1] << (32 - shift);
    }
    entry = width === 32 ? entry >>> 0 : entry & ((1 << width) - 1);
    return this.blocks[offset + (entry & this.kindMask)] + (entry >>> this.kindBits);
  }

  /**
   * Encode the current block, and start the next one.
   */
  protected flush(): void {
    const { blockKinds, blockValues, blocks, kinds } = this;
    const offset = this.block * this.stride;
    // Ids that are not mapped are encoded as the smallest id of the first kind
    let largest = 0;
    for (let kind = 0; kind < kinds; kind++) {
      let smallest = Number.NaN;
      for (let index = 0; index < BLOCK; index++) {
        if (blockKinds[index] === kind && !Number.isNaN(blockValues[index])) {
          if (Number.isNaN(smallest)) {
            smallest = blockValues[index];
          }
          largest = Math.max(largest, blockValues[index] - smallest);
        }
      }
      blocks[offset + kind] = Number.isNaN(smallest) ? 0 : smallest;
    }
    const width = this.kindBits + bitsFor(largest);
    if (width > 32) {
      this.flushWide(offset);
    } else {
      // Blocks take at least a word, and do not cross pages
      const words = Math.max(1, Math.ceil((BLOCK * width) / 32));
      if (this.words + words > this.pages.length * PAGE_WORDS) {
        this.words = this.pages.length * PAGE_WORDS;
        this.pages.push(new Uint32Array(PAGE_WORDS));
      }
      const page = this.pages.at(-1)!;
      const start = this.words - ((this.pages.length - 1) * PAGE_WORDS);
      blocks[offset + kinds] = (this.words * 64) + width;
      for (let index = 0; index < BLOCK; index++) {
        const value = blockValues[index];
        const kind = Number.isNaN(value) ? 0 : blockKinds[index];
        const difference = Number.isNaN(value) ? 0 : value - blocks[offset + kind];
        const entry = ((difference * (2 ** this.kindBits)) + kind) >>> 0;
        const bit = index * width;
        const word = start + (bit >>> 5);
        const shift = bit & 31;
        page[word] |= entry << shift;
        if (shift > 0 && shift + width > 32) {
          page[word + 1] |= entry >>> (32 - shift);
        }
      }
      this.words += words;
    }
    blockKinds.fill(0);
    blockValues.fill(Number.NaN);
    this.block++;
  }

  /**
   * Store the merged ids of the current block as numbers, of which those that are not shared are negative.
   */
  protected flushWide(offset: number): void {
    if (this.numWide + BLOCK > this.wide.length) {
      const wide = new Float64Array(Math.max(BLOCK, this.wide.length * 2));
      wide.set(this.wide);
      this.wide = wide;
    }
    this.blocks[offset + this.kinds] = (this.numWide * 64) + WIDE;
    for (let index = 0; index < BLOCK; index++) {
      const value = this.blockValues[index];
      this.wide[this.numWide++] = Number.isNaN(value) || this.blockKinds[index] === 0 ? value : -value;
    }
  }
}
