import type { IDictionarySections } from './DictionaryBuilder';
import { PfcWriter } from './PfcWriter';
import type { SharedTermTable } from './SharedTermTable';
import type { ILastBlock, SharedTriples } from './SharedTriples';
import { TriplesBuilder } from './TriplesBuilder';
import type { IHdtHeaderOptions } from './writeHdt';
import { writeHdt } from './writeHdt';

export const SUBJECT = 1;
export const OBJECT = 2;
export const PREDICATE = 4;

/**
 * The dictionary sections of the terms of a shared term table, by their roles.
 */
export function sharedSections(table: SharedTermTable): IDictionarySections {
  table.refresh();
  const { size, roles } = table;
  // Ids of shared terms, subjects, objects, and predicates
  const counts = [ 0, 0, 0, 0, 0 ];
  for (let id = 0; id < size; id++) {
    const role = roles[id];
    counts[role & (SUBJECT | OBJECT)]++;
    if (role & PREDICATE) {
      counts[4]++;
    }
  }
  const ids = counts.map(count => new Uint32Array(count));
  counts.fill(0);
  for (let id = 0; id < size; id++) {
    const role = roles[id];
    const nodeRole = role & (SUBJECT | OBJECT);
    if (nodeRole) {
      ids[nodeRole][counts[nodeRole]++] = id;
    }
    if (role & PREDICATE) {
      ids[4][counts[4]++] = id;
    }
  }
  const shared = table.sort(ids[SUBJECT | OBJECT]);
  const subjects = table.sort(ids[SUBJECT]);
  const objects = table.sort(ids[OBJECT]);
  const predicates = table.sort(ids[4]);
  const subjectIds = new Uint32Array(size);
  const objectIds = new Uint32Array(size);
  const predicateIds = new Uint32Array(size);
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
  for (const [ i, id ] of predicates.entries()) {
    predicateIds[id] = i + 1;
  }
  const [ sharedWriter, subjectWriter, objectWriter, predicateWriter ] =
    [ shared, subjects, objects, predicates ].map((section) => {
      const writer = new PfcWriter();
      for (const id of section) {
        writer.add(table.bytes(id));
      }
      return writer;
    });
  return {
    shared: sharedWriter,
    subjects: subjectWriter,
    predicates: predicateWriter,
    objects: objectWriter,
    subjectIds,
    objectIds,
    predicateIds,
  };
}

/**
 * Serialize the triples that threads collected into a shared term table as an HDT file.
 * @param source Holds the table.
 * @param source.table The table, which is removed once the dictionary is built if it is released.
 * @param triples The triples.
 * @param last The last blocks of triples of all threads.
 * @param options Options of the header.
 * @param release If the table is no longer needed afterwards.
 */
export async function* buildSharedHdt(
  source: { table?: SharedTermTable },
  triples: SharedTriples,
  last: ILastBlock[],
  options: IHdtHeaderOptions,
  release: boolean,
): AsyncGenerator<Uint8Array> {
  const sections = sharedSections(source.table!);
  if (release) {
    delete source.table;
  }
  const built = TriplesBuilder.of(triples.compact(last)).build(sections);
  yield* writeHdt([ sections.shared, sections.subjects, sections.predicates, sections.objects ], built, options);
}
