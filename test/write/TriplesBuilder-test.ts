import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../../lib/HdtDocument';
import { serializeHdt } from '../../lib/write/serializeHdt';
import { TriplesBuilder } from '../../lib/write/TriplesBuilder';
import { normalizedSections, withNarrowObjects } from '../normalizeHdt';
import { readAsset } from '../util';

const DF = new DataFactory();
const EX = 'http://ex.org/';

async function write(quads: RDF.Quad[]): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const part of serializeHdt(quads)) {
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}

/**
 * Shuffle values in the same order every time.
 */
function shuffle<T>(values: T[]): T[] {
  const shuffled = [ ...values ];
  let seed = 1;
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (seed * 16_807) % 2_147_483_647;
    const j = seed % (i + 1);
    [ shuffled[i], shuffled[j] ] = [ shuffled[j], shuffled[i] ];
  }
  return shuffled;
}

describe('TriplesBuilder', () => {
  const { maxExactKey } = TriplesBuilder;

  afterEach(() => {
    TriplesBuilder.maxExactKey = maxExactKey;
  });

  describe.each([
    [ 'as numbers', maxExactKey ],
    [ 'by comparison, as numbers would be inexact', 0 ],
  ])('sorting the predicates and objects of a subject %s', (_, limit) => {
    beforeEach(() => {
      TriplesBuilder.maxExactKey = limit;
    });

    it.each([ 'writer', 'lists' ])(
      'writes shuffled triples of %s with duplicates like hdt-cpp, apart from the bits of objects',
      async(name) => {
        const original = readAsset(`${name}.hdt`);
        const document = await HdtDocument.fromBuffer(original);
        const quads = await document.match().toArray();
        const written = await write(shuffle([ ...quads, ...quads.slice(0, 10) ]));
        const numObjects = document.dictionary.shared.numStrings + document.dictionary.objects.numStrings;
        expect(normalizedSections(written)).toEqual(normalizedSections(await withNarrowObjects(original, numObjects)));
      },
    );

    it('writes a subject with many triples in order', async() => {
      const quads: RDF.Quad[] = [];
      for (let i = 0; i < 100; i++) {
        quads.push(DF.quad(DF.namedNode(`${EX}s`), DF.namedNode(`${EX}p${i % 3}`), DF.namedNode(`${EX}o${i}`)));
      }
      const document = await HdtDocument.fromBuffer(await write(shuffle(quads)));
      const pairs = (quad: RDF.Quad): string => `${quad.predicate.value} ${quad.object.value}`;
      expect((await document.match().toArray()).map(pairs)).toEqual(quads.map(pairs).sort());
    });
  });
});
