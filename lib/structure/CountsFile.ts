import type { IFileTarget } from './SectionFile';
import { parseSections, parseTarget, serializeSections, serializeTarget } from './SectionFile';

// "HDTCOUNT" followed by format version 1
const MAGIC = [ 0x48, 0x44, 0x54, 0x43, 0x4F, 0x55, 0x4E, 0x54, 0x01 ];
const TAG_FILE = 1;
const TAG_PREDICATES = 2;

/**
 * The numbers of distinct subjects and objects of each predicate, at the id of the predicate minus one.
 */
export interface IPredicateCounts {
  subjects: Float64Array;
  objects: Float64Array;
}

/**
 * The contents of a counts file, which holds the distinct subjects and objects of each predicate of an HDT file.
 */
export interface ICountsFile {
  target: IFileTarget;
  numTriples: number;
  counts: IPredicateCounts;
}

/**
 * Serialize a counts file, which consists of a magic number with the format version, tagged sections
 * that each have a byte length, so that unknown sections can be skipped, and a CRC-32C.
 */
export function serializeCountsFile(file: ICountsFile): Uint8Array<ArrayBuffer> {
  const { subjects, objects } = file.counts;
  const bytes = new Uint8Array(16 + (subjects.length * 16));
  const view = new DataView(bytes.buffer);
  view.setFloat64(0, file.numTriples, true);
  view.setFloat64(8, subjects.length, true);
  for (const [ i, subject ] of subjects.entries()) {
    view.setFloat64(16 + (i * 16), subject, true);
    view.setFloat64(24 + (i * 16), objects[i], true);
  }
  return serializeSections(MAGIC, [[ TAG_FILE, serializeTarget(file.target) ], [ TAG_PREDICATES, bytes ]]);
}

/**
 * Parse a counts file.
 */
export function parseCountsFile(bytes: Uint8Array): ICountsFile {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let target: IFileTarget | undefined;
  let numTriples = 0;
  let counts: IPredicateCounts | undefined;
  for (const { tag, start, length } of parseSections(bytes, MAGIC, 'counts file')) {
    if (tag === TAG_FILE) {
      target = parseTarget(view, start);
    } else if (tag === TAG_PREDICATES) {
      numTriples = view.getFloat64(start, true);
      const numPredicates = view.getFloat64(start + 8, true);
      if (length !== 16 + (numPredicates * 16)) {
        throw new Error('Invalid counts file');
      }
      counts = { subjects: new Float64Array(numPredicates), objects: new Float64Array(numPredicates) };
      for (let i = 0; i < numPredicates; i++) {
        counts.subjects[i] = view.getFloat64(start + 16 + (i * 16), true);
        counts.objects[i] = view.getFloat64(start + 24 + (i * 16), true);
      }
    }
  }
  if (!target || !counts) {
    throw new Error('Invalid counts file');
  }
  return { target, numTriples, counts };
}
