import { crc32c } from '../util/Crc';

// "HDTRANKS" followed by format version 1
const MAGIC = [ 0x48, 0x44, 0x54, 0x52, 0x41, 0x4E, 0x4B, 0x53, 0x01 ];
const VERSION_2 = 0x02;
const TAG_DIRECTORIES = 1;
const TAG_OPEN_RANGES = 2;
const TAG_SAMPLES = 3;
const TAG_FILE = 4;

/**
 * The rank directory of a bitmap of a file, which is the number of ones per superblock.
 */
export interface IRankDirectoryEntry {
  /**
   * Offset of the bitmap's header in its file.
   */
  offset: number;
  bits: number;
  /**
   * The CRC-32C of the bitmap's data, as stored in its file, to recognize changed files.
   */
  crc: number;
  /**
   * Ones before each superblock, followed by the total number of ones.
   */
  superRanks: Float64Array;
}

/**
 * Serialize rank directories of the bitmaps of a file, which lets bitmaps be loaded in pages
 * without first reading them completely.
 * The format is a magic number with a version, the number of bitmaps as a little-endian 64-bit float,
 * per bitmap its offset, number of bits, CRC, and number of superblocks, followed by the number of ones
 * per superblock as 32-bit integers, and finally a CRC-32C of all preceding bytes.
 */
export function serializeRankDirectory(entries: IRankDirectoryEntry[]): Uint8Array<ArrayBuffer> {
  const length = MAGIC.length + 8 +
    entries.reduce((sum, entry) => sum + 28 + ((entry.superRanks.length - 1) * 4), 0) + 4;
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  bytes.set(MAGIC, 0);
  let position = MAGIC.length;
  view.setFloat64(position, entries.length, true);
  position += 8;
  for (const { offset, bits, crc, superRanks } of entries) {
    const supers = superRanks.length - 1;
    view.setFloat64(position, offset, true);
    view.setFloat64(position + 8, bits, true);
    view.setUint32(position + 16, crc, true);
    view.setFloat64(position + 20, supers, true);
    position += 28;
    for (let i = 0; i < supers; i++) {
      view.setUint32(position, superRanks[i + 1] - superRanks[i], true);
      position += 4;
    }
  }
  view.setUint32(position, crc32c(bytes, 0, position), true);
  return bytes;
}

/**
 * Parse rank directories of the bitmaps of a file.
 * @param bytes The serialized directories.
 * @return The directories by the offset of their bitmap.
 */
export function parseRankDirectory(bytes: Uint8Array): Map<number, IRankDirectoryEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < MAGIC.length + 12 || MAGIC.some((byte, i) => bytes[i] !== byte)) {
    throw new Error('Invalid rank directory');
  }
  if (view.getUint32(bytes.length - 4, true) !== crc32c(bytes, 0, bytes.length - 4)) {
    throw new Error('Corrupt rank directory');
  }
  return parseDirectoryEntries(view, MAGIC.length);
}

function parseDirectoryEntries(view: DataView, start: number): Map<number, IRankDirectoryEntry> {
  const entries = new Map<number, IRankDirectoryEntry>();
  let position = start;
  const count = view.getFloat64(position, true);
  position += 8;
  for (let i = 0; i < count; i++) {
    const offset = view.getFloat64(position, true);
    const bits = view.getFloat64(position + 8, true);
    const crc = view.getUint32(position + 16, true);
    const supers = view.getFloat64(position + 20, true);
    position += 28;
    const superRanks = new Float64Array(supers + 1);
    for (let j = 0; j < supers; j++) {
      superRanks[j + 1] = superRanks[j] + view.getUint32(position, true);
      position += 4;
    }
    entries.set(offset, { offset, bits, crc, superRanks });
  }
  return entries;
}

/**
 * Sampled keys of a dictionary section, which let a lookup read only the blocks between two samples.
 */
export interface IDictionarySamples {
  /**
   * Offset of the text of the section in its file.
   */
  textOffset: number;
  numStrings: number;
  textLength: number;
  blocksPerSample: number;
  /**
   * For every sample from the second on, the shortest prefix of the first string of its first block
   * that is larger than the last string of the previous block.
   */
  separators: Uint8Array[];
}

/**
 * A range that opening a file reads.
 */
export interface IOpenRange {
  start: number;
  end: number;
  /**
   * The offset of the bitmap of which this range is data, which is only read when opening if it is resident.
   */
  bitmap?: number;
}

/**
 * What identifies the file of a ranks file, which parts that depend on the whole file are checked against.
 */
export interface IRanksFileTarget {
  size: number;
  /**
   * Length of the start of the file of which the CRC is kept, such as up to the end of the HDT header.
   */
  headerLength: number;
  headerCrc: number;
}

/**
 * The contents of a ranks file, which helps reading its HDT or index file remotely.
 */
export interface IRanksFile {
  target?: IRanksFileTarget;
  directories: Map<number, IRankDirectoryEntry>;
  /**
   * The ranges that opening the file reads with default options.
   */
  openRanges?: IOpenRange[];
  samples: IDictionarySamples[];
}

/**
 * Serialize a ranks file of format version 2, which consists of tagged sections
 * that each have a byte length, so that unknown sections can be skipped, followed by a CRC-32C.
 */
export function serializeRanksFile(file: Omit<IRanksFile, 'directories'> & { directories: IRankDirectoryEntry[] }):
Uint8Array<ArrayBuffer> {
  const sections: [number, Uint8Array][] = [];
  if (file.target) {
    const bytes = new Uint8Array(20);
    const view = new DataView(bytes.buffer);
    view.setFloat64(0, file.target.size, true);
    view.setFloat64(8, file.target.headerLength, true);
    view.setUint32(16, file.target.headerCrc, true);
    sections.push([ TAG_FILE, bytes ]);
  }
  // Directories in the same layout as version 1, without magic and CRC
  const directories = serializeRankDirectory(file.directories);
  sections.push([ TAG_DIRECTORIES, directories.subarray(MAGIC.length, -4) ]);
  if (file.openRanges) {
    const bytes = new Uint8Array(8 + (file.openRanges.length * 24));
    const view = new DataView(bytes.buffer);
    view.setFloat64(0, file.openRanges.length, true);
    for (const [ i, { start, end, bitmap }] of file.openRanges.entries()) {
      view.setFloat64(8 + (i * 24), start, true);
      view.setFloat64(16 + (i * 24), end, true);
      view.setFloat64(24 + (i * 24), bitmap ?? -1, true);
    }
    sections.push([ TAG_OPEN_RANGES, bytes ]);
  }
  if (file.samples.length > 0) {
    const length = 8 + file.samples.reduce((sum, samples) => sum + 40 +
      samples.separators.reduce((total, separator) => total + 2 + separator.length, 0), 0);
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    view.setFloat64(0, file.samples.length, true);
    let position = 8;
    for (const { textOffset, numStrings, textLength, blocksPerSample, separators } of file.samples) {
      for (const [ i, value ] of [ textOffset, numStrings, textLength, blocksPerSample, separators.length ].entries()) {
        view.setFloat64(position + (i * 8), value, true);
      }
      position += 40;
      for (const separator of separators) {
        view.setUint16(position, separator.length, true);
        bytes.set(separator, position + 2);
        position += 2 + separator.length;
      }
    }
    sections.push([ TAG_SAMPLES, bytes ]);
  }
  const length = MAGIC.length + sections.reduce((sum, [ , bytes ]) => sum + 5 + bytes.length, 0) + 4;
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  bytes.set(MAGIC, 0);
  bytes[MAGIC.length - 1] = VERSION_2;
  let position = MAGIC.length;
  for (const [ tag, section ] of sections) {
    bytes[position] = tag;
    view.setUint32(position + 1, section.length, true);
    bytes.set(section, position + 5);
    position += 5 + section.length;
  }
  view.setUint32(position, crc32c(bytes, 0, position), true);
  return bytes;
}

/**
 * Parse a ranks file of format version 1 or 2.
 */
export function parseRanksFile(bytes: Uint8Array): IRanksFile {
  if (bytes.length >= MAGIC.length && bytes[MAGIC.length - 1] !== VERSION_2) {
    return { directories: parseRankDirectory(bytes), samples: []};
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < MAGIC.length + 4 || MAGIC.slice(0, -1).some((byte, i) => bytes[i] !== byte)) {
    throw new Error('Invalid rank directory');
  }
  if (view.getUint32(bytes.length - 4, true) !== crc32c(bytes, 0, bytes.length - 4)) {
    throw new Error('Corrupt rank directory');
  }
  const file: IRanksFile = { directories: new Map(), samples: []};
  let position = MAGIC.length;
  while (position < bytes.length - 4) {
    const tag = bytes[position];
    const length = view.getUint32(position + 1, true);
    const start = position + 5;
    position = start + length;
    if (tag === TAG_FILE) {
      file.target = {
        size: view.getFloat64(start, true),
        headerLength: view.getFloat64(start + 8, true),
        headerCrc: view.getUint32(start + 16, true),
      };
    } else if (tag === TAG_DIRECTORIES) {
      file.directories = parseDirectoryEntries(view, start);
    } else if (tag === TAG_OPEN_RANGES) {
      const count = view.getFloat64(start, true);
      file.openRanges = Array.from({ length: count }, (value, i) => {
        const bitmap = view.getFloat64(start + 24 + (i * 24), true);
        return {
          start: view.getFloat64(start + 8 + (i * 24), true),
          end: view.getFloat64(start + 16 + (i * 24), true),
          ...bitmap < 0 ? {} : { bitmap },
        };
      });
    } else if (tag === TAG_SAMPLES) {
      let offset = start + 8;
      for (let i = view.getFloat64(start, true); i > 0; i--) {
        const [ textOffset, numStrings, textLength, blocksPerSample, count ] =
          [ 0, 1, 2, 3, 4 ].map(j => view.getFloat64(offset + (j * 8), true));
        offset += 40;
        const separators: Uint8Array[] = [];
        for (let j = 0; j < count; j++) {
          const separatorLength = view.getUint16(offset, true);
          separators.push(bytes.slice(offset + 2, offset + 2 + separatorLength));
          offset += 2 + separatorLength;
        }
        file.samples.push({ textOffset, numStrings, textLength, blocksPerSample, separators });
      }
    }
  }
  return file;
}
