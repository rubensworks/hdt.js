import { crc32c } from '../util/Crc';

// "HDTRANKS" followed by format version 1
const MAGIC = [ 0x48, 0x44, 0x54, 0x52, 0x41, 0x4E, 0x4B, 0x53, 0x01 ];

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
  const entries = new Map<number, IRankDirectoryEntry>();
  let position = MAGIC.length;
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
