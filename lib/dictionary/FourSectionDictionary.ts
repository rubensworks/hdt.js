import { parseControlInformation } from '../format/ControlInformation';
import type { PageCache } from '../io/PageCache';
import { PinSet } from '../io/PageCache';
import type { WindowReader } from '../io/WindowReader';
import { allocateUint8Array } from '../util/Allocate';
import type { Steps } from '../util/Steps';
import { allSteps, runSteps } from '../util/Steps';
import { PfcSection } from './PfcSection';

export const DICTIONARY_FOUR = '<http://purl.org/HDT/hdt#dictionaryFour>';
const ID_CACHE_SIZE = 65_536;

/**
 * The position of a term in a triple.
 */
export enum TripleComponentRole {
  subject = 0,
  predicate = 1,
  object = 2,
}

/**
 * Dictionary with sections for shared subject-objects, subjects, predicates, and objects.
 * Subject and object ids start with the shared section, followed by their own section.
 */
export class FourSectionDictionary {
  public readonly shared: PfcSection;
  public readonly subjects: PfcSection;
  public readonly predicates: PfcSection;
  public readonly objects: PfcSection;
  public readonly numShared: number;
  private readonly encoder = new TextEncoder();
  private encodeBuffer = new Uint8Array(1_024);
  private readonly idCaches: Map<string, number>[] = [
    new Map<string, number>(),
    new Map<string, number>(),
    new Map<string, number>(),
  ];

  public constructor(shared: PfcSection, subjects: PfcSection, predicates: PfcSection, objects: PfcSection) {
    this.shared = shared;
    this.subjects = subjects;
    this.predicates = predicates;
    this.objects = objects;
    this.numShared = shared.numStrings;
  }

  /**
   * Read a dictionary at the given offset.
   * @param reader Reader for the whole source.
   * @param offset Offset of the dictionary's control information.
   * @param cache The page cache.
   * @param residentCache A non-evicting page cache.
   * @param pageSize Page size.
   * @param residentSize Block offsets of sections of at most this many bytes are loaded completely.
   * @return The dictionary and the total number of serialized bytes.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    cache: PageCache,
    residentCache: PageCache,
    pageSize: number,
    residentSize = Number.POSITIVE_INFINITY,
  ): Promise<{ dictionary: FourSectionDictionary; byteLength: number }> {
    const ci = await reader.parse(offset, parseControlInformation);
    if (ci.format !== DICTIONARY_FOUR) {
      throw new Error(`Unsupported HDT dictionary format ${ci.format}`);
    }
    let position = offset + ci.byteLength;
    const sections: PfcSection[] = [];
    const loads: (Promise<void> | undefined)[] = [];
    for (let i = 0; i < 4; i++) {
      const { section, byteLength, loading } = await PfcSection
        .read(reader, position, cache, residentCache, pageSize, residentSize);
      sections.push(section);
      loads.push(loading);
      position += byteLength;
    }
    await Promise.all(loads);
    return {
      dictionary: new FourSectionDictionary(sections[0], sections[1], sections[2], sections[3]),
      byteLength: position - offset,
    };
  }

  public get numSubjects(): number {
    return this.numShared + this.subjects.numStrings;
  }

  public get numPredicates(): number {
    return this.predicates.numStrings;
  }

  public get numObjects(): number {
    return this.numShared + this.objects.numStrings;
  }

  /**
   * Get the section and local id for the given id and role.
   */
  public section(id: number, role: TripleComponentRole): [ PfcSection, number ] {
    if (role === TripleComponentRole.predicate) {
      return [ this.predicates, id ];
    }
    if (id <= this.numShared) {
      return [ this.shared, id ];
    }
    return [ role === TripleComponentRole.subject ? this.subjects : this.objects, id - this.numShared ];
  }

  /**
   * Make sure the strings of the given ids can be extracted.
   * Returns undefined if nothing had to be loaded.
   */
  public ensureIds(
    ids: ArrayLike<number>,
    count: number,
    role: TripleComponentRole,
    pins?: PinSet,
  ): Promise<void> | undefined {
    // Strings are extracted directly if data loads synchronously
    if (this.loadsSynchronously(role)) {
      return undefined;
    }
    const blocks = new Map<PfcSection, Set<number>>();
    for (let i = 0; i < count; i++) {
      const [ section, localId ] = this.section(ids[i], role);
      let sectionBlocks = blocks.get(section);
      if (!sectionBlocks) {
        sectionBlocks = new Set();
        blocks.set(section, sectionBlocks);
      }
      sectionBlocks.add(section.blockOf(localId));
    }
    const loads: Promise<void>[] = [];
    for (const [ section, sectionBlocks ] of blocks) {
      const loading = section.ensureBlocks([ ...sectionBlocks ], pins);
      if (loading) {
        loads.push(loading);
      }
    }
    return loads.length > 0 ? Promise.all(loads).then(() => {}) : undefined;
  }

  /**
   * Make sure the string of the given id can be extracted.
   * Returns undefined if nothing had to be loaded.
   */
  public ensureId(id: number, role: TripleComponentRole): Promise<void> | undefined {
    if (this.shared.synchronous) {
      return undefined;
    }
    const [ section, localId ] = this.section(id, role);
    return section.ensureBlocks([ section.blockOf(localId) ]);
  }

  /**
   * If strings of the given role can be extracted without `ensureIds`,
   * as all data of the role is resident or missing data loads synchronously.
   */
  public loadsSynchronously(role: TripleComponentRole): boolean {
    return this.isResident(role) || this.shared.synchronous;
  }

  /**
   * If all sections for the given role are fully loaded and can not be evicted.
   */
  public isResident(role: TripleComponentRole): boolean {
    if (role === TripleComponentRole.predicate) {
      return this.predicates.isResident();
    }
    return this.shared.isResident() &&
      (role === TripleComponentRole.subject ? this.subjects : this.objects).isResident();
  }

  /**
   * Get the string for the given id, which must be loaded via `ensureIds`, unless data loads synchronously.
   */
  public idToString(id: number, role: TripleComponentRole): string {
    // Without the pair of `section`, which costs an allocation per string
    if (role === TripleComponentRole.predicate) {
      return this.predicates.extract(id);
    }
    if (id <= this.numShared) {
      return this.shared.extract(id);
    }
    return (role === TripleComponentRole.subject ? this.subjects : this.objects).extract(id - this.numShared);
  }

  /**
   * Find the id of the given string, loading data as needed.
   * @return The id, or 0 if not found.
   */
  public async stringToId(value: string, role: TripleComponentRole, pins?: PinSet): Promise<number> {
    const localPins = pins ?? new PinSet();
    try {
      return await runSteps(this.stringToIdSteps(value, role, localPins));
    } finally {
      if (!pins) {
        localPins.release();
      }
    }
  }

  /**
   * The id of the given string if it was looked up recently, without looking it up.
   * @return The id, 0 if it was not found, or undefined if it was not looked up recently.
   */
  public cachedId(value: string, role: TripleComponentRole): number | undefined {
    return this.idCaches[role].get(value);
  }

  /**
   * Find the id of the given string as steps, which only yield if data must be loaded.
   * @return The id, or 0 if not found.
   */
  public* stringToIdSteps(value: string, role: TripleComponentRole, pins: PinSet): Steps<number> {
    const cache = this.idCaches[role];
    let id = cache.get(value);
    if (id === undefined) {
      id = yield* this.locateSteps(this.encode(value), role, pins);
      if (cache.size >= ID_CACHE_SIZE) {
        cache.clear();
      }
      cache.set(value, id);
    }
    return id;
  }

  /**
   * Encode a string as UTF-8, which is faster via a reused buffer than via TextEncoder.encode.
   */
  protected encode(value: string): Uint8Array {
    // At most 3 bytes per UTF-16 code unit
    if (value.length * 3 > this.encodeBuffer.length) {
      this.encodeBuffer = new Uint8Array(value.length * 3);
    }
    const { written } = this.encoder.encodeInto(value, this.encodeBuffer);
    // Copied, since the buffer may be reused by concurrent lookups
    const key = allocateUint8Array(written);
    key.set(this.encodeBuffer.subarray(0, written));
    return key;
  }

  protected* locateSteps(key: Uint8Array, role: TripleComponentRole, pins: PinSet): Steps<number> {
    if (role === TripleComponentRole.predicate) {
      return yield* this.predicates.locateSteps(key, pins);
    }
    const section = role === TripleComponentRole.subject ? this.subjects : this.objects;
    if (!this.isResident(role) && !this.shared.synchronous) {
      // Both sections are searched at once, so that their data is loaded in parallel
      const [ shared, local ] = yield* allSteps([ this.shared.locateSteps(key, pins), section.locateSteps(key, pins) ]);
      return shared > 0 ? shared : (local > 0 ? local + this.numShared : 0);
    }
    const shared = yield* this.shared.locateSteps(key, pins);
    if (shared > 0) {
      return shared;
    }
    const local = yield* section.locateSteps(key, pins);
    return local > 0 ? local + this.numShared : 0;
  }
}
