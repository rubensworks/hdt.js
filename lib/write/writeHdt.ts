import { DICTIONARY_FOUR } from '../dictionary/FourSectionDictionary';
import { ControlInformationType, serializeControlInformation } from '../format/ControlInformation';
import { TRIPLES_BITMAP } from '../triples/BitmapTriples';
import type { PfcWriter } from './PfcWriter';
import type { IHdtPart } from './StreamedParts';
import { memoryPart } from './StreamedParts';
import type { IBitmapTriplesParts } from './TriplesBuilder';

const HDT_V1 = '<http://purl.org/HDT/hdt#HDTv1>';
const BLOCK_SIZE = 16;

/**
 * Options for the header of HDT files.
 */
export interface IHdtHeaderOptions {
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
 * The dictionary sections of an HDT file that is being written, in the order shared, subjects, predicates, objects.
 */
export type IDictionaryWriters = [ PfcWriter, PfcWriter, PfcWriter, PfcWriter ];

/**
 * Bitmap triples of which the parts are serialized, in the order of bitmap Y, bitmap Z, array Y, and array Z.
 */
export interface ISerializedTriples {
  numTriples: number;
  parts: IHdtPart[];
}

/**
 * Serialize an HDT file from its dictionary sections and triples.
 * Parts that are written to temporary files are read once the header, which includes the size of the file, is written.
 * @param sections The dictionary sections.
 * @param triples The triples, or their serialized parts.
 * @param options Options.
 * @return Chunks of bytes.
 */
export async function* writeHdt(
  sections: IDictionaryWriters,
  triples: IBitmapTriplesParts | ISerializedTriples,
  options: IHdtHeaderOptions,
): AsyncGenerator<Uint8Array> {
  const [ shared, subjects, predicates, objects ] = sections;
  let sizeStrings = 0;
  const parts: IHdtPart[] = [];
  for (const section of sections) {
    sizeStrings += section.sizeStrings;
    parts.push(await section.serialize());
  }
  parts.unshift(memoryPart([ serializeControlInformation(ControlInformationType.dictionary, DICTIONARY_FOUR, {
    mapping: '1',
    sizeStrings: String(sizeStrings),
  }) ]));
  const triplesHeader = serializeControlInformation(ControlInformationType.triples, TRIPLES_BITMAP, { order: '1' });
  parts.push(memoryPart([ triplesHeader ]));
  parts.push(...'parts' in triples ? triples.parts : [ memoryPart(await serializeBitmapTriples(triples)) ]);
  const global = serializeControlInformation(ControlInformationType.global, HDT_V1, {});

  // The header contains the size of the whole file, including itself
  const otherSize = parts.reduce((size, part) => size + part.length, global.length);
  const statistics: IHeaderStatistics = {
    baseIri: options.baseIri ?? 'file://dataset.hdt',
    issued: options.issued ?? new Date(),
    numTriples: triples.numTriples,
    numPredicates: predicates.numStrings,
    numSubjects: shared.numStrings + subjects.numStrings,
    numObjects: shared.numStrings + objects.numStrings,
    numShared: shared.numStrings,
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
  for (const part of parts) {
    yield* part.chunks();
  }
}

async function serializeBitmapTriples(parts: IBitmapTriplesParts): Promise<Uint8Array[]> {
  return [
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
