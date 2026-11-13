import type * as RDF from '@rdfjs/types';
import { DICTIONARY_FOUR } from '../dictionary/FourSectionDictionary';
import { PFC_TYPE } from '../dictionary/PfcSection';
import { TermConverter } from '../dictionary/TermConverter';
import { ControlInformationType, serializeControlInformation } from '../format/ControlInformation';
import { PageCache } from '../io/PageCache';
import { LogArray } from '../structure/LogArray';
import { TRIPLES_BITMAP } from '../triples/BitmapTriples';
import { bitsFor } from '../util/Bits';
import { crc32cBytes, crc8 } from '../util/Crc';
import { encodeVByte } from '../util/VByte';
import { DictionaryBuilder } from './DictionaryBuilder';
import type { IBitmapTriplesParts } from './TriplesBuilder';
import { TriplesBuilder } from './TriplesBuilder';

const HDT_V1 = '<http://purl.org/HDT/hdt#HDTv1>';
const BLOCK_SIZE = 16;

/**
 * Quads as an RDF/JS stream, or as an (async) iterable.
 */
export type QuadSource = RDF.Stream | AsyncIterable<RDF.Quad> | Iterable<RDF.Quad>;

/**
 * Options for serializing HDT files.
 */
export interface ISerializeHdtOptions {
  /**
   * The IRI of the dataset in the header. Defaults to `file://dataset.hdt`.
   */
  baseIri?: string;
  /**
   * The publication date in the header. Defaults to the current date.
   */
  issued?: Date;
}

/**
 * Serialize quads into an HDT file, with the same dictionary and triples as hdt-cpp would produce.
 * Graphs of quads are ignored, and duplicate triples are removed.
 * All quads are kept in memory until the stream ends.
 * @param quads The quads.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* serializeHdt(quads: QuadSource, options: ISerializeHdtOptions = {}): AsyncGenerator<Uint8Array> {
  const dictionary = new DictionaryBuilder();
  const triples = new TriplesBuilder();
  await consumeQuads(quads, (quad) => {
    triples.add(
      dictionary.subject(TermConverter.termToString(quad.subject)),
      dictionary.predicate(TermConverter.termToString(quad.predicate)),
      dictionary.object(TermConverter.termToString(quad.object)),
    );
  });
  const sections = dictionary.build();
  const parts = triples.build(sections);

  let sizeStrings = 0;
  const dictionaryChunks: Uint8Array[] = [];
  for (const strings of [ sections.shared, sections.subjects, sections.predicates, sections.objects ]) {
    const section = await serializePfcSection(strings);
    sizeStrings += section.sizeStrings;
    dictionaryChunks.push(...section.chunks);
  }
  dictionaryChunks.unshift(serializeControlInformation(ControlInformationType.dictionary, DICTIONARY_FOUR, {
    mapping: '1',
    sizeStrings: String(sizeStrings),
  }));
  const triplesChunks = await serializeBitmapTriples(parts);
  const global = serializeControlInformation(ControlInformationType.global, HDT_V1, {});

  // The header contains the size of the whole file, including itself
  const otherSize = [ global, ...dictionaryChunks, ...triplesChunks ].reduce((size, chunk) => size + chunk.length, 0);
  const statistics: IHeaderStatistics = {
    baseIri: options.baseIri ?? 'file://dataset.hdt',
    issued: options.issued ?? new Date(),
    numTriples: parts.numTriples,
    numPredicates: sections.predicates.length,
    numSubjects: sections.shared.length + sections.subjects.length,
    numObjects: sections.shared.length + sections.objects.length,
    numShared: sections.shared.length,
    sizeStrings,
    hdtSize: otherSize,
  };
  let header: Uint8Array[];
  for (;;) {
    header = serializeHeader(statistics);
    const size = otherSize + header[0].length + header[1].length;
    if (size === statistics.hdtSize) {
      break;
    }
    statistics.hdtSize = size;
  }
  yield global;
  yield* header;
  yield* dictionaryChunks;
  yield* triplesChunks;
}

/**
 * Invoke the callback for all quads of the given source.
 */
export async function consumeQuads(quads: QuadSource, onQuad: (quad: RDF.Quad) => void): Promise<void> {
  if ('on' in quads && typeof quads.on === 'function') {
    const stream = <RDF.Stream> quads;
    let failure: Error | undefined;
    await new Promise<void>((resolve, reject) => {
      stream.on('data', (quad: RDF.Quad) => {
        try {
          onQuad(quad);
        } catch (error: unknown) {
          failure = <Error> error;
          stream.removeAllListeners('data');
          resolve();
        }
      });
      stream.on('error', (error: Error) => reject(error));
      stream.on('end', resolve);
    });
    if (failure) {
      throw failure;
    }
    return;
  }
  for await (const quad of <AsyncIterable<RDF.Quad>> quads) {
    onQuad(quad);
  }
}

/**
 * Serialize sorted strings as a dictionary section with Plain Front Coding.
 */
async function serializePfcSection(strings: string[]): Promise<{ chunks: Uint8Array[]; sizeStrings: number }> {
  const encoder = new TextEncoder();
  const numBlocks = Math.ceil(strings.length / BLOCK_SIZE);
  const offsets = new Float64Array(numBlocks + 1);
  let text = new Uint8Array(1_024);
  let length = 0;
  let sizeStrings = 0;
  let previous = new Uint8Array(0);
  const prefix: number[] = [];
  for (const [ i, value ] of strings.entries()) {
    const bytes = encoder.encode(value);
    sizeStrings += bytes.length;
    // At most 8 bytes for the VByte of the shared prefix length, and a null terminator
    if (length + bytes.length + 9 > text.length) {
      const grown = new Uint8Array((length + bytes.length + 9) * 2);
      grown.set(text.subarray(0, length));
      text = grown;
    }
    if (i % BLOCK_SIZE === 0) {
      offsets[i / BLOCK_SIZE] = length;
      text.set(bytes, length);
      length += bytes.length;
    } else {
      let shared = 0;
      const max = Math.min(previous.length, bytes.length);
      while (shared < max && previous[shared] === bytes[shared]) {
        shared++;
      }
      prefix.length = 0;
      encodeVByte(shared, prefix);
      text.set(prefix, length);
      length += prefix.length;
      text.set(bytes.subarray(shared), length);
      length += bytes.length - shared;
    }
    text[length++] = 0;
    previous = bytes;
  }
  offsets[numBlocks] = length;
  text = text.subarray(0, length);

  const header = [ PFC_TYPE ];
  encodeVByte(strings.length, header);
  encodeVByte(length, header);
  encodeVByte(BLOCK_SIZE, header);
  header.push(crc8(new Uint8Array(header), 0, header.length));
  const blocks = LogArray.fromValues(offsets, bitsFor(length), new PageCache(Number.POSITIVE_INFINITY));
  return {
    chunks: [ new Uint8Array(header), ...await blocks.serialize(), text, crc32cBytes(text) ],
    sizeStrings,
  };
}

async function serializeBitmapTriples(parts: IBitmapTriplesParts): Promise<Uint8Array[]> {
  return [
    serializeControlInformation(ControlInformationType.triples, TRIPLES_BITMAP, { order: '1' }),
    ...parts.bitmapY.serialize(),
    ...parts.bitmapZ.serialize(),
    ...await parts.arrayY.serialize(),
    ...await parts.arrayZ.serialize(),
  ];
}

interface IHeaderStatistics {
  baseIri: string;
  issued: Date;
  numTriples: number;
  numPredicates: number;
  numSubjects: number;
  numObjects: number;
  numShared: number;
  sizeStrings: number;
  hdtSize: number;
}

/**
 * Serialize the header control information and its N-Triples, in the form of hdt-cpp.
 */
function serializeHeader(statistics: IHeaderStatistics): [ Uint8Array, Uint8Array ] {
  const RDF_TYPE = '<http://www.w3.org/1999/02/22-rdf-syntax-ns#type>';
  const HDT = 'http://purl.org/HDT/hdt#';
  const VOID = 'http://rdfs.org/ns/void#';
  const DC = 'http://purl.org/dc/terms/';
  const base = `<${statistics.baseIri}>`;
  const issued = `${statistics.issued.toISOString().slice(0, 19)}+00:00`;
  const lines = [
    `${base} ${RDF_TYPE} <${HDT}Dataset>`,
    `${base} ${RDF_TYPE} <${VOID}Dataset>`,
    `${base} <${VOID}triples> "${statistics.numTriples}"`,
    `${base} <${VOID}properties> "${statistics.numPredicates}"`,
    `${base} <${VOID}distinctSubjects> "${statistics.numSubjects}"`,
    `${base} <${VOID}distinctObjects> "${statistics.numObjects}"`,
    `${base} <${HDT}statisticalInformation> _:statistics`,
    `${base} <${HDT}publicationInformation> _:publicationInformation`,
    `${base} <${HDT}formatInformation> _:format`,
    `_:format <${HDT}dictionary> _:dictionary`,
    `_:format <${HDT}triples> _:triples`,
    `_:dictionary <${DC}format> ${DICTIONARY_FOUR}`,
    `_:dictionary <${HDT}dictionarynumSharedSubjectObject> "${statistics.numShared}"`,
    `_:dictionary <${HDT}dictionarymapping> "1"`,
    `_:dictionary <${HDT}dictionarysizeStrings> "${statistics.sizeStrings}"`,
    `_:dictionary <${HDT}dictionaryblockSize> "${BLOCK_SIZE}"`,
    `_:triples <${DC}format> ${TRIPLES_BITMAP}`,
    `_:triples <${HDT}triplesnumTriples> "${statistics.numTriples}"`,
    `_:triples <${HDT}triplesOrder> "SPO"`,
    `_:statistics <${HDT}hdtSize> "${statistics.hdtSize}"`,
    `_:publicationInformation <${DC}issued> "${issued}"`,
  ];
  const text = new TextEncoder().encode(lines.map(line => `${line} .\n`).join(''));
  return [
    serializeControlInformation(ControlInformationType.header, 'ntriples', { length: String(text.length) }),
    text,
  ];
}
