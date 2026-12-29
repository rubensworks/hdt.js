import { BigMap } from 'big-collections';
import { sortUtf8 } from './compareUtf8';

const SUBJECT = 1;
const OBJECT = 2;
// Strings are spread over maps by length, so that fewer maps exceed the 2^24 entries of a native map,
// beyond which a BigMap searches multiple native maps
const SHARDS = 16;
// Estimated number of bytes per string besides its characters, while collecting and sorting
const BYTES_PER_STRING = 128;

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
  shared: string[];
  subjects: string[];
  predicates: string[];
  objects: string[];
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
  private readonly nodeIds = Array.from({ length: SHARDS }, () => new BigMap<string, number>());
  private readonly nodes: string[] = [];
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
      this.lastSubject = this.nodes[this.lastSubjectId];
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
        this.estimatedBytes += (value.length * 2) + BYTES_PER_STRING;
      }
      this.lastPredicateId = id;
      this.lastPredicate = this.predicates[id];
    }
    return this.lastPredicateId;
  }

  protected node(value: string, role: number): number {
    const shard = this.nodeIds[value.length % SHARDS];
    let id = shard.get(value);
    if (id === undefined) {
      id = this.nodes.length;
      const copy = copyString(value);
      shard.set(copy, id);
      this.nodes.push(copy);
      this.estimatedBytes += (value.length * 2) + BYTES_PER_STRING;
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
   * Sort the collected strings into dictionary sections.
   */
  public build(): IDictionarySections {
    const shared: string[] = [];
    const subjects: string[] = [];
    const objects: string[] = [];
    for (const [ id, value ] of this.nodes.entries()) {
      const role = this.roles[id];
      (role === (SUBJECT | OBJECT) ? shared : (role === SUBJECT ? subjects : objects)).push(value);
    }
    sortUtf8(shared);
    sortUtf8(subjects);
    sortUtf8(objects);
    const predicates = sortUtf8([ ...this.predicates ]);

    const subjectIds = new Uint32Array(this.nodes.length);
    const objectIds = new Uint32Array(this.nodes.length);
    const nodeId = (value: string): number => this.nodeIds[value.length % SHARDS].get(value)!;
    for (const [ i, value ] of shared.entries()) {
      subjectIds[nodeId(value)] = i + 1;
      objectIds[nodeId(value)] = i + 1;
    }
    for (const [ i, value ] of subjects.entries()) {
      subjectIds[nodeId(value)] = shared.length + i + 1;
    }
    for (const [ i, value ] of objects.entries()) {
      objectIds[nodeId(value)] = shared.length + i + 1;
    }
    const predicateIds = new Uint32Array(this.predicates.length);
    for (const [ i, value ] of predicates.entries()) {
      predicateIds[this.predicateIds.get(value)!] = i + 1;
    }
    return { shared, subjects, predicates, objects, subjectIds, objectIds, predicateIds };
  }
}
