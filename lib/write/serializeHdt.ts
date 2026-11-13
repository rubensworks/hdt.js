import type * as RDF from '@rdfjs/types';
import { TermConverter } from '../dictionary/TermConverter';
import type { HdtDocument } from '../HdtDocument';
import { catHdt } from './catHdt';
import type { IChunkStorage, IStoredChunk } from './ChunkStorage';
import { ChunkStorageMemory } from './ChunkStorage';
import { ChunkStorageFile, heapSizeLimit } from './ChunkStorageFile';
import { DictionaryBuilder } from './DictionaryBuilder';
import { PfcWriter } from './PfcWriter';
import { TriplesBuilder } from './TriplesBuilder';
import type { IDictionaryWriters, IHdtHeaderOptions } from './writeHdt';
import { writeHdt } from './writeHdt';

/**
 * Quads as an RDF/JS stream, or as an (async) iterable.
 */
export type QuadSource = RDF.Stream | AsyncIterable<RDF.Quad> | Iterable<RDF.Quad>;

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
}

/**
 * Serialize quads into an HDT file, with the same dictionary and triples as hdt-cpp would produce.
 * Graphs of quads are ignored, and duplicate triples are removed.
 * Quads are collected in memory, and if they exceed the memory budget, they are written in chunks that are merged.
 * The result is the same either way.
 * @param quads The quads.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* serializeHdt(quads: QuadSource, options: ISerializeHdtOptions = {}): AsyncGenerator<Uint8Array> {
  const budget = options.memoryBudget ?? defaultMemoryBudget();
  const storage = options.chunkStorage ?? (ChunkStorageFile ? new ChunkStorageFile() : new ChunkStorageMemory());
  const chunks: IStoredChunk[] = [];
  let dictionary = new DictionaryBuilder();
  let triples = new TriplesBuilder();
  try {
    await consumeQuads(quads, (quad) => {
      triples.add(
        dictionary.subject(TermConverter.termToString(quad.subject)),
        dictionary.predicate(TermConverter.termToString(quad.predicate)),
        dictionary.object(TermConverter.termToString(quad.object)),
      );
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
 * Merge stored chunks, of which the number is reduced by merging groups of chunks into new chunks,
 * until they can all be merged at once into the result.
 * Chunks are removed once merged.
 */
async function* mergeChunks(
  chunks: IStoredChunk[],
  storage: IChunkStorage,
  budget: number,
  options: ISerializeHdtOptions,
): AsyncGenerator<Uint8Array> {
  const factor = Math.max(2, options.mergeFactor ?? 20);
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
        const merged = await storage.store(catHdt(documents, {}));
        await release(group, documents);
        chunks.push(merged);
      }
    }
  }
  const group = [ ...chunks ];
  const documents = await open(group);
  try {
    yield* catHdt(documents, options);
  } finally {
    await release(group, documents);
  }
}

/**
 * Serialize collected quads as an HDT file.
 */
async function* buildHdt(
  dictionary: DictionaryBuilder,
  triples: TriplesBuilder,
  options: ISerializeHdtOptions,
): AsyncGenerator<Uint8Array> {
  const sections = dictionary.build();
  const parts = triples.build(sections);
  const encoder = new TextEncoder();
  const writers = [ sections.shared, sections.subjects, sections.predicates, sections.objects ].map((strings) => {
    const writer = new PfcWriter();
    for (const value of strings) {
      writer.add(encoder.encode(value));
    }
    return writer;
  });
  yield* writeHdt(<IDictionaryWriters> writers, parts, options);
}

/**
 * Invoke the callback for all quads of the given source.
 */
export async function consumeQuads(
  quads: QuadSource,
  onQuad: (quad: RDF.Quad) => Promise<void> | undefined | void,
): Promise<void> {
  if ('on' in quads && typeof quads.on === 'function') {
    const stream = <RDF.Stream & { pause?: () => void; resume?: () => void }> quads;
    let failure: Error | undefined;
    const pending = new Set<Promise<void>>();
    await new Promise<void>((resolve, reject) => {
      const fail = (error: Error): void => {
        failure ??= error;
        stream.removeAllListeners('data');
        resolve();
      };
      stream.on('data', (quad: RDF.Quad) => {
        try {
          const result = onQuad(quad);
          if (result) {
            // Streams that can pause wait for the result
            stream.pause?.();
            pending.add(result);
            result.then(() => {
              pending.delete(result);
              if (pending.size === 0) {
                stream.resume?.();
              }
            }, fail);
          }
        } catch (error: unknown) {
          fail(<Error> error);
        }
      });
      stream.on('error', (error: Error) => reject(error));
      stream.on('end', resolve);
    });
    await Promise.allSettled(pending);
    if (failure) {
      throw failure;
    }
    return;
  }
  for await (const quad of <AsyncIterable<RDF.Quad>> quads) {
    const result = onQuad(quad);
    if (result) {
      await result;
    }
  }
}
