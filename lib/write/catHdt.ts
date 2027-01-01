import type * as RDF from '@rdfjs/types';
import { TripleComponentRole } from '../dictionary/FourSectionDictionary';
import { HdtDocument } from '../HdtDocument';
import { PageCache, PinSet } from '../io/PageCache';
import { PagedRegion } from '../io/PagedRegion';
import { Bitmap } from '../structure/Bitmap';
import { EliasFano } from '../structure/EliasFano';
import { LogArray } from '../structure/LogArray';
import type { BitmapTriples } from '../triples/BitmapTriples';
import { TripleDeletions } from '../triples/TripleDeletions';
import { bitsFor } from '../util/Bits';
import type { Steps } from '../util/Steps';
import { allSteps, loadSteps, runSteps } from '../util/Steps';
import type { QuadSource } from './buildHdt';
import { addQuad, buildHdt, consumeQuads } from './buildHdt';
import type { IChunkStorage, ITemporaryFile } from './ChunkStorage';
import { DictionaryBuilder } from './DictionaryBuilder';
import { compareBytes, PfcCursor } from './PfcCursor';
import { PfcWriter } from './PfcWriter';
import { BitmapStream, LogArrayStream } from './StreamedParts';
import type { IBitmapTriplesParts } from './TriplesBuilder';
import { TriplesBuilder } from './TriplesBuilder';
import type { IDictionaryWriters, IHdtHeaderOptions, ISerializedTriples } from './writeHdt';
import { writeHdt } from './writeHdt';

/**
 * Maps 1-based local ids of a dictionary section of an input to ids of the merged dictionary.
 */
export type IdMap = Int32Array | Float64Array;

/**
 * A map of ids of a dictionary section of an input, as an array, or compact.
 */
export type SectionIdMap = IdMap | CompactIdMap;

/**
 * The merged dictionary, and per input how its ids map to merged ids.
 */
interface IMergedDictionary {
  writers: IDictionaryWriters;
  numShared: number;
  numSubjects: number;
  numObjects: number;
  numPredicates: number;
  shared: SectionIdMap[];
  subjects: SectionIdMap[];
  objects: SectionIdMap[];
  predicates: IdMap[];
}

const TWO_POW_32 = 4_294_967_296;
// Predicates scanned per load when finding which terms are still used
const USAGE_CHUNK = 65_536;
const SHARED = 0;
const SUBJECTS = 1;
const OBJECTS = 2;

interface ICursorEntry {
  cursor: PfcCursor;
  input: number;
  kind: number;
}

/**
 * Options for merging HDT files.
 */
export interface ICatHdtOptions extends IHdtHeaderOptions {
  /**
   * Quads to delete from the documents, before inserting.
   * Graphs are ignored, quads that are not in the documents are skipped, and variables are not allowed.
   */
  delete?: QuadSource;
  /**
   * Quads to insert, after deleting, which are collected in memory.
   * Graphs are ignored.
   */
  insert?: QuadSource;
  /**
   * Storage for the parts of the result while merging, such as temporary files with `ChunkStorageFile`,
   * so that memory does not grow with the size of the result. By default, they are kept in memory.
   */
  storage?: IChunkStorage;
  /**
   * The bytes that arrays that map the ids of the terms of the documents to merged ids may take,
   * beyond which the maps are compact, which take several times less memory but make merging slower.
   * This only chooses between the two kinds of maps: compact maps take about a byte per id, whatever this is.
   * By default, they are arrays.
   */
  maxIdMapBytes?: number;
}

/**
 * Which terms of a document are still used as subject, predicate, or object, by ids of that role.
 */
interface IUsage {
  subjects: Uint8Array;
  predicates: Uint8Array;
  objects: Uint8Array;
}

/**
 * Merge HDT documents into one HDT file, as their union, optionally after deleting and inserting quads.
 * Equal terms are merged, including blank nodes with the same label, and duplicate triples are removed.
 * The result is the same as writing all triples of the documents, without the deleted and with the inserted ones,
 * at once.
 * @param documents The documents, which may be read from any source.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* catHdt(
  documents: HdtDocument[],
  options: ICatHdtOptions = {},
): AsyncGenerator<Uint8Array> {
  // All triples are read, so bitmaps are loaded completely
  const inputs = await Promise.all(documents.map(document => document.withResidentTriples()));
  // Triples that are deleted from views of documents are not merged either
  const deletions: (TripleDeletions | undefined)[] = documents.map(document => document.deletions);
  if (options.delete) {
    await findDeletions(inputs, options.delete, deletions);
  }
  if (options.insert) {
    // Inserted quads are not deleted
    inputs.push(await createDocument(options.insert));
    deletions.push(undefined);
  }
  const usages: (IUsage | undefined)[] = [];
  for (const [ input, deleted ] of deletions.entries()) {
    usages.push(deleted ? await findUsage(inputs[input], deleted) : undefined);
  }
  const files: ITemporaryFile[] = [];
  const createFile = options.storage?.createFile;
  const create = createFile ?
    async(): Promise<ITemporaryFile> => {
      const file = await createFile.call(options.storage);
      files.push(file);
      return file;
    } :
    undefined;
  try {
    const dictionary = await mergeDictionaries(inputs, usages, create, options.maxIdMapBytes);
    const parts = await mergeTriples(inputs, dictionary, deletions, usages, create);
    yield* writeHdt(dictionary.writers, parts, options);
  } finally {
    for (const file of files) {
      await file.remove();
    }
  }
}

/**
 * Create a document in memory from quads.
 */
async function createDocument(quads: QuadSource): Promise<HdtDocument> {
  const dictionary = new DictionaryBuilder();
  const triples = new TriplesBuilder();
  await consumeQuads(quads, (quad) => {
    addQuad(dictionary, triples, quad);
  });
  const parts: Uint8Array[] = [];
  let length = 0;
  for await (const part of buildHdt(dictionary, triples, {})) {
    parts.push(new Uint8Array(part));
    length += part.length;
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return HdtDocument.fromBuffer(bytes, { index: false, generateIndex: false });
}

/**
 * Find the positions of the triples of documents that must be deleted.
 * @param documents The documents.
 * @param quads The quads to delete.
 * @param deletions Per document, a bitmap of deleted triples, or undefined if none are deleted, which is extended.
 */
async function findDeletions(
  documents: HdtDocument[],
  quads: QuadSource,
  deletions: (TripleDeletions | undefined)[],
): Promise<void> {
  const found: number[][] = documents.map(() => []);
  await consumeQuads(quads, async(quad) => {
    for (const [ input, document ] of documents.entries()) {
      const positions = await findTriplePositions(document, quad);
      if (!positions) {
        throw new Error('Deleted quads cannot contain variables');
      }
      found[input].push(...positions);
    }
  });
  for (const [ input, document ] of documents.entries()) {
    if (found[input].length > 0) {
      deletions[input] = await (deletions[input] ?? TripleDeletions.empty(document.triples))
        .with(document.triples, found[input]);
    }
  }
}

/**
 * Find the positions in the SPO order of the triples of a file that are equal to a quad,
 * of which there can be multiple, since equal literals can have multiple ids.
 * Deleted triples of views are found as well.
 * @return The positions, or undefined if the quad contains variables.
 */
export async function findTriplePositions(document: HdtDocument, quad: RDF.Quad): Promise<number[] | undefined> {
  const [ subjects, predicates, objects ] = await Promise.all([
    document.termToIds(quad.subject, TripleComponentRole.subject),
    document.termToIds(quad.predicate, TripleComponentRole.predicate),
    document.termToIds(quad.object, TripleComponentRole.object),
  ]);
  if (!subjects || !predicates || !objects) {
    return undefined;
  }
  const positions: number[] = [];
  const pins = new PinSet();
  try {
    for (const subject of subjects) {
      for (const predicate of predicates) {
        for (const object of objects) {
          const position = await runSteps(findTripleSteps(document.triples, subject, predicate, object, pins));
          if (position >= 0) {
            positions.push(position);
          }
        }
      }
    }
  } finally {
    pins.release();
  }
  return positions;
}

/**
 * Find the position in a target document of the triple at a position in the SPO order of a source document,
 * via the exact strings of its terms, so that equal literals with different strings stay distinct.
 * @return The position, or -1 if the triple does not occur in the target document.
 */
export async function findTripleOf(source: HdtDocument, position: number, target: HdtDocument): Promise<number> {
  const pins = new PinSet();
  try {
    return await runSteps(findTripleOfSteps(source, position, target, pins));
  } finally {
    pins.release();
  }
}

function* findTripleOfSteps(source: HdtDocument, position: number, target: HdtDocument, pins: PinSet): Steps<number> {
  const { triples, dictionary } = source;
  yield* loadSteps(triples.bitmapZ.ensureBits(Math.max(0, position - 1), position, pins));
  const y = triples.yOfZ(position);
  yield* loadSteps(triples.bitmapY.ensureBits(Math.max(0, y - 1), y, pins));
  yield* loadSteps(triples.arrayY.ensure(y, y + 1, pins));
  yield* loadSteps(triples.arrayZ.ensure(position, position + 1, pins));
  const ids = [ triples.subjectOfY(y), triples.arrayY.get(y), triples.arrayZ.get(position) ];
  const strings: string[] = [];
  for (const [ role, id ] of ids.entries()) {
    yield* loadSteps(dictionary.ensureIds([ id ], 1, role, pins));
    strings.push(dictionary.idToString(id, role));
  }
  const [ subject, predicate, object ] = yield* allSteps(strings
    .map((value, role) => target.dictionary.stringToIdSteps(value, role, pins)));
  if (subject === 0 || predicate === 0 || object === 0) {
    return -1;
  }
  return yield* findTripleSteps(target.triples, subject, predicate, object, pins);
}

/**
 * Find the position of a triple of ids, or -1 if it does not occur.
 */
function* findTripleSteps(
  triples: BitmapTriples,
  subject: number,
  predicate: number,
  object: number,
  pins: PinSet,
): Steps<number> {
  yield* loadSteps(triples.ensureYRange(subject, subject + 1, pins));
  const yFrom = triples.yStart(subject);
  const yTo = triples.yRangeEnd(subject, subject + 1, yFrom);
  const y = yield* triples.arrayY.binarySearchSteps(predicate, yFrom, yTo, pins);
  if (y < 0) {
    return -1;
  }
  yield* loadSteps(triples.ensureZRange(y, y + 1, pins));
  const zFrom = triples.zStart(y);
  return yield* triples.arrayZ.binarySearchSteps(object, zFrom, triples.zRangeEnd(y, y + 1, zFrom), pins);
}

/**
 * Find which terms of a document are still used by triples that are not deleted.
 */
async function findUsage(document: HdtDocument, deleted: TripleDeletions): Promise<IUsage> {
  const { triples, dictionary } = document;
  const { arrayY, arrayZ, bitmapY, bitmapZ } = triples;
  const usage: IUsage = {
    subjects: new Uint8Array(dictionary.numSubjects + 1),
    predicates: new Uint8Array(dictionary.numPredicates + 1),
    objects: new Uint8Array(dictionary.numObjects + 1),
  };
  const numY = arrayY.length;
  let subject = 1;
  let yListEnd = bitmapY.nextOne(0);
  let z = 0;
  // The next deleted position, which deletions find faster than checking every position
  let nextDeleted = deleted.next(0);
  const pins = new PinSet();
  try {
    for (let yFrom = 0; yFrom < numY; yFrom += USAGE_CHUNK) {
      const yTo = Math.min(numY, yFrom + USAGE_CHUNK);
      const loadingY = arrayY.ensure(yFrom, yTo, pins);
      const loadingZ = arrayZ.ensure(z, triples.zStart(yTo), pins);
      if (loadingY ?? loadingZ) {
        await Promise.all([ loadingY, loadingZ ]);
      }
      for (let y = yFrom; y < yTo; y++) {
        const predicate = arrayY.get(y);
        const zTo = bitmapZ.nextOne(z) + 1;
        for (; z < zTo; z++) {
          if (z === nextDeleted) {
            nextDeleted = deleted.next(z + 1);
          } else {
            usage.subjects[subject] = 1;
            usage.predicates[predicate] = 1;
            usage.objects[arrayZ.get(z)] = 1;
          }
        }
        if (y === yListEnd) {
          subject++;
          yListEnd = bitmapY.nextOne(y + 1);
        }
      }
      pins.release();
    }
  } finally {
    pins.release();
  }
  return usage;
}

/**
 * Merge the dictionaries of documents, in one pass over each of their sections.
 * @param documents The documents.
 * @param usages Per document, the terms that are still used, or undefined if all are.
 * @param create Creates temporary files for the merged sections, or undefined to keep them in memory.
 * @param maxIdMapBytes The bytes that arrays that map ids may take, beyond which the maps are compact.
 */
export async function mergeDictionaries(
  documents: HdtDocument[],
  usages: (IUsage | undefined)[],
  create?: () => Promise<ITemporaryFile>,
  maxIdMapBytes = Number.POSITIVE_INFINITY,
): Promise<IMergedDictionary> {
  const sections: PfcWriter[] = [];
  for (let section = 0; section < 4; section++) {
    sections.push(new PfcWriter(create ? { text: await create(), offsets: await create() } : undefined));
  }
  const writers = <IDictionaryWriters> sections;
  const total = documents.reduce((sum, { dictionary }) =>
    sum + dictionary.shared.numStrings + dictionary.subjects.numStrings + dictionary.objects.numStrings, 0);
  const arrayBytes = (total + (3 * documents.length)) * idArrayFor(total).BYTES_PER_ELEMENT;
  const positions = arrayBytes > maxIdMapBytes ? new MergedPositions(total) : undefined;
  const maps: SectionIdMap[][] = [[], [], []];
  const predicates: IdMap[] = [];
  const nodeEntries: ICursorEntry[] = [];
  const predicateEntries: ICursorEntry[] = [];
  for (const [ input, { dictionary }] of documents.entries()) {
    for (const [ kind, section ] of [ dictionary.shared, dictionary.subjects, dictionary.objects ].entries()) {
      maps[kind].push(positions ?
        new CompactIdMap(section.numStrings, total + 1, positions) :
        createIdMap(section.numStrings, total));
      nodeEntries.push({ cursor: new PfcCursor(section), input, kind });
    }
    predicates.push(createIdMap(dictionary.predicates.numStrings, total));
    predicateEntries.push({ cursor: new PfcCursor(dictionary.predicates), input, kind: 0 });
  }

  // A term is shared if it is a subject in any document and an object in any document.
  // Ids of terms that are not shared are stored negatively until the number of shared terms is known.
  let numShared = 0;
  let numSubjects = 0;
  let numObjects = 0;
  await mergeCursors(nodeEntries, (bytes, group) => {
    let subject = false;
    let object = false;
    for (const { cursor, input, kind } of group) {
      const usage = usages[input];
      // Ids of shared terms are the same for subjects and objects, and others follow them
      const id = kind === SHARED ? cursor.id : documents[input].dictionary.numShared + cursor.id;
      subject ||= kind !== OBJECTS && (!usage || usage.subjects[id] === 1);
      object ||= kind !== SUBJECTS && (!usage || usage.objects[id] === 1);
    }
    let id: number;
    if (!subject && !object) {
      // Only used by deleted triples, at the last position in compact maps, which have a position for each id
      if (positions) {
        for (const { input, kind } of group) {
          (<CompactIdMap> maps[kind][input]).push(positions.length);
        }
      }
      return;
    }
    if (subject && object) {
      writers[0].add(bytes);
      id = ++numShared;
    } else if (subject) {
      writers[1].add(bytes);
      id = -(++numSubjects);
    } else {
      writers[3].add(bytes);
      id = -(++numObjects);
    }
    if (positions) {
      const position = positions.add(subject, object);
      for (const { input, kind } of group) {
        (<CompactIdMap> maps[kind][input]).push(position);
      }
      return;
    }
    for (const { cursor, input, kind } of group) {
      (<IdMap> maps[kind][input])[cursor.id] = id;
    }
  });
  if (positions) {
    positions.finish();
  } else {
    for (const map of <IdMap[]> [ ...maps[SHARED], ...maps[SUBJECTS], ...maps[OBJECTS] ]) {
      for (let i = 1; i < map.length; i++) {
        if (map[i] < 0) {
          map[i] = numShared - map[i];
        }
      }
    }
  }

  let numPredicates = 0;
  await mergeCursors(predicateEntries, (bytes, group) => {
    if (!group.some(({ cursor, input }) => !usages[input] || usages[input].predicates[cursor.id] === 1)) {
      return;
    }
    writers[2].add(bytes);
    numPredicates++;
    for (const { cursor, input } of group) {
      predicates[input][cursor.id] = numPredicates;
    }
  });

  return {
    writers,
    numShared,
    numSubjects,
    numObjects,
    numPredicates,
    shared: maps[SHARED],
    subjects: maps[SUBJECTS],
    objects: maps[OBJECTS],
    predicates,
  };
}

/**
 * Create a map of 1-based local ids to merged ids, which are smaller than the given maximum.
 * Ids that are not shared are stored as negative numbers while merging.
 */
export function createIdMap(length: number, maximum: number): IdMap {
  return new (idArrayFor(maximum))(length + 1);
}

/**
 * The kind of array for ids that are smaller than the given maximum.
 */
function idArrayFor(maximum: number): Int32ArrayConstructor | Float64ArrayConstructor {
  return maximum < 2_147_483_647 ? Int32Array : Float64Array;
}

/**
 * The sections of merged terms, by their positions in the order of all merged terms, from which compact maps
 * derive merged ids.
 */
class MergedPositions {
  public length = 0;
  private sharedWords: Uint32Array;
  private objectWords: Uint32Array;
  private readonly maxWords: number;
  private shared = new Bitmap(0, new Uint32Array(1));
  private objects = this.shared;
  private numShared = 0;

  /**
   * @param capacity The maximum number of merged terms.
   */
  public constructor(capacity: number) {
    // Bitmaps grow with the merged terms, which are fewer than the terms of all documents where these share terms
    this.maxWords = Math.ceil((capacity + 1) / 32) + 2;
    this.sharedWords = new Uint32Array(Math.min(this.maxWords, 16));
    this.objectWords = new Uint32Array(this.sharedWords.length);
  }

  /**
   * Add the next merged term, which is shared if it is both a subject and an object, and return its position.
   */
  public add(subject: boolean, object: boolean): number {
    const position = ++this.length;
    const bit = position & 31;
    const word = (position - bit) / 32;
    // Bitmaps have two words beyond their bits
    if (word + 3 > this.sharedWords.length) {
      this.grow(word + 3);
    }
    if (object) {
      (subject ? this.sharedWords : this.objectWords)[word] |= 1 << bit;
    }
    return position;
  }

  /**
   * Count the terms per section, once all are added.
   */
  public finish(): void {
    this.shared = Bitmap.create(this.length + 1, this.sharedWords);
    this.objects = Bitmap.create(this.length + 1, this.objectWords);
    this.numShared = this.shared.ones;
  }

  /**
   * The merged id of the term at the given position.
   */
  public id(position: number): number {
    const { shared, objects } = this;
    if (shared.access(position)) {
      return shared.rank1(position);
    }
    if (objects.access(position)) {
      return this.numShared + objects.rank1(position);
    }
    return this.numShared + position - shared.rank1(position) - objects.rank1(position);
  }

  private grow(words: number): void {
    const length = Math.min(this.maxWords, Math.max(words, this.sharedWords.length * 2));
    const sharedWords = new Uint32Array(length);
    sharedWords.set(this.sharedWords);
    this.sharedWords = sharedWords;
    const objectWords = new Uint32Array(length);
    objectWords.set(this.objectWords);
    this.objectWords = objectWords;
  }
}

/**
 * A map of 1-based local ids of a dictionary section of an input to merged ids, which takes a few bits per id,
 * by the positions of their terms among all merged terms, which increase with the local ids.
 */
export class CompactIdMap {
  private readonly positions: EliasFano;
  private readonly merged: MergedPositions;

  /**
   * @param length The number of ids.
   * @param universe A number larger than all positions.
   * @param merged The positions of all merged terms.
   */
  public constructor(length: number, universe: number, merged: MergedPositions) {
    this.positions = new EliasFano(length, universe);
    this.merged = merged;
  }

  /**
   * Map the next id to the term at the given position.
   */
  public push(position: number): void {
    this.positions.push(position);
  }

  /**
   * The merged id of the given id.
   */
  public get(id: number): number {
    return this.merged.id(this.positions.get(id - 1));
  }
}

/**
 * Visit the distinct strings of sorted cursors in order, with the cursors that are at each of them.
 */
async function mergeCursors(
  entries: ICursorEntry[],
  visit: (bytes: Uint8Array, group: ICursorEntry[]) => void,
): Promise<void> {
  const heap = new Heap<ICursorEntry>((left, right) => compareBytes(left.cursor.bytes, right.cursor.bytes));
  for (const entry of entries) {
    if (await entry.cursor.next()) {
      heap.push(entry);
    }
  }
  let current = new Uint8Array(256);
  const group: ICursorEntry[] = [];
  while (heap.size > 0) {
    const first = heap.peek();
    const { bytes } = first.cursor;
    if (bytes.length > current.length) {
      current = new Uint8Array(bytes.length * 2);
    }
    current.set(bytes);
    const value = current.subarray(0, bytes.length);
    group.length = 0;
    // Strings that occur in a single cursor stay on top of the heap, which only needs to be updated
    if (heap.topIsUnique()) {
      group.push(first);
      visit(value, group);
      let next = first.cursor.next();
      if (next !== true && next !== false) {
        next = await next;
      }
      if (next) {
        heap.update();
      } else {
        heap.pop();
      }
      continue;
    }
    while (heap.size > 0 && compareBytes(heap.peek().cursor.bytes, value) === 0) {
      group.push(heap.pop());
    }
    visit(value, group);
    for (const entry of group) {
      let next = entry.cursor.next();
      if (next !== true && next !== false) {
        next = await next;
      }
      if (next) {
        heap.push(entry);
      }
    }
  }
}

/**
 * A cursor over the subjects of a document that map to merged ids in increasing order.
 */
interface ISubjectCursor {
  input: number;
  /**
   * The current subject id of the document.
   */
  subject: number;
  /**
   * The merged id of the current subject.
   */
  merged: number;
  end: number;
  /**
   * The local ids of the subjects and their merged ids, or undefined for shared subjects.
   */
  map: SectionIdMap;
  offset: number;
  /**
   * If the merged ids must be shared, or not, or either.
   */
  shared: boolean | undefined;
  /**
   * The subjects that still have triples, or undefined if all do.
   */
  used: Uint8Array | undefined;
}

/**
 * Merge the triples of documents into bitmap triples, given the merged dictionary.
 */
export async function mergeTriples(
  documents: HdtDocument[],
  dictionary: IMergedDictionary,
  deletions: (TripleDeletions | undefined)[],
  usages: (IUsage | undefined)[],
  create?: () => Promise<ITemporaryFile>,
): Promise<IBitmapTriplesParts | ISerializedTriples> {
  const { numShared } = dictionary;
  const heap = new Heap<ISubjectCursor>((left, right) => left.merged - right.merged);
  for (const [ input, document ] of documents.entries()) {
    const local = document.dictionary.numShared;
    const subjects = document.dictionary.subjects.numStrings;
    const used = usages[input]?.subjects;
    // Shared subjects stay shared, unless they are no longer objects after deleting triples,
    // while other subjects become shared or not, each in their own order
    for (const cursor of [
      ...used ?
          [
            { map: dictionary.shared[input], offset: 0, end: local, shared: true },
            { map: dictionary.shared[input], offset: 0, end: local, shared: false },
          ] :
          [{ map: dictionary.shared[input], offset: 0, end: local, shared: undefined }],
      { map: dictionary.subjects[input], offset: local, end: local + subjects, shared: true },
      { map: dictionary.subjects[input], offset: local, end: local + subjects, shared: false },
    ]) {
      const subjectCursor: ISubjectCursor = { input, subject: cursor.offset, merged: 0, used, ...cursor };
      if (advanceSubject(subjectCursor, numShared)) {
        heap.push(subjectCursor);
      }
    }
  }

  const output = new TriplesOutput(
    dictionary.numPredicates,
    numShared + dictionary.numObjects,
    create ?
        { ys: await create(), zs: await create(), yEnds: await create(), zEnds: await create() } :
      undefined,
  );
  const group: ISubjectCursor[] = [];
  const pins = new PinSet();
  try {
    while (heap.size > 0) {
      group.length = 0;
      // Subjects of a single document stay on top of the heap, which only needs to be updated
      const unique = heap.topIsUnique();
      group.push(unique ? heap.peek() : heap.pop());
      const merged = group[0].merged;
      if (!unique) {
        while (heap.size > 0 && heap.peek().merged === merged) {
          group.push(heap.pop());
        }
      }
      for (const cursor of group) {
        const { triples } = documents[cursor.input];
        const yFrom = triples.yStart(cursor.subject);
        const yTo = triples.yEndFrom(yFrom);
        const loading = ensureSubject(triples, yFrom, yTo, pins);
        if (loading) {
          await loading;
        }
        output.addSubjectTriples(
          triples,
          yFrom,
          yTo,
          dictionary.predicates[cursor.input],
          dictionary.shared[cursor.input],
          dictionary.objects[cursor.input],
          documents[cursor.input].dictionary.numShared,
          deletions[cursor.input],
        );
        if (!unique && advanceSubject(cursor, numShared)) {
          heap.push(cursor);
        } else if (unique) {
          if (advanceSubject(cursor, numShared)) {
            heap.update();
          } else {
            heap.pop();
          }
        }
      }
      output.endSubject();
      pins.release();
    }
  } finally {
    pins.release();
  }
  return output.build();
}

/**
 * Move a subject cursor to its next subject, if any.
 */
function advanceSubject(cursor: ISubjectCursor, numShared: number): boolean {
  const { map, offset, end, shared, used } = cursor;
  while (cursor.subject < end) {
    cursor.subject++;
    if (used && used[cursor.subject] === 0) {
      continue;
    }
    const merged = map instanceof CompactIdMap ? map.get(cursor.subject - offset) : map[cursor.subject - offset];
    if (shared === undefined || (merged <= numShared) === shared) {
      cursor.merged = merged;
      return true;
    }
  }
  return false;
}

/**
 * Make sure the triples of a subject are loaded.
 */
function ensureSubject(triples: BitmapTriples, yFrom: number, yTo: number, pins: PinSet): Promise<unknown> | undefined {
  const loadingY = triples.arrayY.ensure(yFrom, yTo, pins);
  const loadingZ = triples.arrayZ.ensure(triples.zStart(yFrom), triples.zEnd(yTo - 1), pins);
  return loadingY ?? loadingZ ? Promise.all([ loadingY, loadingZ ]) : undefined;
}

/**
 * Temporary files for the parts of merged triples, and to create more.
 */
export interface ITriplesFiles {
  ys: ITemporaryFile;
  zs: ITemporaryFile;
  yEnds: ITemporaryFile;
  zEnds: ITemporaryFile;
}

/**
 * Collects merged triples per subject, and converts them into bitmap triples.
 */
export class TriplesOutput {
  private readonly predicateBits: number;
  private readonly packed: boolean;
  private readonly objectRange: number;
  // Predicates and objects of the current subject
  private predicates = new Float64Array(64);
  private objects = new Float64Array(64);
  private keys = new Float64Array(64);
  private length = 0;
  // Bitmap triples, which are compact while they grow, or written to temporary files
  private readonly ys: LogArrayWriter | LogArrayStream;
  private readonly zs: LogArrayWriter | LogArrayStream;
  private readonly yEnds: BitmapWriter | BitmapStream;
  private readonly zEnds: BitmapWriter | BitmapStream;
  private readonly files: ITriplesFiles | undefined;

  /**
   * @param numPredicates The number of predicates.
   * @param numObjects The number of objects.
   * @param files Temporary files for the parts, or undefined to keep them in memory.
   */
  public constructor(numPredicates: number, numObjects: number, files?: ITriplesFiles) {
    this.predicateBits = bitsFor(numPredicates);
    this.files = files;
    // Predicates and objects use the bits of the largest id
    if (files) {
      this.ys = new LogArrayStream(this.predicateBits, files.ys);
      this.zs = new LogArrayStream(bitsFor(numObjects), files.zs);
      this.yEnds = new BitmapStream(files.yEnds);
      this.zEnds = new BitmapStream(files.zEnds);
    } else {
      this.ys = new LogArrayWriter(this.predicateBits);
      this.zs = new LogArrayWriter(bitsFor(numObjects));
      this.yEnds = new BitmapWriter();
      this.zEnds = new BitmapWriter();
    }
    this.objectRange = numObjects + 1;
    // Pairs of predicates and objects are sorted as single numbers if they fit
    this.packed = (numPredicates + 1) * this.objectRange < Number.MAX_SAFE_INTEGER;
  }

  /**
   * Add the triples of a subject of a document, mapped to merged ids.
   */
  public addSubjectTriples(
    triples: BitmapTriples,
    yFrom: number,
    yTo: number,
    predicateMap: IdMap,
    sharedMap: SectionIdMap,
    objectMap: SectionIdMap,
    numShared: number,
    deleted?: TripleDeletions,
  ): void {
    const { arrayY, arrayZ } = triples;
    let zTo = triples.zStart(yFrom);
    // The next deleted position, which deletions find faster than checking every position
    let nextDeleted = deleted ? deleted.next(zTo) : Number.POSITIVE_INFINITY;
    const start = this.length;
    for (let y = yFrom; y < yTo; y++) {
      const predicate = predicateMap[arrayY.get(y)];
      const zFrom = zTo;
      zTo = triples.zEndFrom(zFrom);
      if (this.length + zTo - zFrom > this.predicates.length) {
        this.grow(this.length + zTo - zFrom);
      }
      for (let z = zFrom; z < zTo; z++) {
        if (z === nextDeleted) {
          nextDeleted = deleted!.next(z + 1);
          continue;
        }
        this.predicates[this.length] = predicate;
        this.objects[this.length++] = arrayZ.get(z);
      }
    }
    // Objects are mapped afterwards, so that each loop accesses a single kind of map
    const { objects, length } = this;
    if (sharedMap instanceof CompactIdMap) {
      for (let i = start; i < length; i++) {
        const object = objects[i];
        objects[i] = object <= numShared ? sharedMap.get(object) : (<CompactIdMap> objectMap).get(object - numShared);
      }
    } else {
      for (let i = start; i < length; i++) {
        const object = objects[i];
        objects[i] = object <= numShared ? sharedMap[object] : (<IdMap> objectMap)[object - numShared];
      }
    }
  }

  /**
   * Sort, deduplicate, and append the triples of the current subject.
   */
  public endSubject(): void {
    const { length, predicates, objects } = this;
    if (!this.isSorted()) {
      this.sort();
    }
    let lastPredicate = 0;
    let lastObject = 0;
    for (let i = 0; i < length; i++) {
      const predicate = predicates[i];
      const object = objects[i];
      if (predicate === lastPredicate) {
        if (object === lastObject) {
          continue;
        }
      } else {
        if (lastPredicate !== 0) {
          this.zEnds.set(this.zs.length - 1);
        }
        this.ys.push(predicate);
        lastPredicate = predicate;
      }
      this.zs.push(object);
      lastObject = object;
    }
    this.zEnds.set(this.zs.length - 1);
    this.yEnds.set(this.ys.length - 1);
    this.length = 0;
  }

  protected isSorted(): boolean {
    const { predicates, objects } = this;
    for (let i = 1; i < this.length; i++) {
      if (predicates[i] < predicates[i - 1] || (predicates[i] === predicates[i - 1] && objects[i] < objects[i - 1])) {
        return false;
      }
    }
    return true;
  }

  protected sort(): void {
    const { length, predicates, objects } = this;
    if (this.packed) {
      const keys = this.keys.subarray(0, length);
      for (let i = 0; i < length; i++) {
        keys[i] = (predicates[i] * this.objectRange) + objects[i];
      }
      keys.sort();
      for (let i = 0; i < length; i++) {
        const predicate = Math.floor(keys[i] / this.objectRange);
        predicates[i] = predicate;
        objects[i] = keys[i] - (predicate * this.objectRange);
      }
      return;
    }
    const order = Array.from({ length }, (value, i) => i)
      .sort((left, right) => (predicates[left] - predicates[right]) || (objects[left] - objects[right]));
    const sortedPredicates = order.map(i => predicates[i]);
    const sortedObjects = order.map(i => objects[i]);
    predicates.set(sortedPredicates);
    objects.set(sortedObjects);
  }

  protected grow(length: number): void {
    const size = Math.max(length, this.predicates.length * 2);
    const predicates = new Float64Array(size);
    predicates.set(this.predicates.subarray(0, this.length));
    this.predicates = predicates;
    const objects = new Float64Array(size);
    objects.set(this.objects.subarray(0, this.length));
    this.objects = objects;
    this.keys = new Float64Array(size);
  }

  /**
   * Convert the appended triples into bitmap triples, in the form of hdt-cpp.
   */
  public async build(): Promise<IBitmapTriplesParts | ISerializedTriples> {
    const numY = this.ys.length;
    const numZ = this.zs.length;
    // Like hdt-cpp, the bitmaps end with a one-bit, even without triples
    if (numY === 0) {
      this.yEnds.set(0);
      this.zEnds.set(0);
    }
    if (this.files) {
      return {
        numTriples: numZ,
        parts: [
          (<BitmapStream> this.yEnds).part(Math.max(1, numY)),
          (<BitmapStream> this.zEnds).part(Math.max(1, numZ)),
          (<LogArrayStream> this.ys).part(),
          (<LogArrayStream> this.zs).part(),
        ],
      };
    }
    const cache = new PageCache(Number.POSITIVE_INFINITY);
    return {
      numTriples: numZ,
      bitmapY: (<BitmapWriter> this.yEnds).build(Math.max(1, numY)),
      bitmapZ: (<BitmapWriter> this.zEnds).build(Math.max(1, numZ)),
      arrayY: (<LogArrayWriter> this.ys).build(cache),
      arrayZ: (<LogArrayWriter> this.zs).build(cache),
    };
  }
}

/**
 * A log array to which values are appended.
 */
export class LogArrayWriter {
  public readonly bits: number;
  public length = 0;
  private words = new Uint32Array(1_024);

  public constructor(bits: number) {
    this.bits = bits;
  }

  public push(value: number): void {
    const bit = this.length * this.bits;
    const word = Math.floor(bit / 32);
    if (word + 3 > this.words.length) {
      const words = new Uint32Array(this.words.length * 2);
      words.set(this.words);
      this.words = words;
    }
    const words = this.words;
    const shift = bit - (word * 32);
    const low = value % TWO_POW_32;
    words[word] |= low << shift;
    if (shift > 0 && shift + this.bits > 32) {
      words[word + 1] |= low >>> (32 - shift);
    }
    if (this.bits > 32) {
      const high = Math.floor(value / TWO_POW_32);
      words[word + 1] |= high << shift;
      if (shift > 0 && shift + this.bits > 64) {
        words[word + 2] |= high >>> (32 - shift);
      }
    }
    this.length++;
  }

  public build(cache: PageCache): LogArray {
    const bytes = new Uint8Array(this.words.buffer, 0, Math.ceil((this.length * this.bits) / 8));
    return new LogArray(this.bits, this.length, PagedRegion.fromBytes(bytes, cache));
  }
}

/**
 * A bitmap of which bits are set in increasing order.
 */
export class BitmapWriter {
  private words = new Uint32Array(1_024);

  public set(position: number): void {
    const word = Math.floor(position / 32);
    if (word + 3 > this.words.length) {
      const words = new Uint32Array(Math.max(word + 3, this.words.length * 2));
      words.set(this.words);
      this.words = words;
    }
    this.words[word] |= 1 << (position - (word * 32));
  }

  public build(bits: number): Bitmap {
    return Bitmap.create(bits, this.words.slice(0, Math.ceil(bits / 32) + 2));
  }
}

/**
 * A binary min-heap.
 */
class Heap<T> {
  private readonly items: T[] = [];
  private readonly compare: (left: T, right: T) => number;

  public constructor(compare: (left: T, right: T) => number) {
    this.compare = compare;
  }

  public get size(): number {
    return this.items.length;
  }

  public peek(): T {
    return this.items[0];
  }

  public push(item: T): void {
    const { items, compare } = this;
    let index = items.length;
    items.push(item);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (compare(items[parent], item) <= 0) {
        break;
      }
      items[index] = items[parent];
      index = parent;
    }
    items[index] = item;
  }

  public pop(): T {
    const { items } = this;
    const top = items[0];
    const last = items.pop()!;
    if (items.length > 0) {
      this.siftDown(last);
    }
    return top;
  }

  /**
   * If no other item compares equal to the top, which is the case if neither of its children does,
   * since items that equal the top form a subtree under it.
   */
  public topIsUnique(): boolean {
    const { items, compare } = this;
    return !(items.length > 1 && compare(items[1], items[0]) === 0) &&
      !(items.length > 2 && compare(items[2], items[0]) === 0);
  }

  /**
   * Restore the order after the top increased.
   */
  public update(): void {
    this.siftDown(this.items[0]);
  }

  /**
   * Place the given item from the top downwards.
   */
  protected siftDown(item: T): void {
    const { items, compare } = this;
    let index = 0;
    for (;;) {
      const left = (index * 2) + 1;
      if (left >= items.length) {
        break;
      }
      const right = left + 1;
      const child = right < items.length && compare(items[right], items[left]) < 0 ? right : left;
      if (compare(items[child], item) >= 0) {
        break;
      }
      items[index] = items[child];
      index = child;
    }
    items[index] = item;
  }
}
