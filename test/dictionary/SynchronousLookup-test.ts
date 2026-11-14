import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TripleComponentRole } from '../../lib/dictionary/FourSectionDictionary';
import { HdtDocument } from '../../lib/HdtDocument';
import { serializeHdt } from '../../lib/write/serializeHdt';

const DF = new DataFactory();

describe('Dictionary lookups in files that are read synchronously', () => {
  let path: string;

  beforeAll(async() => {
    // Strings of varying lengths, so that the first strings of blocks cross pages at all offsets
    const quads: RDF.Quad[] = [];
    for (let i = 0; i < 600; i++) {
      const subject = DF.namedNode(`http://example.org/subject/${'s'.repeat(i % 37)}${i}`);
      quads.push(DF.quad(subject, DF.namedNode(`http://example.org/p${i % 7}`), DF.literal(`${'o'.repeat(i % 53)}${i}`)));
      quads.push(DF.quad(subject, DF.namedNode('http://example.org/next'), DF.namedNode(`http://example.org/subject/${'s'.repeat((i + 1) % 37)}${i + 1}`)));
    }
    const chunks: Uint8Array[] = [];
    for await (const chunk of serializeHdt(quads)) {
      chunks.push(chunk);
    }
    path = join(mkdtempSync(join(tmpdir(), 'hdt-lookup-')), 'data.hdt');
    writeFileSync(path, Buffer.concat(chunks));
  });

  it('finds every string with pages smaller than strings', async() => {
    // Documents in memory search their strings differently
    const reference = await HdtDocument.fromBuffer(readFileSync(path));
    for (const pageSize of [ 64, 72, 80, 128 ]) {
      // Block offsets in pages too
      const residentSize = pageSize === 80 ? 0 : undefined;
      const document = await HdtDocument.fromFile(path, { pageSize, dictionaryPageSize: pageSize, residentSize });
      expect(document.dictionary.subjects.synchronous).toBe(true);
      const { dictionary } = document;
      for (const [ role, count ] of [
        [ TripleComponentRole.subject, dictionary.numSubjects ],
        [ TripleComponentRole.predicate, dictionary.numPredicates ],
        [ TripleComponentRole.object, dictionary.numObjects ],
      ]) {
        for (let id = 1; id <= count; id++) {
          await dictionary.ensureIds([ id ], 1, role);
          const value = dictionary.idToString(id, role);
          await expect(dictionary.stringToId(value, role)).resolves.toBe(id);
          await expect(dictionary.stringToId(`${value}~`, role)).resolves.toBe(0);
          await expect(dictionary.stringToId(value.slice(0, -1), role)).resolves
            .toBe(await reference.dictionary.stringToId(value.slice(0, -1), role));
        }
      }
    }
  }, 120_000);

  it('finds strings below the top levels of the search tree', async() => {
    // Sections of thousands of blocks, of which the search goes below the levels with kept first strings
    const quads: RDF.Quad[] = [];
    for (let i = 0; i < 80_000; i++) {
      quads.push(DF.quad(DF.namedNode(`http://example.org/s${i % 100}`), DF.namedNode('http://example.org/p'), DF.literal(`${'x'.repeat(i % 61)}${i}`)));
    }
    const chunks: Uint8Array[] = [];
    for await (const chunk of serializeHdt(quads)) {
      chunks.push(chunk);
    }
    const largePath = join(mkdtempSync(join(tmpdir(), 'hdt-lookup-')), 'large.hdt');
    writeFileSync(largePath, Buffer.concat(chunks));
    const reference = await HdtDocument.fromBuffer(readFileSync(largePath));
    // A tiny cache evicts the block offsets of the levels below
    for (const options of [{ pageSize: 64, dictionaryPageSize: 64, residentSize: 0, cacheSize: 4_096 }, {}]) {
      const { dictionary } = await HdtDocument.fromFile(largePath, options);
      expect(dictionary.objects.numBlocks).toBeGreaterThan(4_096);
      for (let id = 1; id <= dictionary.numObjects; id += 37) {
        const value = reference.dictionary.idToString(id, TripleComponentRole.object);
        await expect(dictionary.stringToId(value, TripleComponentRole.object)).resolves.toBe(id);
        await expect(dictionary.stringToId(`${value}~`, TripleComponentRole.object)).resolves.toBe(0);
      }
    }
  }, 120_000);
});
