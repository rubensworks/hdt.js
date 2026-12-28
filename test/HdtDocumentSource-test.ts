import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { TripleComponentRole } from '../lib/dictionary/FourSectionDictionary';
import type { QuadTermName } from '../lib/DistinctTerms';
import { DistinctTerms } from '../lib/DistinctTerms';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { PinSet } from '../lib/io/PageCache';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { TriplesIndex } from '../lib/triples/TriplesIndex';
import { TriplesSearcher } from '../lib/triples/TriplesSearcher';
import { runSteps, runStepsSynchronously } from '../lib/util/Steps';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, readAsset } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');
const g = DF.variable('g');

const XSD = 'http://www.w3.org/2001/XMLSchema#';

function termString(term: RDF.Term): string {
  return term.termType === 'Literal' ?
    `Literal:${term.value}@${term.language}^^${term.datatype.value}` :
    `${term.termType}:${term.value}`;
}

function bindingsStrings(bindings: RDF.Bindings[]): string[] {
  return bindings.map(entry => JSON.stringify(Object.entries(<Record<string, RDF.Term>> <unknown> entry)
    .map(([ key, term ]) => `${key}=${termString(term)}`)));
}

describe('HdtDocument as RDF/JS source', () => {
  let document: HdtDocument;
  let blobDocument: HdtDocument;

  beforeAll(async() => {
    document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    blobDocument = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), {
      pageSize: 64,
      index: new ByteSourceBuffer(readAsset('edge.hdt.index.v1-1')),
    });
  });

  it('has features', () => {
    expect(document.synchronous).toBe(true);
    expect(document.features)
      .toEqual({
        quotedTripleFiltering: true,
        indexNodes: true,
        indexDistinctTerms: true,
        indexDistinctSubjectCounts: true,
        indexDistinctObjectCounts: true,
        unusedVariables: true,
        offsetLimit: true,
        encodedTerms: true,
        lazyTerms: true,
        bgp: true,
      });
    expect(blobDocument.synchronous).toBe(false);
    expect(blobDocument.features.lazyTerms).toBe(false);
    expect(blobDocument.features.indexDistinctTerms).toBe(false);
    expect(blobDocument.features.indexDistinctSubjectCounts).toBe(false);
    expect(blobDocument.features.indexDistinctObjectCounts).toBe(false);
    expect(blobDocument.getBindings).toBeUndefined();
    expect(blobDocument.countDistinctTerms).toBeUndefined();
    expect(blobDocument.matchDistinctTerms).toBeUndefined();
  });

  it('knows if there are blank nodes', async() => {
    expect(document.hasBlankNodes).toBe(true);
    expect((await HdtDocument.fromBuffer(readAsset('single.hdt'))).hasBlankNodes).toBe(false);
    expect((await HdtDocument.fromBuffer(readAsset('synthetic.hdt'))).hasBlankNodes).toBe(true);
    expect(blobDocument.hasBlankNodes).toBeUndefined();
  });

  describe('match', () => {
    it('produces quads', async() => {
      const quads = await document.match(DF.namedNode(`${EX}s1`), DF.namedNode(`${EX}p1`)).toArray();
      expect(quads.map(quad => termString(quad.object))).toEqual([ `NamedNode:${EX}o1`, `Literal:plain@^^${XSD}string` ]);
      await expect(document.match().toArray()).resolves.toHaveLength(12);
      await expect(document.match(null, null, null, DF.defaultGraph()).toArray()).resolves.toHaveLength(12);
      await expect(document.match(null, null, null, g).toArray()).resolves.toHaveLength(12);
      await expect(blobDocument.match().toArray()).resolves.toHaveLength(12);
    });

    it('produces nothing for named graphs', async() => {
      await expect(document.match(null, null, null, DF.namedNode(`${EX}g`)).toArray()).resolves.toEqual([]);
    });

    it('produces nothing for quoted triples', async() => {
      const quoted = DF.quad(DF.namedNode(`${EX}s1`), DF.namedNode(`${EX}p1`), DF.namedNode(`${EX}o1`));
      await expect(document.match(quoted).toArray()).resolves.toEqual([]);
    });

    it('filters repeated variables', async() => {
      const quads = await document.match(DF.variable('x'), null, DF.variable('x')).toArray();
      expect(quads.map(quad => termString(quad.subject))).toEqual([ `NamedNode:${EX}o1` ]);
    });
  });

  describe('indexes of synchronous documents', () => {
    it('are generated synchronously when needed', async() => {
      const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
      const spy = jest.spyOn(doc, 'getIndex');
      expect(doc.getBindings!(BF, s, DF.namedNode(`${EX}p1`), o, DF.defaultGraph())).toHaveLength(4);
      expect(spy).not.toHaveBeenCalled();
      await expect(doc.getIndex()).resolves.toBeDefined();
    });

    it('are generated when opening if eager', async() => {
      const spy = jest.spyOn(TriplesIndex, 'generateSteps');
      const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { eagerIndex: true });
      expect(spy).toHaveBeenCalledTimes(1);
      expect(doc.getBindings!(BF, s, DF.namedNode(`${EX}p1`), o, DF.defaultGraph())).toHaveLength(4);
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    });

    it('are loaded when opening if eager', async() => {
      const doc = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), {
        index: new ByteSourceBuffer(readAsset('edge.hdt.index.v1-1')),
        eagerIndex: true,
      });
      const spy = jest.spyOn(doc, 'getIndex');
      await expect(doc.match(null, DF.namedNode(`${EX}p1`)).toArray()).resolves.toHaveLength(4);
      expect(spy).not.toHaveBeenCalled();
    });

    it('are not generated if disabled', async() => {
      const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { generateIndex: false });
      expect(doc.getBindings!(BF, s, DF.namedNode(`${EX}p1`), o, DF.defaultGraph())).toHaveLength(4);
      await expect(doc.getIndex()).resolves.toBeUndefined();
    });
  });

  describe('matchBindings and getBindings', () => {
    const patterns: [string, RDF.Term, RDF.Term, RDF.Term, RDF.Term][] = [
      [ 'all', s, p, o, DF.defaultGraph() ],
      [ 'graph variable', s, DF.namedNode(`${EX}p1`), o, g ],
      [ 'graph variable as subject', g, p, o, g ],
      [ 'named graph', s, p, o, DF.namedNode(`${EX}g`) ],
      [ 'bound object', s, p, DF.literal('x'), DF.defaultGraph() ],
      [ 'repeated variable', DF.variable('x'), p, DF.variable('x'), DF.defaultGraph() ],
    ];

    it.each(patterns)('produces the same bindings for %s', async(_name, subject, predicate, object, graph) => {
      const expected = bindingsStrings(document.getBindings!(BF, subject, predicate, object, graph));
      expect(bindingsStrings(await document.matchBindings(BF, subject, predicate, object, graph).toArray()))
        .toEqual(expected);
      expect(bindingsStrings(await blobDocument.matchBindings(BF, subject, predicate, object, graph).toArray()))
        .toEqual(expected);
    });

    it('binds graph variables to the default graph', () => {
      const bindings = document.getBindings!(BF, s, DF.namedNode(`${EX}p3`), o, g);
      expect(bindingsStrings(bindings)).toEqual([
        JSON.stringify([ `s=NamedNode:${EX}o1`, 'o=BlankNode:b1', 'g=DefaultGraph:' ]),
        JSON.stringify([ `s=NamedNode:${EX}o1`, `o=Literal:x@^^${XSD}string`, 'g=DefaultGraph:' ]),
      ]);
      expect(document.getBindings!(BF, g, p, o, g)).toEqual([]);
    });
  });

  describe('counting', () => {
    it('counts quads', async() => {
      await expect(document.countQuads()).resolves.toBe(12);
      await expect(document.countQuads(DF.namedNode(`${EX}s1`))).resolves.toBe(6);
      await expect(document.countQuads(undefined, undefined, undefined, DF.namedNode(`${EX}g`))).resolves.toBe(0);
    });

    it('counts quads as exact or estimated cardinalities', async() => {
      await expect(document.countQuadsCardinality()).resolves.toEqual({ type: 'exact', value: 12 });
      await expect(document.countQuadsCardinality(s, undefined, s)).resolves.toEqual({ type: 'estimate', value: 12 });
      await expect(document.countQuadsCardinality(undefined, undefined, undefined, DF.namedNode(`${EX}g`)))
        .resolves.toEqual({ type: 'exact', value: 0 });
    });

    it('estimates the counts of patterns that need an index in documents without index', async() => {
      const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { generateIndex: false });
      const predicate = DF.namedNode(`${EX}p1`);
      const all = (await doc.countQuadsCardinality()).value;
      await expect(doc.countQuadsCardinality(undefined, predicate)).resolves.toEqual({ type: 'estimate', value: all });
      await expect(doc.countQuads(undefined, predicate)).resolves.toBe(all);
      await expect(doc.match(undefined, predicate).toArray()).resolves.toHaveLength(4);
    });
  });

  describe('nodes', () => {
    it('counts and produces nodes', async() => {
      expect(document.countNodes(DF.defaultGraph())).toBe(11);
      expect(document.countNodes(g)).toBe(11);
      expect(document.countNodes(DF.namedNode(`${EX}g`))).toBe(0);
      // The count includes the equal literals "x" and "x"^^xsd:string separately
      const nodes = await document.matchNodes(g).toArray();
      expect(nodes).toHaveLength(10);
      expect(nodes.every(([ graph ]) => graph.termType === 'DefaultGraph')).toBe(true);
      expect(new Set(nodes.map(([ , node ]) => termString(node))).size).toBe(10);
      const expected = new Set((await document.match().toArray())
        .flatMap(quad => [ termString(quad.subject), termString(quad.object) ]));
      expect(new Set(nodes.map(([ , node ]) => termString(node)))).toEqual(expected);
      await expect(document.matchNodes(DF.namedNode(`${EX}g`)).toArray()).resolves.toEqual([]);
      await expect(blobDocument.matchNodes(DF.defaultGraph()).toArray()).resolves.toHaveLength(10);
    });
  });

  describe('distinct terms', () => {
    const names: QuadTermName[] = [ 'subject', 'predicate', 'object', 'graph' ];
    const combinations: QuadTermName[][] = [];
    for (let mask = 1; mask < 16; mask++) {
      combinations.push(names.filter((_, i) => mask & (1 << i)));
    }

    it.each([ 'edge', 'synthetic' ])('match a naive computation for %s', async(name) => {
      const doc = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`));
      const quads = await doc.match().toArray();
      // Quads are produced in the same order as triple ids
      const idTriples: Record<QuadTermName, number>[] = [];
      for await (const batch of doc.matchTripleIds(0, 0, 0)) {
        for (let i = 0; i < batch.length; i++) {
          const { subjects, predicates, objects } = batch;
          idTriples.push({ subject: subjects[i], predicate: predicates[i], object: objects[i], graph: 0 });
        }
      }
      const filtersList: (RDF.Term | undefined)[][] = [
        [],
        [ undefined, quads[3].predicate ],
        [ quads[5].subject ],
        [ undefined, undefined, quads[7].object ],
        [ quads[2].subject, quads[2].predicate ],
        [ undefined, quads[4].predicate, quads[4].object, DF.defaultGraph() ],
        [ undefined, undefined, DF.literal('x') ],
      ];
      for (const filters of filtersList) {
        const positions: QuadTermName[] = [ 'subject', 'predicate', 'object' ];
        const matching = quads.map((quad, index) => index).filter(index => positions
          .every((position, i) => !filters[i] || filters[i].equals(quads[index][position])));
        for (const termNames of combinations) {
          const expected = new Set(matching.map(index => termNames
            .map(position => termString(quads[index][position])).join(' ')));
          const actual = (await doc.matchDistinctTerms!(termNames, filters).toArray())
            .map(terms => terms.map(termString).join(' '));
          expect([ termNames, filters, actual.sort() ]).toEqual([ termNames, filters, [ ...expected ].sort() ]);
          // Counts are based on ids, which differ for equal literals such as "a"@en and "a"@EN
          const expectedIds = new Set(matching.map(index => termNames
            .map(position => idTriples[index][position]).join(' ')));
          expect([ termNames, filters, doc.countDistinctTerms!(termNames, filters) ])
            .toEqual([ termNames, filters, expectedIds.size ]);
        }
      }
    });

    it('produces nothing for unknown terms and named graphs', async() => {
      expect(document.countDistinctTerms!([ 'subject' ], [ DF.namedNode(`${EX}x`) ])).toBe(0);
      expect(document.countDistinctTerms!([ 'subject' ], [ undefined, undefined, undefined, g ])).toBe(4);
      expect(document.countDistinctTerms!([ 'subject' ], [ undefined, undefined, undefined, DF.namedNode(`${EX}g`) ]))
        .toBe(0);
      await expect(document.matchDistinctTerms!([ 'subject' ], [ DF.namedNode(`${EX}x`) ]).toArray())
        .resolves.toEqual([]);
    });

    it('caches counts', () => {
      const spy = jest.spyOn(document.searcher, 'searchSteps');
      document.countDistinctTerms!([ 'subject', 'object' ], [ undefined, DF.namedNode(`${EX}p2`) ]);
      document.countDistinctTerms!([ 'subject', 'object' ], [ undefined, DF.namedNode(`${EX}p2`) ]);
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    });

    describe('of the subjects and objects of a predicate', () => {
      const p1 = DF.namedNode(`${EX}p1`);
      let subjects: number;
      let objects: number;

      beforeAll(async() => {
        const quads = await document.match(undefined, p1).toArray();
        subjects = new Set(quads.map(quad => quad.subject.value)).size;
        // Objects are counted by id, as in the differential tests
        objects = (await Promise.all(quads.map(quad => document.termToIds(quad.object, TripleComponentRole.object))))
          .flat().filter((id, i, ids) => ids.indexOf(id) === i).length;
      });

      it('are counted from the index', () => {
        const spy = jest.spyOn(document.searcher, 'searchSteps');
        const distinctTerms = new DistinctTerms(document);
        expect(distinctTerms.count([ 'subject' ], [ undefined, p1 ])).toBe(subjects);
        expect(distinctTerms.count([ 'object' ], [ undefined, p1 ])).toBe(objects);
        const filters = [ undefined, p1, undefined, DF.defaultGraph() ];
        expect(distinctTerms.count([ 'graph', 'predicate', 'subject' ], filters)).toBe(subjects);
        expect(distinctTerms.count([ 'graph', 'predicate', 'object' ], filters)).toBe(objects);
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
        expect(subjects).toBeGreaterThan(1);
        expect(objects).toBeGreaterThan(1);
      });

      it('are counted for predicates that are not in the index', async() => {
        expect(runStepsSynchronously(document.searcher.countPredicateSubjectsSteps(1_000))).toBe(0);
        expect(runStepsSynchronously(document.searcher.countPredicateObjectsSteps(1_000))).toBe(0);
        await expect(runSteps(blobDocument.searcher.countPredicateSubjectsSteps(1_000))).resolves.toBe(0);
      });

      it('are counted from an index that must be loaded', async() => {
        const id = await document.dictionary.stringToId(`${EX}p1`, TripleComponentRole.predicate);
        await expect(runSteps(blobDocument.searcher.countPredicateSubjectsSteps(id))).resolves.toBe(subjects);
        await expect(runSteps(blobDocument.searcher.countPredicateObjectsSteps(id))).resolves.toBe(objects);
      });

      it('count the objects of each predicate once', async() => {
        // An index that is read, rather than generated, has no counts
        const generated = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
        const chunks: Uint8Array[] = [];
        for await (const chunk of generated.serializeIndex()) {
          chunks.push(chunk);
        }
        const index = new ByteSourceBuffer(new Uint8Array(Buffer.concat(chunks)));
        const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index });
        const spy = jest.spyOn(<any> TriplesSearcher.prototype, 'countObjectsOfPredicateSteps');
        const p2 = DF.namedNode(`${EX}p2`);
        doc.countDistinctTerms!([ 'object' ], [ undefined, p1 ]);
        expect(spy).toHaveBeenCalledTimes(1);
        doc.countDistinctTerms!([ 'object' ], [ undefined, p2 ]);
        // Views of the document share the counts
        doc.withDeletions(undefined).countDistinctTerms!([ 'object' ], [ undefined, p2 ]);
        expect(spy).toHaveBeenCalledTimes(2);
        spy.mockRestore();
      });

      it('count objects of frequent and rare predicates', async() => {
        // 300 objects take 9 bits, so a bitmap of them is used for predicates of at least 16 triples
        const people = Array.from({ length: 300 }, (value, i) => DF.namedNode(`${EX}person${i}`));
        const knows = DF.namedNode(`${EX}knows`);
        const likes = DF.namedNode(`${EX}likes`);
        const quads = [
          ...people.map((person, i) => DF.quad(person, knows, people[(i * 7) % 150])),
          DF.quad(people[0], likes, people[1]),
          DF.quad(people[2], likes, people[1]),
          DF.quad(people[3], likes, DF.literal('a')),
        ];
        const parts: Uint8Array[] = [];
        for await (const chunk of serializeHdt(quads)) {
          parts.push(chunk);
        }
        const doc = await HdtDocument.fromBuffer(new Uint8Array(Buffer.concat(parts)));
        expect(doc.searcher.triples.arrayZ.bits).toBe(9);
        expect(doc.countDistinctTerms!([ 'object' ], [ undefined, knows ])).toBe(150);
        expect(doc.countDistinctTerms!([ 'object' ], [ undefined, likes ])).toBe(2);
        await doc.close();
      });

      it('are counted without an index', async() => {
        const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index: false, generateIndex: false });
        expect(doc.features.indexDistinctSubjectCounts).toBe(false);
        expect(doc.features.indexDistinctObjectCounts).toBe(false);
        expect(doc.withDeletions(undefined).features.indexDistinctSubjectCounts).toBe(false);
        expect(doc.countDistinctTerms!([ 'subject' ], [ undefined, p1 ])).toBe(subjects);
        expect(doc.countDistinctTerms!([ 'object' ], [ undefined, p1 ])).toBe(objects);
        expect(runStepsSynchronously(doc.searcher.countPredicateObjectsSteps(1))).toBeUndefined();
      });

      it('are counted from an index that may not be generated', async() => {
        const doc = await HdtDocument.fromBuffer(readAsset('edge.hdt'), {
          index: new ByteSourceBuffer(readAsset('edge.hdt.index.v1-1')),
          generateIndex: false,
        });
        expect(doc.features.indexDistinctSubjectCounts).toBe(true);
        expect(doc.features.indexDistinctObjectCounts).toBe(true);
        expect(doc.withDeletions(undefined).features.indexDistinctSubjectCounts).toBe(true);
        expect(doc.countDistinctTerms!([ 'subject' ], [ undefined, p1 ])).toBe(subjects);
        expect(doc.countDistinctTerms!([ 'object' ], [ undefined, p1 ])).toBe(objects);
      });

      it('are counted exactly with deletions', async() => {
        const quads = await document.match(undefined, p1).toArray();
        const all = await document.match().toArray();
        const first = all.findIndex(quad => quad.equals(quads[0]));
        const view = document.withDeletions(await TripleDeletions.create(document.triples, [ first ]));
        expect(view.features.indexDistinctSubjectCounts).toBe(false);
        expect(view.features.indexDistinctObjectCounts).toBe(false);
        const remaining = new Set((await view.match(undefined, p1).toArray()).map(quad => quad.subject.value)).size;
        expect(view.countDistinctTerms!([ 'subject' ], [ undefined, p1 ])).toBe(remaining);
      });
    });

    it('deduplicates tuples of large ids', () => {
      const filters = [ undefined, DF.namedNode(`${EX}p1`) ];
      const large = <HdtDocument> <unknown> {
        dictionary: { numSubjects: 2 ** 30, numPredicates: 2 ** 30, numObjects: 2 ** 30 },
        searcher: document.searcher,
        toIdPatternsSteps: document.toIdPatternsSteps.bind(document),
      };
      // Pairs of subjects and objects of all triples are not distinct, since triples also differ in predicates
      expect(new DistinctTerms(large).count([ 'subject', 'object' ]))
        .toBe(document.countDistinctTerms!([ 'subject', 'object' ]));
      expect(new DistinctTerms(large).count([ 'subject', 'object' ], filters))
        .toBe(document.countDistinctTerms!([ 'subject', 'object' ], filters));
    });

    it('limits the number of cached counts', () => {
      const distinctTerms = new DistinctTerms(document);
      const counts: Map<string, number> = (<any> distinctTerms).counts;
      for (let i = 0; i < 10_000; i++) {
        counts.set(`${i}`, i);
      }
      expect(distinctTerms.count([ 'subject' ])).toBe(4);
      expect(counts.size).toBe(1);
    });
  });

  describe('equal literals', () => {
    it('are found when data must be loaded', async() => {
      const doc = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), { pageSize: 64, index: false });
      const term = DF.literal('x');
      const [ plain, typed ] = (await doc.termToIds(term, TripleComponentRole.object))!;
      const fresh = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), { pageSize: 64, index: false });
      await expect(runSteps(fresh.equalLiteralSteps(typed, term, new PinSet()))).resolves.toBe(plain);
      await expect(runSteps(fresh.equalLiteralSteps(plain, term, new PinSet()))).resolves.toBe(plain);
      await expect(runSteps(fresh.equalLiteralSteps(1, DF.namedNode(`${EX}o1`), new PinSet()))).resolves.toBe(0);
      await expect(runSteps(fresh.equalLiteralSteps(typed, DF.literal('y'), new PinSet()))).resolves.toBe(0);
    });
  });

  describe('prefixes', () => {
    it('are found when data must be loaded', async() => {
      const doc = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]), { pageSize: 64, index: false });
      await expect(runSteps(doc.dictionary.objects.hasPrefixSteps('"', new PinSet()))).resolves.toBe(true);
      await expect(runSteps(doc.dictionary.objects.hasPrefixSteps('~', new PinSet()))).resolves.toBe(false);
      await expect(runSteps(doc.dictionary.objects.hasPrefixSteps('"x"', new PinSet()))).resolves.toBe(true);
    });
  });
});
