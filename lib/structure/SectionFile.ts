import { crc32c } from '../util/Crc';

/**
 * What identifies the HDT file of a file with data about it, such as a ranks or counts file.
 */
export interface IFileTarget {
  size: number;
  /**
   * Length of the start of the file of which the CRC is kept, such as up to the end of the HDT header.
   */
  headerLength: number;
  headerCrc: number;
}

/**
 * A section of a file, as its tag and its content.
 */
export type Section = [ number, Uint8Array ];

/**
 * Where the content of a section of a file is.
 */
export interface ISectionLocation {
  tag: number;
  start: number;
  length: number;
}

/**
 * Serialize a file of a magic number with the format version, tagged sections that each have a byte length,
 * so that unknown sections can be skipped, and the CRC-32C of all preceding bytes.
 */
export function serializeSections(magic: number[], sections: Section[]): Uint8Array<ArrayBuffer> {
  const length = magic.length + sections.reduce((sum, [ , bytes ]) => sum + 5 + bytes.length, 0) + 4;
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  bytes.set(magic, 0);
  let position = magic.length;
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
 * Find the sections of a file as written by `serializeSections`, in order.
 * @param bytes The file.
 * @param magic The magic number with the format version.
 * @param name What the file is called in errors.
 */
export function parseSections(bytes: Uint8Array, magic: number[], name: string): ISectionLocation[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < magic.length + 4 || magic.some((byte, i) => bytes[i] !== byte)) {
    throw new Error(`Invalid ${name}`);
  }
  if (view.getUint32(bytes.length - 4, true) !== crc32c(bytes, 0, bytes.length - 4)) {
    throw new Error(`Corrupt ${name}`);
  }
  const sections: ISectionLocation[] = [];
  let position = magic.length;
  while (position < bytes.length - 4) {
    const tag = bytes[position];
    const length = view.getUint32(position + 1, true);
    const start = position + 5;
    position = start + length;
    // Sections end at the CRC, which also rejects files of earlier versions without sections
    if (position > bytes.length - 4) {
      throw new Error(`Invalid ${name}`);
    }
    sections.push({ tag, start, length });
  }
  return sections;
}

/**
 * Serialize what identifies an HDT file, as its size and the length of its start (floats), and its CRC.
 */
export function serializeTarget(target: IFileTarget): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(20);
  const view = new DataView(bytes.buffer);
  view.setFloat64(0, target.size, true);
  view.setFloat64(8, target.headerLength, true);
  view.setUint32(16, target.headerCrc, true);
  return bytes;
}

/**
 * Parse what identifies an HDT file, as `serializeTarget` wrote it.
 */
export function parseTarget(view: DataView, start: number): IFileTarget {
  return {
    size: view.getFloat64(start, true),
    headerLength: view.getFloat64(start + 8, true),
    headerCrc: view.getUint32(start + 16, true),
  };
}

/**
 * If two targets identify the same file.
 */
export function sameTarget(a: IFileTarget, b: IFileTarget): boolean {
  return a.size === b.size && a.headerLength === b.headerLength && a.headerCrc === b.headerCrc;
}
