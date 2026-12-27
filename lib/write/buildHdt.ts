import type * as RDF from '@rdfjs/types';
import { TermConverter } from '../dictionary/TermConverter';
import type { DictionaryBuilder } from './DictionaryBuilder';
import { PfcWriter } from './PfcWriter';
import type { TriplesBuilder } from './TriplesBuilder';
import type { IDictionaryWriters, IHdtHeaderOptions } from './writeHdt';
import { writeHdt } from './writeHdt';

/**
 * Quads as an RDF/JS stream, or as an (async) iterable.
 */
export type QuadSource = RDF.Stream | AsyncIterable<RDF.Quad> | Iterable<RDF.Quad>;

/**
 * Collect a quad as a triple, ignoring its graph.
 */
export function addQuad(dictionary: DictionaryBuilder, triples: TriplesBuilder, quad: RDF.Quad): void {
  triples.add(
    dictionary.subject(TermConverter.termToString(quad.subject)),
    dictionary.predicate(TermConverter.termToString(quad.predicate)),
    dictionary.object(TermConverter.termToString(quad.object)),
  );
}

/**
 * Serialize collected quads as an HDT file.
 */
export async function* buildHdt(
  dictionary: DictionaryBuilder,
  triples: TriplesBuilder,
  options: IHdtHeaderOptions,
): AsyncGenerator<Uint8Array> {
  const sections = dictionary.build();
  const parts = triples.build(sections);
  const encoder = new TextEncoder();
  let buffer = new Uint8Array(1_024);
  const writers = [ sections.shared, sections.subjects, sections.predicates, sections.objects ].map((strings) => {
    const writer = new PfcWriter();
    for (const value of strings) {
      // At most 3 bytes per UTF-16 code unit
      if (value.length * 3 > buffer.length) {
        buffer = new Uint8Array(value.length * 3);
      }
      // The writer copies the bytes, so a buffer is reused, which is faster than allocating one per string
      const { written } = encoder.encodeInto(value, buffer);
      writer.add(buffer.subarray(0, written));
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
