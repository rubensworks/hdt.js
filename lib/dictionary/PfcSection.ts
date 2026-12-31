import type { PageCache } from '../io/PageCache';
import { PinSet } from '../io/PageCache';
import { PAGE_OVERLAP, PagedRegion } from '../io/PagedRegion';
import type { WindowReader } from '../io/WindowReader';
import { LogArray, parseLogArrayHeader } from '../structure/LogArray';
import type { IDictionarySamples } from '../structure/RankDirectory';
import { crc8 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import type { Steps } from '../util/Steps';
import { loadedSynchronously, runSteps } from '../util/Steps';
import type { IVByteResult } from '../util/VByte';
import { decodeVByte } from '../util/VByte';

// Number of blocks that are compared at once when a lookup must wait for data
// Nodes of the top levels of the search tree of which synchronous searches keep the first strings, from node 1 on
const TOP_NODES = 4_096;
const PARALLEL_PROBES = 7;

export const PFC_TYPE = 2;
// Number of blocks per sampled first string, which speeds up lookups in resident sections
const BLOCKS_PER_SAMPLE = 16;

/**
 * Header of a serialized PFC section.
 */
export interface IPfcHeader {
  numStrings: number;
  textLength: number;
  blockSize: number;
  headerLength: number;
}

/**
 * Parse the header of a serialized Plain Front Coding section.
 */
export function parsePfcHeader(data: Uint8Array): IPfcHeader {
  if (data.length === 0) {
    throw new EndOfWindowError();
  }
  if (data[0] !== PFC_TYPE) {
    throw new Error(`Unsupported HDT dictionary section type ${data[0]}`);
  }
  const result: IVByteResult = { value: 0, position: 1 };
  const numStrings = decodeVByte(data, result.position, result).value;
  const textLength = decodeVByte(data, result.position, result).value;
  const blockSize = decodeVByte(data, result.position, result).value;
  if (data.length <= result.position) {
    throw new EndOfWindowError();
  }
  if (crc8(data, 0, result.position) !== data[result.position]) {
    throw new Error('Invalid HDT dictionary section: header CRC mismatch');
  }
  return { numStrings, textLength, blockSize, headerLength: result.position + 1 };
}

/**
 * Allocate a byte array, which is a Node.js Buffer if available for faster string decoding.
 */
function allocateBytes(length: number): Uint8Array {
  return typeof Buffer === 'undefined' ? new Uint8Array(length) : Buffer.allocUnsafe(length);
}

/**
 * Compare two byte strings, of which a prefix is smaller.
 */
function compareBytes(a: Uint8Array, b: Uint8Array): number {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    if (a[i] !== b[i]) {
      return a[i] - b[i];
    }
  }
  return a.length - b.length;
}

/**
 * Compare a null-terminated string at the given position with a key, bytewise.
 * @return Negative, zero, or positive.
 */
function compareNullTerminated(data: Uint8Array, position: number, key: Uint8Array): number {
  for (let i = 0; ; i++) {
    const byte = data[position + i];
    if (i === key.length) {
      return byte === 0 ? 0 : 1;
    }
    if (byte !== key[i]) {
      return byte - key[i];
    }
  }
}

/**
 * A dictionary section of strings, sorted and compressed with Plain Front Coding.
 * Strings are grouped in blocks, of which the first string is stored completely,
 * and the others as a VByte shared-prefix length followed by a null-terminated suffix.
 */
export class PfcSection {
  public readonly numStrings: number;
  public readonly blockSize: number;
  public readonly numBlocks: number;
  public readonly blocks: LogArray;
  public readonly text: PagedRegion;
  /**
   * If missing data is loaded synchronously, such as from local files,
   * so that searches never wait, and strings can be extracted without loading their blocks first.
   */
  public readonly synchronous: boolean;
  // Length of the prefix that the last string compared by `compareFrom` shares with the key
  private comparedPrefix = 0;
  // First strings of the blocks at the top levels of synchronous searches, by node of the search tree
  private topStrings: (Uint8Array | undefined)[] | undefined;

  private readonly decoder = new TextDecoder();
  private scratch = allocateBytes(256);
  // State of the last extracted string, so that subsequent strings in the same block can be decoded incrementally
  private cursorBlock = -1;
  private cursorIndex = 0;
  private cursorPosition = 0;
  private cursorLength = 0;
  // The bytes of the block of the cursor, which end at this position
  private cursorData: Uint8Array = this.scratch;
  private cursorEnd = 0;
  private sampleBytes: Uint8Array | undefined;
  private sampleOffsets: Float64Array | undefined;
  // Sampled keys from a ranks file, which bound remote lookups to the blocks between two samples
  private remoteSamples: IDictionarySamples | undefined;

  public constructor(header: IPfcHeader, blocks: LogArray, text: PagedRegion) {
    this.numStrings = header.numStrings;
    this.blockSize = header.blockSize;
    this.numBlocks = Math.max(0, blocks.length - 1);
    this.blocks = blocks;
    this.text = text;
    this.synchronous = text.source.readInto !== undefined;
  }

  /**
   * Read a PFC section at the given offset.
   * @param reader Reader for the whole source.
   * @param offset Offset of the section.
   * @param cache The page cache, for the text.
   * @param residentCache A non-evicting page cache, for the block offsets.
   * @param pageSize Page size.
   * @param residentSize Block offsets of at most this many bytes are loaded completely, and larger ones in pages.
   * @return The section, the total number of serialized bytes,
   * and a promise for loading the block offsets, which are kept in memory to make lookups need fewer reads,
   * unless they are too large.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    cache: PageCache,
    residentCache: PageCache,
    pageSize: number,
    residentSize: number,
  ): Promise<{ section: PfcSection; byteLength: number; loading: Promise<void> | undefined }> {
    const header = await reader.parse(offset, parsePfcHeader, 64);
    const blocksOffset = offset + header.headerLength;
    const { dataLength } = await reader.parse(blocksOffset, parseLogArrayHeader, 64);
    const resident = dataLength <= residentSize;
    const { array: blocks, byteLength: blocksLength } = resident ?
      await LogArray.read(reader, blocksOffset, residentCache, Number.POSITIVE_INFINITY) :
      await LogArray.read(reader, blocksOffset, cache, pageSize);
    const textOffset = blocksOffset + blocksLength;
    const text = new PagedRegion(reader.region.source, cache, textOffset, header.textLength, pageSize);
    return {
      section: new PfcSection(header, blocks, text),
      byteLength: textOffset + header.textLength + 4 - offset,
      loading: resident ? blocks.ensure(0, blocks.length) : undefined,
    };
  }

  /**
   * Make sure the given blocks are loaded.
   * Returns undefined if nothing had to be loaded.
   */
  public ensureBlocks(blocks: number[], pins?: PinSet): Promise<void> | undefined {
    if (this.isResident()) {
      return undefined;
    }
    const localPins = pins ?? new PinSet();
    const result = this.ensureBlocksOffsetsText(blocks, localPins);
    if (pins) {
      return result;
    }
    if (result) {
      return result.finally(() => localPins.release());
    }
    localPins.release();
    return undefined;
  }

  /**
   * Make sure the offsets of the given blocks are loaded, if they are loaded in pages, and then their text.
   */
  private ensureBlocksOffsetsText(blocks: number[], pins: PinSet): Promise<void> | undefined {
    if (this.blocks.region.resident) {
      return this.ensureBlocksText(blocks, pins);
    }
    const ranges: number[] = [];
    for (const block of blocks) {
      ranges.push(block, block + 2);
    }
    const loading = this.blocks.ensureRanges(ranges, pins);
    return loading ? loading.then(() => this.ensureBlocksText(blocks, pins)) : this.ensureBlocksText(blocks, pins);
  }

  private ensureBlocksText(blocks: number[], pins: PinSet): Promise<void> | undefined {
    const ranges: number[] = [];
    for (const block of blocks) {
      ranges.push(this.blocks.get(block), this.blocks.get(block + 1));
    }
    return this.text.ensureRanges(ranges, pins);
  }

  /**
   * Block index of the given 1-based id.
   */
  public blockOf(id: number): number {
    return Math.floor((id - 1) / this.blockSize);
  }

  /**
   * Use sampled keys of this section, if they match it, so that a lookup that must wait for data
   * only reads the blocks between two samples.
   * @return If the samples are used.
   */
  public useSamples(samples: IDictionarySamples): boolean {
    if (samples.textOffset !== this.text.start || samples.numStrings !== this.numStrings ||
      samples.textLength !== this.text.length || samples.blocksPerSample < 1 ||
      samples.separators.length !== Math.max(0, Math.ceil(this.numBlocks / samples.blocksPerSample) - 1)) {
      return false;
    }
    this.remoteSamples = samples;
    return true;
  }

  /**
   * Compute sampled keys of this section, of which samples span about the given number of text bytes.
   */
  public async computeSamples(spanBytes: number): Promise<IDictionarySamples> {
    const blocksPerSample = Math.max(1, Math.round(spanBytes / Math.max(1, this.text.length / this.numBlocks)));
    const separators: Uint8Array[] = [];
    const encoder = new TextEncoder();
    for (let block = blocksPerSample; block < this.numBlocks; block += blocksPerSample) {
      await this.ensureBlocks([ block - 1, block ]);
      const previous = encoder.encode(this.extract(block * this.blockSize));
      const first = encoder.encode(this.extract((block * this.blockSize) + 1));
      // The shortest prefix that is larger than the previous string
      let length = 0;
      while (length < previous.length && first[length] === previous[length]) {
        length++;
      }
      separators.push(first.slice(0, length + 1));
    }
    const { numStrings, text } = this;
    return { textOffset: text.start, numStrings, textLength: text.length, blocksPerSample, separators };
  }

  /**
   * The range of blocks that the candidate block of a key is in according to the samples, loading them.
   * The block before the first block of the sample is included, since a key that is not in the section
   * can be between it and the first string of the sample.
   * @return The first and last block, or undefined if the samples do not match the data.
   */
  protected* sampledRangeSteps(key: Uint8Array, pins: PinSet): Steps<[number, number] | undefined> {
    const { blocksPerSample, separators } = this.remoteSamples!;
    let low = 0;
    let high = separators.length;
    // Number of separators that are not larger than the key
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (compareBytes(separators[mid], key) <= 0) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    const sample = low;
    const first = Math.max(0, (sample * blocksPerSample) - 1);
    const last = Math.min(this.numBlocks - 1, ((sample + 1) * blocksPerSample) - 1);
    const loadingBlocks = this.blocks.ensure(first, last + 2, pins);
    if (loadingBlocks) {
      yield loadingBlocks;
    }
    const loadingText = this.text.ensure(this.blocks.get(first), this.blocks.get(last + 1), pins);
    if (loadingText) {
      yield loadingText;
    }
    if (sample > 0) {
      // The separator must be a prefix of the first string of the sample
      const separator = separators[sample - 1];
      const start = this.blocks.get(sample * blocksPerSample);
      const data = this.text.bytes(start, start + separator.length);
      if (separator.some((byte, i) => data[i] !== byte)) {
        this.remoteSamples = undefined;
        return undefined;
      }
    }
    return [ first, last ];
  }

  /**
   * If all data is loaded and can not be evicted.
   */
  public isResident(): boolean {
    return this.text.resident && this.blocks.region.resident;
  }

  /**
   * Get the string with the given 1-based id, of which the block must be loaded, unless data loads synchronously.
   */
  public extract(id: number): string {
    if (!(id >= 1 && id <= this.numStrings)) {
      throw new Error(`Invalid dictionary id ${id}, expected a value between 1 and ${this.numStrings}`);
    }
    const block = Math.floor((id - 1) / this.blockSize);
    const index = id - 1 - (block * this.blockSize);
    if (block !== this.cursorBlock || index < this.cursorIndex) {
      const { blocks, text } = this;
      if (this.synchronous && !(blocks.isLoaded(block) && blocks.isLoaded(block + 1))) {
        loadedSynchronously(blocks.ensure(block, block + 2));
      }
      const start = blocks.get(block);
      const end = blocks.get(block + 1);
      if (this.synchronous && !text.isLoaded(start, end)) {
        loadedSynchronously(text.ensure(start, end));
      }
      // From the page if possible, without a view per block
      const page = text.pageBytes(start, end);
      const offset = page ? start - (Math.floor(start / text.pageSize) * text.pageSize) : 0;
      const data = page ?? text.bytes(start, end);
      this.cursorData = data;
      this.cursorEnd = offset + end - start;
      this.cursorBlock = block;
      this.cursorIndex = 0;
      this.cursorPosition = offset;
      this.cursorLength = 0;
      this.appendSuffix(data);
    }
    while (this.cursorIndex < index) {
      this.cursorIndex++;
      const data = this.cursorData;
      // Inline VByte decoding of the shared prefix length
      let length = 0;
      let multiplier = 1;
      for (;;) {
        if (this.cursorPosition >= this.cursorEnd) {
          throw new Error(`Invalid dictionary block ${block}`);
        }
        const byte = data[this.cursorPosition++];
        length += (byte & 0x7F) * multiplier;
        if (byte & 0x80) {
          break;
        }
        multiplier *= 128;
      }
      this.cursorLength = length;
      this.appendSuffix(data);
    }
    return this.decodeScratch(this.cursorLength);
  }

  /**
   * Append the null-terminated suffix at the cursor position to the scratch buffer.
   */
  private appendSuffix(data: Uint8Array): void {
    let position = this.cursorPosition;
    let length = this.cursorLength;
    const end = this.cursorEnd;
    // The suffix can not be longer than the remainder of the block
    if (length + end - position > this.scratch.length) {
      const scratch = allocateBytes((length + end - position) * 2);
      scratch.set(this.scratch.subarray(0, length));
      this.scratch = scratch;
    }
    const scratch = this.scratch;
    while (position < end) {
      const byte = data[position];
      if (byte === 0) {
        break;
      }
      scratch[length++] = byte;
      position++;
    }
    this.cursorLength = length;
    this.cursorPosition = position + 1;
  }

  private decodeScratch(length: number): string {
    const scratch = <Uint8Array & { utf8Slice?: (start: number, end: number) => string }> this.scratch;
    return scratch.utf8Slice ? scratch.utf8Slice(0, length) : this.decoder.decode(scratch.subarray(0, length));
  }

  /**
   * Find the 1-based id of the given encoded string, loading data as needed.
   * @return The id, or 0 if not found.
   */
  public async locate(key: Uint8Array, pins?: PinSet): Promise<number> {
    const localPins = pins ?? new PinSet();
    try {
      return await runSteps(this.locateSteps(key, localPins));
    } finally {
      if (!pins) {
        localPins.release();
      }
    }
  }

  /**
   * Find the 1-based id of the given encoded string as steps, which only yield if data must be loaded.
   * @return The id, or 0 if not found.
   */
  public* locateSteps(key: Uint8Array, pins: PinSet): Steps<number> {
    const [ block, equal ] = yield* this.candidateBlockSteps(key, pins);
    if (block < 0) {
      return 0;
    }
    return equal ? (block * this.blockSize) + 1 : this.searchInBlock(block, key, false);
  }

  /**
   * Find the 1-based id of the first string that is not smaller than the given encoded string,
   * as steps which only yield if data must be loaded.
   * @return The id, or the number of strings plus one if all strings are smaller.
   */
  public* lowerBoundSteps(key: Uint8Array, pins: PinSet): Steps<number> {
    const [ block, equal ] = yield* this.candidateBlockSteps(key, pins);
    if (block < 0) {
      return 1;
    }
    return equal ? (block * this.blockSize) + 1 : this.searchInBlock(block, key, true);
  }

  /**
   * Find the id of the first string that is not smaller than the given encoded string, like `lowerBoundSteps`.
   */
  public* lowerBoundNearStartSteps(key: Uint8Array, pins: PinSet): Steps<number> {
    if (this.numBlocks > 0) {
      const loading = this.ensureBlocks([ 0 ], pins);
      if (loading) {
        yield loading;
      }
      if (this.compareBlock(0, key) >= 0) {
        return 1;
      }
    }
    return yield* this.lowerBoundSteps(key, pins);
  }

  /**
   * Find the last block of which the first string is not larger than the key,
   * as steps which only yield if data must be loaded.
   * The block stays pinned.
   * @return The block, or -1 if all are larger, and whether its first string equals the key.
   */
  protected* candidateBlockSteps(key: Uint8Array, pins: PinSet): Steps<[ number, boolean ]> {
    if (this.numBlocks === 0) {
      return [ -1, false ];
    }
    if (this.isResident()) {
      return this.candidateBlockLoaded(key);
    }
    if (this.synchronous) {
      return this.candidateBlockSynchronously(key, pins);
    }
    let low = 0;
    let high = this.numBlocks - 1;
    if (this.remoteSamples) {
      const range = yield* this.sampledRangeSteps(key, pins);
      if (range) {
        [ low, high ] = range;
      }
    }
    let candidate = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const loading = this.ensureBlocks([ mid ], pins);
      if (loading) {
        // Errors are passed on when loading the probes, which include this block
        loading.catch(() => {});
        // Since this must wait for data anyway, more blocks are compared at once to need fewer reads
        const probes = [ ...new Set([ mid, ...Array.from({ length: PARALLEL_PROBES }, (value, i) =>
          low + Math.floor(((high - low) * (i + 1)) / (PARALLEL_PROBES + 1))) ]) ]
          .sort((a, b) => a - b);
        yield this.ensureBlocks(probes, pins)!;
        for (const probe of probes) {
          const cmp = this.compareBlock(probe, key);
          if (cmp === 0) {
            return [ probe, true ];
          }
          if (cmp > 0) {
            high = probe - 1;
            break;
          }
          candidate = probe;
          low = probe + 1;
        }
        continue;
      }
      const cmp = this.compareBlock(mid, key);
      if (cmp === 0) {
        return [ mid, true ];
      }
      if (cmp < 0) {
        candidate = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return [ candidate, false ];
  }

  /**
   * Check if any string starts with the given prefix, as steps that only yield if data must be loaded.
   * @param prefix An ASCII prefix.
   * @param pins Pin set for loaded data.
   */
  public* hasPrefixSteps(prefix: string, pins: PinSet): Steps<boolean> {
    if (this.numBlocks === 0) {
      return false;
    }
    const key = new TextEncoder().encode(prefix);

    // Last block of which the first string is smaller than the prefix
    let low = 0;
    let high = this.numBlocks - 1;
    let candidate = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const loading = this.ensureBlocks([ mid ], pins);
      if (loading) {
        yield loading;
      }
      if (this.compareBlock(mid, key) < 0) {
        candidate = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    // Strings with the prefix are consecutive, so the first one is in the candidate block or starts the next one.
    // Both blocks were compared, so they are still pinned from the search.
    if (candidate < 0) {
      return this.extract(1).startsWith(prefix);
    }
    const last = Math.min(this.numStrings, ((candidate + 1) * this.blockSize) + 1);
    for (let id = (candidate * this.blockSize) + 1; id <= last; id++) {
      if (this.extract(id).startsWith(prefix)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Variant of `candidateBlockSteps` for data that is loaded synchronously,
   * which compares the key within loaded pages, without pinning every compared block.
   */
  protected candidateBlockSynchronously(key: Uint8Array, pins: PinSet): [ number, boolean ] {
    let low = 0;
    let high = this.numBlocks - 1;
    let candidate = -1;
    // Lengths of the prefixes that the key shares with the strings at both bounds,
    // of which the shortest is shared by all strings in between, so that it does not have to be compared
    let lowPrefix = 0;
    let highPrefix = 0;
    // Node of the search tree, of which the top levels are the same for every search, so their strings are kept
    let node = 1;
    const topStrings = this.topStrings ??= Array.from({ length: TOP_NODES });
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const skip = Math.min(lowPrefix, highPrefix);
      const cmp = node < TOP_NODES ?
        this.compareFrom(topStrings[node] ??= this.firstString(mid), 0, key, skip) :
        this.compareBlockSynchronously(mid, key, skip);
      if (cmp === 0) {
        return [ mid, true ];
      }
      if (cmp < 0) {
        candidate = mid;
        low = mid + 1;
        lowPrefix = this.comparedPrefix;
        node = (2 * node) + 1;
      } else {
        high = mid - 1;
        highPrefix = this.comparedPrefix;
        node *= 2;
      }
    }
    if (candidate >= 0) {
      // The candidate is searched next
      loadedSynchronously(this.ensureBlocks([ candidate ], pins));
    }
    return [ candidate, false ];
  }

  /**
   * A copy of the first string of a block with its terminator, loading its data synchronously if needed.
   */
  private firstString(block: number): Uint8Array {
    loadedSynchronously(this.blocks.ensure(block, block + 2));
    const start = this.blocks.get(block);
    const end = this.blocks.get(block + 1);
    loadedSynchronously(this.text.ensure(start, end));
    const data = this.text.bytes(start, end);
    return data.slice(0, data.indexOf(0) + 1);
  }

  /**
   * Compare the first string of a block with the given key, loading its data synchronously if needed.
   * @param block The block.
   * @param key The encoded key.
   * @param skip Length of a prefix that the string is known to share with the key.
   */
  private compareBlockSynchronously(block: number, key: Uint8Array, skip: number): number {
    const { blocks, text } = this;
    if (!blocks.isLoaded(block)) {
      loadedSynchronously(blocks.ensure(block, block + 1));
    }
    const start = blocks.get(block);
    const pageIndex = Math.floor(start / text.pageSize);
    if (!text.pages[pageIndex]) {
      loadedSynchronously(text.ensure(start, start + 1));
    }
    const offset = start - (pageIndex * text.pageSize);
    // At most the length of the key and a terminator are compared, which must be in the data of the page,
    // which can be followed by padding
    if (offset + key.length < text.pageSize + PAGE_OVERLAP) {
      return this.compareFrom(text.pages[pageIndex]!.bytes, offset, key, skip);
    }
    // The string can continue on the next page, up to the end of the block
    loadedSynchronously(blocks.ensure(block, block + 2));
    const end = blocks.get(block + 1);
    loadedSynchronously(text.ensure(start, end));
    return this.compareFrom(text.bytes(start, end), 0, key, skip);
  }

  /**
   * Compare a null-terminated string with a key from the given position on,
   * and keep the length of the prefix they share in `comparedPrefix`.
   */
  private compareFrom(data: Uint8Array, position: number, key: Uint8Array, from: number): number {
    for (let i = from; ; i++) {
      const byte = data[position + i];
      if (i === key.length) {
        this.comparedPrefix = i;
        return byte === 0 ? 0 : 1;
      }
      if (byte !== key[i]) {
        this.comparedPrefix = i;
        return byte - key[i];
      }
    }
  }

  /**
   * Synchronous variant of `candidateBlockSteps` for resident sections.
   */
  protected candidateBlockLoaded(key: Uint8Array): [ number, boolean ] {
    let low = 0;
    let high = this.numBlocks - 1;
    if (this.numBlocks > BLOCKS_PER_SAMPLE) {
      // Narrow the range of blocks via a compact array of sampled first strings
      if (!this.sampleBytes) {
        this.createSamples();
      }
      const sample = this.locateSample(key);
      if (sample < 0) {
        return [ -1, false ];
      }
      low = sample * BLOCKS_PER_SAMPLE;
      high = Math.min(this.numBlocks - 1, low + BLOCKS_PER_SAMPLE - 1);
    }
    let candidate = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const cmp = this.compareBlock(mid, key);
      if (cmp === 0) {
        return [ mid, true ];
      }
      if (cmp < 0) {
        candidate = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return [ candidate, false ];
  }

  /**
   * Create a concatenation of the first strings of every n-th block.
   */
  protected createSamples(): void {
    const text = this.text.pages[0]!.bytes;
    const count = Math.ceil(this.numBlocks / BLOCKS_PER_SAMPLE);
    const starts: number[] = [];
    const ends: number[] = [];
    let length = 0;
    for (let i = 0; i < count; i++) {
      const start = this.blocks.get(i * BLOCKS_PER_SAMPLE);
      const end = text.indexOf(0, start);
      starts.push(start);
      ends.push(end);
      length += end - start;
    }
    this.sampleBytes = new Uint8Array(length);
    this.sampleOffsets = new Float64Array(count + 1);
    let offset = 0;
    for (let i = 0; i < count; i++) {
      this.sampleOffsets[i] = offset;
      this.sampleBytes.set(text.subarray(starts[i], ends[i]), offset);
      offset += ends[i] - starts[i];
    }
    this.sampleOffsets[count] = offset;
  }

  /**
   * Find the last sample that is not larger than the given key.
   * @return The sample index, or -1 if all samples are larger.
   */
  protected locateSample(key: Uint8Array): number {
    const bytes = this.sampleBytes!;
    const offsets = this.sampleOffsets!;
    let low = 0;
    let high = offsets.length - 2;
    let candidate = -1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const start = offsets[mid];
      const length = offsets[mid + 1] - start;
      let cmp = 0;
      for (let i = 0; ; i++) {
        if (i === length || i === key.length) {
          cmp = length - key.length;
          break;
        }
        cmp = bytes[start + i] - key[i];
        if (cmp !== 0) {
          break;
        }
      }
      if (cmp <= 0) {
        candidate = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return candidate;
  }

  /**
   * Compare the first string of a loaded block with the given key.
   */
  protected compareBlock(block: number, key: Uint8Array): number {
    const start = this.blocks.get(block);
    if (this.text.resident) {
      return compareNullTerminated(this.text.pages[0]!.bytes, start, key);
    }
    return compareNullTerminated(this.text.bytes(start, this.blocks.get(block + 1)), 0, key);
  }

  /**
   * Search a key in a loaded block of which the first string is smaller than the key.
   * @param block The block.
   * @param key The encoded key.
   * @param lowerBound If the first string that is not smaller than the key must be found, instead of an equal one.
   * @return The 1-based id, or 0 if no equal string was found.
   */
  private searchInBlock(block: number, key: Uint8Array, lowerBound: boolean): number {
    const data = this.text.bytes(this.blocks.get(block), this.blocks.get(block + 1));
    const result: IVByteResult = { value: 0, position: 0 };
    // Length of the prefix shared by the previous string and the key
    let common = 0;
    while (common < key.length && data[common] === key[common]) {
      common++;
    }
    let position = data.indexOf(0) + 1;
    for (let i = 1; i < this.blockSize && position < data.length; i++) {
      const prefix = decodeVByte(data, position, result).value;
      position = result.position;
      let end = data.indexOf(0, position);
      if (end < 0) {
        end = data.length;
      }
      if (prefix < common) {
        // This string diverges earlier from the key than the previous one, so it is larger
        return lowerBound ? (block * this.blockSize) + i + 1 : 0;
      }
      if (prefix === common) {
        // Compare the suffix with the remainder of the key
        let j = 0;
        while (position + j < end && common + j < key.length && data[position + j] === key[common + j]) {
          j++;
        }
        if (position + j === end && common + j === key.length) {
          return (block * this.blockSize) + i + 1;
        }
        if (position + j < end && (common + j === key.length || data[position + j] > key[common + j])) {
          return lowerBound ? (block * this.blockSize) + i + 1 : 0;
        }
        common += j;
      }
      position = end + 1;
    }
    return lowerBound ? Math.min(this.numStrings, (block + 1) * this.blockSize) + 1 : 0;
  }
}
