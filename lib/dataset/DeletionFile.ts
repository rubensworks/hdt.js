import { crc32c } from '../util/Crc';

// "HDTDEL" followed by format version 1 and a reserved byte
const MAGIC = [ 0x48, 0x44, 0x54, 0x44, 0x45, 0x4C, 0x01, 0x00 ];
const HEADER_LENGTH = MAGIC.length + 8;

/**
 * Serialize the positions of deleted triples of a segment.
 * The format is a magic number, the number of positions as a little-endian 64-bit float,
 * the positions as such floats, and a CRC-32C of all preceding bytes.
 */
export function serializeDeletions(positions: number[]): Uint8Array {
  const bytes = new Uint8Array(HEADER_LENGTH + (positions.length * 8) + 4);
  const view = new DataView(bytes.buffer);
  bytes.set(MAGIC, 0);
  view.setFloat64(MAGIC.length, positions.length, true);
  for (const [ i, position ] of positions.entries()) {
    view.setFloat64(HEADER_LENGTH + (i * 8), position, true);
  }
  view.setUint32(bytes.length - 4, crc32c(bytes, 0, bytes.length - 4), true);
  return bytes;
}

/**
 * Parse the positions of deleted triples of a segment.
 * @param bytes The file contents.
 * @param name The name of the file, for errors.
 */
export function parseDeletions(bytes: Uint8Array, name: string): number[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < HEADER_LENGTH + 4 || MAGIC.some((byte, i) => bytes[i] !== byte)) {
    throw new Error(`Invalid deletion file ${name}`);
  }
  const count = view.getFloat64(MAGIC.length, true);
  if (bytes.length !== HEADER_LENGTH + (count * 8) + 4 ||
    view.getUint32(bytes.length - 4, true) !== crc32c(bytes, 0, bytes.length - 4)) {
    throw new Error(`Corrupt deletion file ${name}`);
  }
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    positions.push(view.getFloat64(HEADER_LENGTH + (i * 8), true));
  }
  return positions;
}
