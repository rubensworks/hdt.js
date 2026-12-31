import { sortUtf8 } from './compareUtf8';
import { PfcWriter } from './PfcWriter';
import { TermTable } from './TermTable';

const SUBJECT = 1;
const OBJECT = 2;
// Estimated number of bytes per term besides its bytes, which it takes once collected and once written
const BYTES_PER_TERM = 64;

/**
 * Copy a string, so that it does not keep the string it may be a slice of in memory, such as a chunk of a file.
 */
export function copyString(value: string): string {
  return ` ${value}`.slice(1);
}

/**
 * The dictionary sections of collected terms, and the mapping of temporary ids to final ids.
 */
export interface IDictionarySections {
  shared: PfcWriter;
  subjects: PfcWriter;
  predicates: PfcWriter;
  objects: PfcWriter;
  /**
   * Final subject id per temporary node id, or 0 if the node is not a subject.
   */
  subjectIds: Uint32Array;
  /**
   * Final object id per temporary node id, or 0 if the node is not an object.
   */
  objectIds: Uint32Array;
  /**
   * Final predicate id per temporary predicate id.
   */
  predicateIds: Uint32Array;
}

/**
 * Collects the strings of terms, and assigns them temporary ids.
 */
export class DictionaryBuilder {
  /**
   * An estimate of the number of bytes of memory that building the dictionary needs.
   */
  public estimatedBytes = 0;
  private readonly nodes = new TermTable();
  private roles = new Uint8Array(1_024);
  private readonly predicateIds = new Map<string, number>();
  private readonly predicates: string[] = [];
  // The last subject and predicate with their ids, which consecutive triples often share
  private lastSubject: string | undefined;
  private lastSubjectId = 0;
  private lastPredicate: string | undefined;
  private lastPredicateId = 0;

  /**
   * Get the temporary id of a subject.
   */
  public subject(value: string): number {
    if (value !== this.lastSubject) {
      this.lastSubjectId = this.node(value, SUBJECT);
      this.lastSubject = copyString(value);
    }
    return this.lastSubjectId;
  }

  /**
   * Get the temporary id of an object.
   */
  public object(value: string): number {
    return this.node(value, OBJECT);
  }

  /**
   * Get the temporary id of a predicate.
   */
  public predicate(value: string): number {
    if (value !== this.lastPredicate) {
      let id = this.predicateIds.get(value);
      if (id === undefined) {
        id = this.predicates.length;
        const copy = copyString(value);
        this.predicateIds.set(copy, id);
        this.predicates.push(copy);
        this.estimatedBytes += (value.length * 2) + BYTES_PER_TERM;
      }
      this.lastPredicateId = id;
      this.lastPredicate = this.predicates[id];
    }
    return this.lastPredicateId;
  }

  protected node(value: string, role: number): number {
    const { nodes } = this;
    const { size, byteLength } = nodes;
    const id = nodes.add(value);
    if (nodes.size > size) {
      this.estimatedBytes += (2 * (nodes.byteLength - byteLength)) + BYTES_PER_TERM;
      if (id === this.roles.length) {
        const roles = new Uint8Array(id * 2);
        roles.set(this.roles);
        this.roles = roles;
      }
    }
    this.roles[id] |= role;
    return id;
  }

  /**
   * Sort the collected terms into dictionary sections, after which the builder is empty.
   */
  public build(): IDictionarySections {
    const { nodes, roles } = this;
    // Ids of shared terms, subjects, and objects, of which roles are 3, 1, and 2
    const counts = [ 0, 0, 0, 0 ];
    for (let id = 0; id < nodes.size; id++) {
      counts[roles[id]]++;
    }
    const ids = counts.map(count => new Uint32Array(count));
    counts.fill(0);
    for (let id = 0; id < nodes.size; id++) {
      const role = roles[id];
      ids[role][counts[role]++] = id;
    }
    const shared = nodes.sort(ids[SUBJECT | OBJECT]);
    const subjects = nodes.sort(ids[SUBJECT]);
    const objects = nodes.sort(ids[OBJECT]);

    const subjectIds = new Uint32Array(nodes.size);
    const objectIds = new Uint32Array(nodes.size);
    for (const [ i, id ] of shared.entries()) {
      subjectIds[id] = i + 1;
      objectIds[id] = i + 1;
    }
    for (const [ i, id ] of subjects.entries()) {
      subjectIds[id] = shared.length + i + 1;
    }
    for (const [ i, id ] of objects.entries()) {
      objectIds[id] = shared.length + i + 1;
    }
    const writers = [ shared, subjects, objects ].map((section) => {
      const writer = new PfcWriter();
      for (const id of section) {
        writer.add(nodes.bytes(id));
      }
      return writer;
    });

    const predicates = sortUtf8([ ...this.predicates ]);
    const predicateIds = new Uint32Array(this.predicates.length);
    const predicateWriter = new PfcWriter();
    const encoder = new TextEncoder();
    for (const [ i, value ] of predicates.entries()) {
      predicateIds[this.predicateIds.get(value)!] = i + 1;
      predicateWriter.add(encoder.encode(value));
    }

    // The writers hold the terms from here on, and the memory of the table is returned to the system
    nodes.release();
    this.roles = new Uint8Array(1_024);
    this.predicateIds.clear();
    this.predicates.length = 0;
    this.lastSubject = undefined;
    this.lastPredicate = undefined;
    this.estimatedBytes = 0;
    return {
      shared: writers[0],
      subjects: writers[1],
      predicates: predicateWriter,
      objects: writers[2],
      subjectIds,
      objectIds,
      predicateIds,
    };
  }
}
