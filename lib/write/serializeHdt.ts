import { totalMemory } from '../dataset/files';
import { TermConverter } from '../dictionary/TermConverter';
import type { HdtDocument } from '../HdtDocument';
import type { QuadSource } from './buildHdt';
import { buildHdt, consumeQuads } from './buildHdt';
import { catHdt } from './catHdt';
import type { IChunkStorage, IStoredChunk } from './ChunkStorage';
import { ChunkStorageMemory } from './ChunkStorage';
import { ChunkStorageFile, heapSizeLimit } from './ChunkStorageFile';
import { DictionaryBuilder } from './DictionaryBuilder';
import { TriplesBuilder } from './TriplesBuilder';
import type { IHdtHeaderOptions } from './writeHdt';

/**
 * Options for serializing HDT files.
 */
export interface ISerializeHdtOptions extends IHdtHeaderOptions {
  /**
   * An approximate maximum number of bytes of memory for collecting quads.
   * Once more are needed, the collected quads are written to a chunk, and all chunks are merged at the end.
   * Defaults to half of the maximum size of the JavaScript heap, or to 1 GiB if that is unknown.
   */
  memoryBudget?: number;
  /**
   * The number of chunks that are merged at once. Defaults to 20.
   */
  mergeFactor?: number;
  /**
   * The storage of chunks. Defaults to temporary files in Node.js, and to memory otherwise.
   */
  chunkStorage?: IChunkStorage;
  /**
   * The bytes that arrays that map ids may take when merging chunks, beyond which the maps are compact.
   * Defaults to half of the memory budget, or to half of the memory of the system if that is more.
   */
  maxIdMapBytes?: number;
}

/**
 * Triples as batches of the HDT strings of their terms, as TermConverter.termToString gives them,
 * with three strings per triple, in the order subject, predicate, object.
 */
export type TripleStringBatches = AsyncIterable<string[]> | Iterable<string[]>;

/**
 * Adds a triple of HDT strings, and returns a promise if it must be awaited before the next one.
 */
type AddTriple = (subject: string, predicate: string, object: string) => Promise<void> | undefined | void;

/**
 * Serialize quads into an HDT file, with the same dictionary and triples as hdt-cpp would produce,
 * apart from the bits of object ids.
 * Graphs of quads are ignored, and duplicate triples are removed.
 * Quads are collected in memory, and if they exceed the memory budget, they are written in chunks that are merged.
 * The result is the same either way.
 * @param quads The quads.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* serializeHdt(quads: QuadSource, options: ISerializeHdtOptions = {}): AsyncGenerator<Uint8Array> {
  yield* serializeTriples(add => consumeQuads(quads, quad => add(
    TermConverter.termToString(quad.subject),
    TermConverter.termToString(quad.predicate),
    TermConverter.termToString(quad.object),
  )), options);
}

/**
 * Serialize triples, given as the HDT strings of their terms, into an HDT file, like serializeHdt does for quads.
 * This avoids creating terms, such as for parsers that produce these strings directly,
 * and handles triples in batches instead of one by one.
 * The strings are not validated.
 * @param batches The triples.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* serializeHdtStrings(
  batches: TripleStringBatches,
  options: ISerializeHdtOptions = {},
): AsyncGenerator<Uint8Array> {
  yield* serializeTriples(async(add) => {
    // Without the cast, TypeScript 6.0 can type the batches as any, depending on what it checked before
    for await (const strings of <AsyncIterable<string[]>> batches) {
      if (strings.length % 3 !== 0) {
        throw new Error(`Batches of triples must have three strings per triple, but one has ${strings.length}`);
      }
      for (let i = 0; i < strings.length; i += 3) {
        const stored = add(strings[i], strings[i + 1], strings[i + 2]);
        if (stored) {
          await stored;
        }
      }
    }
  }, options);
}

/**
 * Serialize the triples that the given function collects.
 * @param collect Adds all triples with the given function, awaiting the promises it returns.
 * @param options Options.
 */
async function* serializeTriples(
  collect: (add: AddTriple) => Promise<void>,
  options: ISerializeHdtOptions,
): AsyncGenerator<Uint8Array> {
  const budget = options.memoryBudget ?? defaultMemoryBudget();
  const storage = options.chunkStorage ?? (ChunkStorageFile ? new ChunkStorageFile() : new ChunkStorageMemory());
  const chunks: IStoredChunk[] = [];
  let dictionary = new DictionaryBuilder();
  let triples = new TriplesBuilder();
  try {
    await collect((subject, predicate, object) => {
      triples.add(dictionary.subject(subject), dictionary.predicate(predicate), dictionary.object(object));
      if (dictionary.estimatedBytes + triples.estimatedBytes > budget) {
        const chunk = buildHdt(dictionary, triples, {});
        dictionary = new DictionaryBuilder();
        triples = new TriplesBuilder();
        return storage.store(chunk).then((stored) => {
          chunks.push(stored);
        });
      }
    });
    if (chunks.length === 0) {
      yield* buildHdt(dictionary, triples, options);
      return;
    }
    if (triples.length > 0) {
      chunks.push(await storage.store(buildHdt(dictionary, triples, {})));
    }
    yield* mergeChunks(chunks, storage, budget, options);
  } finally {
    for (const chunk of chunks) {
      await chunk.remove();
    }
    if (!options.chunkStorage) {
      await storage.close();
    }
  }
}

/**
 * The default memory budget, which is half of the maximum size of the JavaScript heap if known.
 */
export function defaultMemoryBudget(): number {
  const limit = heapSizeLimit?.() ??
    (<{ memory?: { jsHeapSizeLimit?: number }}> globalThis.performance)?.memory?.jsHeapSizeLimit;
  return limit ? limit / 2 : 1_073_741_824;
}

/**
 * The bytes that arrays that map ids may take when merging, beyond which the maps are compact: half of the memory
 * budget, since the documents and the merged result take memory too, or half of the memory of the system if that is
 * more, since the maps are not on the JavaScript heap, of which the budget is half by default.
 */
export function idMapBytes(memoryBudget: number): number {
  return Math.max(memoryBudget, totalMemory?.() ?? 0) / 2;
}

/**
 * Merge stored chunks, of which the number is reduced by merging groups of chunks into new chunks,
 * until they can all be merged at once into the result.
 * Chunks are removed once merged.
 */
export async function* mergeChunks(
  chunks: IStoredChunk[],
  storage: IChunkStorage,
  budget: number,
  options: ISerializeHdtOptions,
): AsyncGenerator<Uint8Array> {
  const factor = Math.max(2, options.mergeFactor ?? 20);
  const maxIdMapBytes = options.maxIdMapBytes ?? idMapBytes(budget);
  // Chunks are read once from start to end, so they need few pages in memory
  const documentOptions = {
    index: <const> false,
    generateIndex: false,
    cacheSize: Math.max(4_194_304, Math.floor(budget / (4 * factor))),
  };
  const open = (group: IStoredChunk[]): Promise<HdtDocument[]> =>
    Promise.all(group.map(chunk => chunk.open(documentOptions)));
  const release = async(group: IStoredChunk[], documents: HdtDocument[]): Promise<void> => {
    for (const document of documents) {
      await document.close();
    }
    for (const chunk of group) {
      chunks.splice(chunks.indexOf(chunk), 1);
      await chunk.remove();
    }
  };
  while (chunks.length > factor) {
    const level = [ ...chunks ];
    for (let i = 0; i < level.length; i += factor) {
      const group = level.slice(i, i + factor);
      if (group.length > 1) {
        const documents = await open(group);
        const merged = await storage.store(catHdt(documents, { storage, maxIdMapBytes }));
        await release(group, documents);
        chunks.push(merged);
      }
    }
  }
  const group = [ ...chunks ];
  const documents = await open(group);
  try {
    yield* catHdt(documents, { ...options, storage, maxIdMapBytes });
  } finally {
    await release(group, documents);
  }
}
