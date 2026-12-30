import { writeFile } from 'node:fs/promises';
import { buildSharedHdt, OBJECT, PREDICATE, SUBJECT } from '../write/buildSharedHdt';
import { copyString } from '../write/DictionaryBuilder';
import type { ISharedTermTableBuffers } from '../write/SharedTermTable';
import { SharedTermTable } from '../write/SharedTermTable';
import type { ILastBlock, ISharedTriplesBuffers } from '../write/SharedTriples';
import { SharedTriples } from '../write/SharedTriples';
import type { IInputOptions } from './inputs';
import type { IPiece } from './parts';
import { pieceTriples } from './parts';

// Numbers in the state of a shared collection: the current generation, and 1 if threads wait for the next one
export const GENERATION = 0;
export const BLOCKED = 1;

/**
 * The buffers of a generation of triples, which threads fill until it is written to a chunk.
 * Generations are numbered, and their buffers alternate between two sets.
 */
export interface ISharedGeneration {
  table: ISharedTermTableBuffers;
  triples: ISharedTriplesBuffers;
}

/**
 * Triples that a worker collects into shared memory.
 */
export interface ISharedPartTask {
  /**
   * The two sets of buffers.
   */
  generations: ISharedGeneration[];
  /**
   * The numbers at `GENERATION` and `BLOCKED`.
   */
  state: SharedArrayBuffer;
  /**
   * The approximate maximum number of bytes of memory of a generation.
   */
  memoryBudget: number;
  inputOptions: Omit<IInputOptions, 'stdin'>;
}

/**
 * The last block of triples of a thread in a generation.
 */
export interface IGenerationBlock {
  generation: number;
  last: ILastBlock;
}

/**
 * A message of a worker that collects triples.
 */
export interface ISharedMessage {
  /**
   * This thread moved on to the next generation, after this block.
   */
  switched?: IGenerationBlock;
  /**
   * The generation exceeds the memory budget.
   */
  full?: number;
}

/**
 * Collect the triples of the pieces that are taken one after another into shared memory, unless there are none.
 * Threads report once a generation exceeds the memory budget, after which the main thread starts the next one.
 * Threads wait for it if the generation before is still being written.
 * @param task The task.
 * @param next Takes the next piece, or undefined if none are left.
 * @param send Sends a message to the main thread.
 * @return The last block of triples of this thread, or undefined if no pieces were left.
 */
export async function collectPieces(
  task: ISharedPartTask,
  next: () => Promise<IPiece | undefined>,
  send: (message: ISharedMessage) => void,
): Promise<IGenerationBlock | undefined> {
  const first = await next();
  if (!first) {
    return undefined;
  }
  const state = new Int32Array(task.state);
  const tables = task.generations.map(generation => new SharedTermTable(generation.table));
  const allTriples = task.generations.map(generation => new SharedTriples(generation.triples));
  const predicates = new Map<string, number>();
  // The main thread counts this thread in the first generation until it reports to have left it,
  // also if it starts in a later one
  let generation = 0;
  let table = tables[0];
  let triples = allTriples[0];
  // The last generation that this thread reported to be full
  let full = -1;
  let lastSubject: string | undefined;
  let lastSubjectId = 0;
  for await (const strings of pieceTriples(task.inputOptions, first, next)) {
    if (Atomics.load(state, BLOCKED) !== 0) {
      // Returns at once if the next generation started already
      Atomics.wait(state, GENERATION, generation);
    }
    const current = Atomics.load(state, GENERATION);
    if (current !== generation) {
      send({ switched: { generation, last: triples.last }});
      generation = current;
      table = tables[generation % 2];
      triples = allTriples[generation % 2];
      // The buffers were cleared
      table.forget();
      triples.forget();
      predicates.clear();
      lastSubject = undefined;
    }
    for (let i = 0; i < strings.length; i += 3) {
      const subject = strings[i];
      if (subject !== lastSubject) {
        lastSubjectId = table.add(subject);
        table.setRole(lastSubjectId, SUBJECT);
        lastSubject = copyString(subject);
      }
      const predicate = strings[i + 1];
      let predicateId = predicates.get(predicate);
      if (predicateId === undefined) {
        predicateId = table.add(predicate);
        table.setRole(predicateId, PREDICATE);
        predicates.set(copyString(predicate), predicateId);
      }
      const object = table.add(strings[i + 2]);
      table.setRole(object, OBJECT);
      triples.add(lastSubjectId, predicateId, object);
    }
    table.commit();
    triples.commit();
    if (full !== generation && table.estimatedBytes + triples.estimatedBytes > task.memoryBudget) {
      full = generation;
      send({ full: generation });
    }
  }
  return { generation, last: triples.last };
}

/**
 * An HDT file that a worker writes from a generation of triples in shared memory.
 */
export interface ISharedChunkTask {
  generation: ISharedGeneration;
  /**
   * The last blocks of triples of all threads in the generation.
   */
  last: ILastBlock[];
  output: string;
}

/**
 * Write the HDT file of a generation of triples in shared memory.
 */
export async function writeSharedChunk(task: ISharedChunkTask): Promise<void> {
  const source = { table: new SharedTermTable(task.generation.table) };
  const triples = new SharedTriples(task.generation.triples);
  await writeFile(task.output, buildSharedHdt(source, triples, task.last, {}, true));
}
