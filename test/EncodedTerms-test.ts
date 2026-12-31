import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import { DataFactory } from 'rdf-data-factory';
import { TripleComponentRole } from '../lib/dictionary/FourSectionDictionary';
import { EncodedTerm } from '../lib/EncodedTerm';
import { HdtDocument } from '../lib/HdtDocument';
import type { KeyedStepsIterator } from '../lib/SubjectOrderedSearch';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { serializeHdtStrings } from '../lib/write/serializeHdt';
import { BF } from './util';

const DF = new DataFactory();
const EX = 'http://ex.org/';
const XSD = 'http://www.w3.org/2001/XMLSchema#';
const s = DF.variable('s');
const p = DF.variable('p');
const o = DF.variable('o');
const G = DF.defaultGraph();
const p1 = DF.namedNode(`${EX}p1`);
const p2 = DF.namedNode(`${EX}p2`);
const p3 = DF.namedNode(`${EX}p3`);

/**
 * Triples with shared, subject-only, and object-only IRIs, shared and subject-only blank nodes,
 * a predicate that is also an object, and a literal with two strings.
 */
function createStrings(literalSubject: boolean): string[] {
  const strings: string[] = [];
  const add = (...triple: string[]): void => {
    strings.push(...triple);
  };
  for (let i = 0; i < 40; i++) {
    add(`${EX}s${i}`, `${EX}p1`, `${EX}a${i % 20}`);
    add(`${EX}a${i % 20}`, `${EX}p1`, `${EX}o${i % 5}`);
    add(`${EX}s${i}`, `${EX}p3`, '"y"@en');
    add(`${EX}a${i % 20}`, `${EX}p2`, i % 2 === 0 ? '"x"' : `"x"^^<${XSD}string>`);
  }
  add(`${EX}a0`, `${EX}p2`, `${EX}p1`);
  add('_:b1', `${EX}p1`, `${EX}a1`);
  add(`${EX}a2`, `${EX}p2`, '_:b1');
  add('_:b2', `${EX}p1`, `"1"^^<${XSD}integer>`);
  add(`${EX}a3`, `${EX}a3`, `${EX}o1`);
  add(`${EX}a4`, `${EX}p4`, `${EX}a4`);
  if (literalSubject) {
    add('"lit"', `${EX}p1`, `${EX}a0`);
  }
  return strings;
}

async function createHdt(literalSubject = false): Promise<Uint8Array<ArrayBuffer>> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of serializeHdtStrings([ createStrings(literalSubject) ])) {
    chunks.push(chunk);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

const REMOTE = { orderedBindings: true, pageSize: 64, dictionaryPageSize: 64, cacheSize: 4_096, batchSize: 7 };

function entries(bindings: RDF.Bindings): [string, RDF.Term][] {
  return Object.entries(<Record<string, RDF.Term>> <unknown> bindings);
}

function bindingsString(bindings: RDF.Bindings): string {
  return JSON.stringify(entries(bindings).map(([ key, term ]) => [
    key,
    term.termType,
    term.value,
    (<RDF.Literal> term).language ?? '',
    (<RDF.Literal> term).datatype?.value ?? '',
  ]));
}

function terms(bindings: RDF.Bindings[]): RDF.Term[] {
  return bindings.flatMap(item => entries(item).map(([ , term ]) => term));
}

function all<T>(iterator: AsyncIterator<T>): Promise<T[]> {
  return iterator.toArray();
}

async function decodeAll(document: HdtDocument, bindings: RDF.Bindings[]): Promise<void> {
  await document.decodeTerms(terms(bindings));
}

/**
 * Read up to the given number of items.
 */
async function read<T>(iterator: AsyncIterator<T>, count: number): Promise<T[]> {
  const items: T[] = [];
  while (items.length < count) {
    const item = iterator.read();
    if (item !== null) {
      items.push(item);
    } else if (iterator.done) {
      break;
    } else {
      await new Promise(resolve => setImmediate(resolve));
    }
  }
  return items;
}

function encodedOf(bindings: RDF.Bindings, variable: RDF.Variable): EncodedTerm {
  return <EncodedTerm> <unknown> (<Record<string, RDF.Term>> <unknown> bindings)[variable.value];
}

/**
 * Let a document wait for the ranges of term types rather than decode terms.
 */
function withoutDecodes(document: HdtDocument): HdtDocument {
  (<any> document).decodesWithoutRanges = 0;
  return document;
}

function termOf(bindings: RDF.Bindings, variable: RDF.Variable): RDF.Term {
  return (<Record<string, RDF.Term>> <unknown> bindings)[variable.value];
}

describe('encoded terms', () => {
  let data: Uint8Array<ArrayBuffer>;
  let literalData: Uint8Array<ArrayBuffer>;

  beforeAll(async() => {
    data = await createHdt();
    literalData = await createHdt(true);
  });

  const documents: [string, () => Promise<HdtDocument>][] = [
    [ 'in memory', () => HdtDocument.fromBuffer(data) ],
    [ 'lazily loaded', () => HdtDocument.fromBlob(new Blob([ data ]), REMOTE) ],
    [ 'a view', async() => {
      const document = await HdtDocument.fromBuffer(data);
      return document.withDeletions(TripleDeletions.empty(document.triples));
    } ],
    [ 'a lazily loaded view', async() => {
      const document = await HdtDocument.fromBlob(new Blob([ data ]), REMOTE);
      return document.withDeletions(TripleDeletions.empty(document.triples));
    } ],
  ];

  const patterns: [string, RDF.Term, RDF.Term, RDF.Term][] = [
    [ '?s ?p ?o', s, p, o ],
    [ '?s <p1> ?o', s, p1, o ],
    [ '<a0> ?p ?o', DF.namedNode(`${EX}a0`), p, o ],
    [ '?s ?p <a1>', s, p, DF.namedNode(`${EX}a1`) ],
    [ '?s <p2> "x"', s, p2, DF.literal('x') ],
    [ '?s <p3> ?o', s, p3, o ],
    [ '?s ?s ?o', s, s, o ],
    [ '?s ?p ?s', s, p, s ],
    [ '_:b1 ?p ?o', DF.blankNode('b1'), p, o ],
  ];

  describe.each(documents)('of %s', (_name, open) => {
    let document: HdtDocument;
    let plain: HdtDocument;

    beforeEach(async() => {
      document = await open();
      plain = await HdtDocument.fromBuffer(data, { orderedBindings: false });
    });

    it('has the feature', () => {
      expect(document.features.encodedTerms).toBe(true);
    });

    it.each(patterns)('matches %s like without encoded terms', async(_pattern, subject, predicate, object) => {
      const encoded = await all(document.matchBindings(BF, subject, predicate, object, G, { encodedTerms: true }));
      // Predicates that are also other terms are compared by value
      const repeatsPredicate = predicate.equals(subject) || predicate.equals(object);
      for (const term of terms(encoded)) {
        expect(term instanceof EncodedTerm).toBe(!repeatsPredicate);
        expect(document.isEncodedTerm(term)).toBe(!repeatsPredicate);
      }
      await decodeAll(document, encoded);
      const expected = await all(plain.matchBindings(BF, subject, predicate, object, G));
      expect(encoded.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
      expect(encoded.length).toBeGreaterThan(0);
    });

    it.each(patterns)('matches %s in batches with encoded terms', async(_pattern, subject, predicate, object) => {
      const batches = document.getBindingsBatch(BF, [[ subject, predicate, object, G ]], { encodedTerms: true });
      const [ encoded ] = await batches;
      await decodeAll(document, encoded);
      const expected = await all(plain.matchBindings(BF, subject, predicate, object, G));
      expect(encoded.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
    });

    it('looks up encoded terms in all positions', async() => {
      const triples = await all(document.matchBindings(BF, s, p, o, G, { encodedTerms: true }));
      await decodeAll(document, triples);
      for (const triple of triples) {
        for (const pattern of [
          [ encodedOf(triple, s), p, o ],
          [ s, encodedOf(triple, p), o ],
          [ s, p, encodedOf(triple, o) ],
          // Terms in other roles than their own
          [ encodedOf(triple, o), p, o ],
          [ s, encodedOf(triple, s), o ],
          [ s, p, encodedOf(triple, s) ],
        ]) {
          const [ subject, predicate, object ] = <RDF.Term[]> <unknown[]> pattern;
          const decoded = pattern.map(term => term instanceof EncodedTerm ? term.decode() : term);
          const encoded = await all(document.matchBindings(BF, subject, predicate, object, G, { encodedTerms: true }));
          await decodeAll(document, encoded);
          const expected = await all(plain.matchBindings(BF, decoded[0], decoded[1], decoded[2], G));
          expect(encoded.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
        }
      }
    });

    it('looks up encoded terms together with terms of which the ids are not known yet', async() => {
      const fresh = await open();
      const triples = await all(fresh.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
      const subject = triples.map(item => termOf(item, s)).find(term => term.termType === 'NamedNode')!;
      const objectOnly = triples.map(item => encodedOf(item, o))
        .find(term => term.idFor(TripleComponentRole.subject) === 0)!;
      // P2 and p3 were not looked up in this document
      const objects = await all(fresh.matchBindings(BF, subject, p2, o, G, { encodedTerms: true }));
      await decodeAll(fresh, objects);
      const expected = await all(plain.matchBindings(BF, DF.namedNode(subject.value), p2, o, G));
      expect(objects.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
      await expect(all(fresh.matchBindings(BF, <RDF.Term> <unknown> objectOnly, p3, o, G, { encodedTerms: true })))
        .resolves
        .toHaveLength(0);
    });

    it('looks up undecoded literals by their strings', async() => {
      const fresh = await open();
      const [ triple ] = await all(fresh.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G, { encodedTerms: true }));
      const literal = encodedOf(triple, o);
      expect(literal.termType).toBe('Literal');
      const subjects = await all(fresh
        .matchBindings(BF, s, p3, <RDF.Term> <unknown> literal, G, { encodedTerms: true }));
      expect(subjects).toHaveLength(40);
    });

    it('looks up encoded terms of other documents by their strings', async() => {
      const other = await HdtDocument.fromBuffer(data);
      const [ triple ] = await all(other.matchBindings(BF, s, p2, DF.namedNode(`${EX}p1`), G, { encodedTerms: true }));
      const encoded = await all(document.matchBindings(BF, termOf(triple, s), p2, o, G, { encodedTerms: true }));
      await decodeAll(document, encoded);
      expect(encoded).toHaveLength(2);
      expect(document.isEncodedTerm(termOf(triple, s))).toBe(false);
    });

    it('compares terms of the same dictionary by id', async() => {
      const objects = await all(document.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
      const subjects = await all(document.matchBindings(BF, s, p2, o, G, { encodedTerms: true }));
      await decodeAll(document, [ ...objects, ...subjects ]);
      const a1Object = objects.map(item => encodedOf(item, o)).find(term => term.value === `${EX}a1`)!;
      const a1Subject = subjects.map(item => encodedOf(item, s)).find(term => term.value === `${EX}a1`)!;
      expect(a1Object.role).toBe(TripleComponentRole.object);
      expect(a1Subject.role).toBe(TripleComponentRole.subject);
      // Shared terms have the same id in both roles
      expect(a1Object.equals(<RDF.Term> <unknown> a1Subject)).toBe(true);
      expect(a1Object.equals(<RDF.Term> <unknown> a1Object)).toBe(true);
      // Terms of other sections are different
      const o1 = objects.map(item => encodedOf(item, o))
        .find(term => term.idFor(TripleComponentRole.subject) === 0)!;
      expect(o1.equals(<RDF.Term> <unknown> a1Subject)).toBe(false);
      expect(a1Subject.equals(<RDF.Term> <unknown> o1)).toBe(false);
    });

    it('compares terms by their values if their ids do not tell', async() => {
      const predicates = await all(document.matchBindings(BF, DF.namedNode(`${EX}a0`), p, o, G, { encodedTerms: true }));
      const objects = await all(document.matchBindings(BF, DF.namedNode(`${EX}a0`), p2, o, G, { encodedTerms: true }));
      await decodeAll(document, [ ...predicates, ...objects ]);
      const predicate = predicates.map(item => encodedOf(item, p)).find(term => term.value === `${EX}p1`)!;
      const object = objects.map(item => encodedOf(item, o)).find(term => term.value === `${EX}p1`)!;
      expect(predicate.idFor(TripleComponentRole.object)).toBeUndefined();
      expect(object.idFor(TripleComponentRole.predicate)).toBeUndefined();
      expect(predicate.equals(<RDF.Term> <unknown> object)).toBe(true);
      expect(object.equals(<RDF.Term> <unknown> predicate)).toBe(true);

      // Literals with different strings
      const literals = await all(document.matchBindings(BF, s, p2, DF.literal('x'), G, { encodedTerms: true }));
      expect(literals).toHaveLength(20);
      const strings = await all(document.matchBindings(BF, s, p2, o, G, { encodedTerms: true }));
      const xs = [ ...new Map(strings.map(item => encodedOf(item, o)).filter(term => term.termType === 'Literal')
        .map(term => [ term.id, term ])).values() ];
      expect(xs).toHaveLength(2);
      await document.decodeTerms(<RDF.Term[]> <unknown[]> xs);
      expect(xs[0].equals(<RDF.Term> <unknown> xs[1])).toBe(true);
      expect(xs[0].equals(<RDF.Term> <unknown> xs[0])).toBe(true);
    });

    it('compares encoded terms with other terms', async() => {
      const [ triple ] = await all(document.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G, { encodedTerms: true }));
      const literal = encodedOf(triple, o);
      await document.decodeTerms([ <RDF.Term> <unknown> literal ]);
      expect(literal.equals(DF.literal('y', 'en'))).toBe(true);
      expect(literal.equals(DF.literal('y'))).toBe(false);
      expect(literal.equals(null)).toBe(false);
      expect(literal.equals(undefined)).toBe(false);
      expect(literal.equals(DF.variable('o'))).toBe(false);
      expect(literal.value).toBe('y');
      expect(literal.language).toBe('en');
      expect(literal.direction).toBeFalsy();
      expect(literal.datatype!.value).toBe('http://www.w3.org/1999/02/22-rdf-syntax-ns#langString');
      expect(JSON.parse(JSON.stringify(literal))).toMatchObject({ termType: 'Literal', value: 'y' });
    });

    it('compares IRIs with recently looked up IRIs by id', async() => {
      const fresh = withoutDecodes(await open());
      const a1 = DF.namedNode(`${EX}a1`);
      const a2 = DF.namedNode(`${EX}a2`);
      // Looking up the IRIs caches their ids
      await expect(all(fresh.matchBindings(BF, s, p1, a1, G, { encodedTerms: true }))).resolves.toHaveLength(3);
      await expect(all(fresh.matchBindings(BF, s, p1, a2, G, { encodedTerms: true }))).resolves.toHaveLength(2);
      const objects = await all(fresh.matchBindings(BF, DF.namedNode(`${EX}s1`), p1, o, G, { encodedTerms: true }));
      const object = encodedOf(objects[0], o);
      expect(object.equals(a1)).toBe(true);
      expect(object.equals(a2)).toBe(false);
      expect(object.decoded).toBeUndefined();
      // Others are compared by value
      expect(object.equals(DF.namedNode(`${EX}unknown`))).toBe(false);
      expect(object.equals(DF.blankNode('a1'))).toBe(false);
      await fresh.decodeTerms([ <RDF.Term> <unknown> object ]);
      expect(object.equals(a1)).toBe(true);
    });

    it('decodes blank nodes', async() => {
      const fresh = await open();
      const bindings = await all(fresh.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
      const blankNodes = bindings.map(item => encodedOf(item, s)).filter(term => term.termType === 'BlankNode');
      expect(blankNodes).toHaveLength(2);
      for (const term of blankNodes) {
        expect(term.decoded).toBeDefined();
      }
      const objects = await all(fresh.matchBindings(BF, DF.namedNode(`${EX}a2`), p2, o, G, { encodedTerms: true }));
      expect(objects.map(item => encodedOf(item, o).decoded)).toContainEqual(DF.blankNode('b1'));
    });

    it('does not decode other terms', async() => {
      expect(document.decodeTerms([ DF.namedNode(`${EX}a1`) ])).toBeUndefined();
      const other = await HdtDocument.fromBuffer(data);
      const [ triple ] = await all(other.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
      expect(document.decodeTerms([ <RDF.Term> <unknown> encodedOf(triple, s) ])).toBeUndefined();
    });
  });

  describe('of a document that loads synchronously', () => {
    let document: HdtDocument;

    beforeEach(async() => {
      document = await HdtDocument.fromBuffer(data);
    });

    it('decodes terms once their values are read', async() => {
      expect(document.features.lazyTerms).toBe(true);
      const [ triple ] = await all(document.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G, { encodedTerms: true }));
      const literal = encodedOf(triple, o);
      expect(literal.decoded).toBeUndefined();
      expect(document.decodeTerms([ <RDF.Term> <unknown> literal ])).toBeUndefined();
      expect(literal.value).toBe('y');
      expect(literal.decoded).toBe(literal.decode());
    });

    it('gets bindings with encoded terms', () => {
      // The first call determines the term types of ids
      const first = document.getBindings!(BF, DF.namedNode(`${EX}s0`), p1, o, G, { encodedTerms: true });
      const second = document.getBindings!(BF, DF.namedNode(`${EX}s0`), p1, o, G, { encodedTerms: true });
      expect(first.map(bindingsString)).toEqual(second.map(bindingsString));
      expect(encodedOf(second[0], o)).toBeInstanceOf(EncodedTerm);
      expect(encodedOf(second[0], o).value).toBe(`${EX}a0`);
      const known = document.getBindings!(BF, s, p1, DF.namedNode(`${EX}a1`), G, { encodedTerms: true });
      expect(known).toHaveLength(3);
    });

    it('looks up known encoded terms', () => {
      document.getBindings!(BF, s, p1, o, G, { encodedTerms: true });
      const [ triple ] = document.getBindings!(BF, DF.namedNode(`${EX}s1`), p1, o, G, { encodedTerms: true });
      const object = encodedOf(triple, o);
      const [ objectTriple ] = document.getBindings!(BF, DF.namedNode(`${EX}a0`), p1, o, G, { encodedTerms: true });
      const objectOnly = encodedOf(objectTriple, o);
      const [ literalTriple ] = document.getBindings!(BF, DF.namedNode(`${EX}s1`), p3, o, G, { encodedTerms: true });
      const literal = encodedOf(literalTriple, o);
      const term = (encoded: EncodedTerm): RDF.Term => <RDF.Term> <unknown> encoded;
      expect(document.getBindings!(BF, term(object), p1, o, G, { encodedTerms: true })).toHaveLength(1);
      expect(document.getBindings!(BF, s, p1, term(object), G, { encodedTerms: true })).toHaveLength(3);
      expect(document.getBindings!(BF, term(objectOnly), p1, o, G, { encodedTerms: true })).toHaveLength(0);
      expect(document.getBindings!(BF, s, p3, term(literal), G, { encodedTerms: true })).toHaveLength(40);
      expect(document.getBindings!(BF, s, term(object), o, G, { encodedTerms: true })).toHaveLength(0);
    });
  });

  describe('of a document that loads lazily', () => {
    let document: HdtDocument;

    beforeEach(async() => {
      document = await HdtDocument.fromBlob(new Blob([ data ]), REMOTE);
    });

    it('decodes terms only when asked to', async() => {
      withoutDecodes(document);
      expect(document.features.lazyTerms).toBe(false);
      const bindings = await all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }));
      const subjects = bindings.map(item => encodedOf(item, s));
      expect(subjects.every(term => !term.decoded)).toBe(true);
      const loading = document.decodeTerms(<RDF.Term[]> <unknown[]> subjects);
      expect(loading).toBeInstanceOf(Promise);
      await loading;
      expect(subjects.every(term => term.decoded)).toBe(true);
      // Decoded terms are not decoded again
      expect(document.decodeTerms(<RDF.Term[]> <unknown[]> subjects)).toBeUndefined();
    });

    it('decodes terms of loaded data synchronously', async() => {
      const bindings = await all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }));
      const subjects = [ ...new Map(bindings.map(item => encodedOf(item, s)).map(term => [ term.id, term ])).values() ]
        .sort((left, right) => left.id - right.id);
      await document.decodeTerms([ <RDF.Term> <unknown> subjects[0] ]);
      // The next id is in the same block, which is loaded, but its term is not
      const next = new EncodedTerm(document, subjects[1].role, subjects[1].id, 'NamedNode');
      expect(document.decodeTerms([ <RDF.Term> <unknown> next ])).toBeUndefined();
      expect(next.decoded!.value).toBe(subjects[1].decode().value);
    });

    it('decodes terms with cached terms', async() => {
      const [ triple ] = await all(document.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G));
      const decoded = await all(document.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G, { encodedTerms: true }));
      expect(encodedOf(decoded[0], o).decoded).toBe((<Record<string, RDF.Term>> <unknown> triple).o);
      const term = new EncodedTerm(document, encodedOf(decoded[0], o).role, encodedOf(decoded[0], o).id, 'Literal');
      expect(document.decodeTerms([ <RDF.Term> <unknown> term ])).toBeUndefined();
      expect(term.decoded).toBe((<Record<string, RDF.Term>> <unknown> triple).o);
    });

    it('releases pins if decoding fails', async() => {
      const bindings = await all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }));
      jest.spyOn(document.dictionary, 'ensureIds').mockRejectedValue(new Error('fails'));
      await expect(document.decodeTerms(terms(bindings))).rejects.toThrow('fails');
    });

    it('releases pins if decoding a term fails', async() => {
      const bindings = await all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }));
      const term = encodedOf(bindings[0], s);
      jest.spyOn(term, 'decode').mockImplementation(() => {
        throw new Error('fails');
      });
      const ensureIds = jest.spyOn(document.dictionary, 'ensureIds').mockResolvedValue(undefined);
      await expect(document.decodeTerms([ <RDF.Term> <unknown> term ])).rejects.toThrow('fails');
      // Without loading data
      ensureIds.mockReturnValue(undefined);
      expect(() => document.decodeTerms([ <RDF.Term> <unknown> term ])).toThrow('fails');
    });

    /**
     * Let the ranges of term types only be determined once the returned function is called.
     */
    function holdRanges(target: HdtDocument): { release: () => void; ranges: jest.SpyInstance } {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const steps = target.termTypeRangesSteps.bind(target);
      const ranges = jest.spyOn(target, 'termTypeRangesSteps').mockImplementation(function* () {
        yield gate;
        yield* steps();
      });
      return { release, ranges };
    }

    it('decodes the first terms rather than waiting for the ranges of term types', async() => {
      const { release, ranges } = holdRanges(document);
      const [ bindings ] = await document.getBindingsBatch(BF, [[ DF.namedNode(`${EX}a2`), p2, o, G ]], {
        encodedTerms: true,
      });
      const objects = bindings.map(item => encodedOf(item, o));
      expect(objects.every(term => term instanceof EncodedTerm && term.decoded)).toBe(true);
      expect(objects.map(term => term.termType).sort()).toEqual([ 'BlankNode', 'Literal' ]);
      expect(objects.map(term => term.decoded)).toContainEqual(DF.blankNode('b1'));
      // The ranges are loaded meanwhile
      expect(ranges).toHaveBeenCalledTimes(1);
      expect(document.hasIdOrder()).toBe(false);
      release();
      await (<any> document).loadTermTypeRanges();
      expect(document.hasIdOrder()).toBe(true);
    });

    it('waits for the ranges of term types once it decoded enough terms', async() => {
      const fresh = await HdtDocument.fromBlob(new Blob([ data ]), { ...REMOTE, batchSize: 100 });
      const { release, ranges } = holdRanges(fresh);
      // Ranges are determined once the subjects are decoded, but not before the objects are created
      const resolveTerms = fresh.resolveTerms.bind(fresh);
      jest.spyOn(fresh, 'resolveTerms').mockImplementation((...args) => {
        release();
        return resolveTerms(...args);
      });
      const bindings = await all(fresh.matchBindings(BF, s, p3, o, G, { encodedTerms: true }));
      expect(bindings).toHaveLength(40);
      expect(bindings.every(item => encodedOf(item, s).decoded)).toBe(true);
      expect(bindings.some(item => encodedOf(item, o).decoded)).toBe(false);
      expect(ranges).toHaveBeenCalledTimes(1);
      await decodeAll(fresh, bindings);
      const plain = await HdtDocument.fromBuffer(data, { orderedBindings: false });
      const expected = await all(plain.matchBindings(BF, s, p3, o, G));
      expect(bindings.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
    });

    it('does not determine the ranges of term types for patterns without bound variables', async() => {
      const ranges = jest.spyOn(document, 'termTypeRangesSteps');
      const options = { encodedTerms: true, unusedVariables: [ s, o ]};
      await expect(all(document.matchBindings(BF, s, p3, o, G, options))).resolves.toHaveLength(40);
      const [ bindings ] = await document.getBindingsBatch(BF, [[ s, p3, o, G ]], options);
      expect(bindings).toHaveLength(40);
      expect(ranges).not.toHaveBeenCalled();
    });

    it('passes on errors of determining the ranges of term types, and tries again', async() => {
      withoutDecodes(document);
      const ranges = jest.spyOn(document, 'termTypeRangesSteps').mockImplementation(function* () {
        yield Promise.reject(new Error('fails'));
      });
      await expect(all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }))).rejects.toThrow('fails');
      ranges.mockRestore();
      await expect(all(document.matchBindings(BF, s, p3, o, G, { encodedTerms: true }))).resolves.toHaveLength(40);
    });

    it('has no id order before term types are known', async() => {
      expect(document.hasIdOrder()).toBe(false);
      const iterator = document.matchBindings(BF, s, p1, o, G, { encodedTerms: true });
      expect((<KeyedStepsIterator> <unknown> iterator).resultOrderComparator).toBeUndefined();
      await all(iterator);
      expect(document.hasIdOrder()).toBe(true);
    });
  });

  describe('in the id order of subjects', () => {
    const lazily = async(): Promise<HdtDocument> => {
      const document = await HdtDocument.fromBlob(new Blob([ data ]), REMOTE);
      // Determine the term types of ids, which allows the id order
      await all(document.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
      return document;
    };
    const ordered: [string, () => Promise<HdtDocument>][] = [
      [ 'in memory', () => HdtDocument.fromBuffer(data) ],
      [ 'lazily loaded with little data', async() => {
        const document = await HdtDocument.fromBlob(new Blob([ data ]), { ...REMOTE, batchSize: 2 });
        await all(document.matchBindings(BF, DF.namedNode(`${EX}s0`), p3, o, G, { encodedTerms: true }));
        return document;
      } ],
      [ 'in memory with small batches', () => HdtDocument.fromBuffer(data, { batchSize: 3 }) ],
      [ 'lazily loaded', lazily ],
      [ 'a view', async() => {
        const document = await HdtDocument.fromBuffer(data);
        return document.withDeletions(TripleDeletions.empty(document.triples));
      } ],
    ];

    describe.each(ordered)('of %s', (_name, open) => {
      let document: HdtDocument;

      beforeEach(async() => {
        document = await open();
      });

      it.each([
        [ '?s <p1> ?o', p1, o ],
        [ '?s ?p ?o', p, o ],
        [ '?s <p2> "x"', p2, DF.literal('x') ],
        [ '?s <p4> ?s', DF.namedNode(`${EX}p4`), s ],
      ])('orders %s', async(_pattern, predicate, object) => {
        const iterator = <KeyedStepsIterator> <unknown> document
          .matchBindings(BF, s, predicate, object, G, { encodedTerms: true });
        const order = iterator.resultOrderComparator!;
        expect(order.scope).toBe(document.dictionary);
        expect(iterator.resultOrder).toEqual([ 'subject' ]);
        const bindings = await all(iterator);
        for (let i = 1; i < bindings.length; i++) {
          expect(order.compare(termOf(bindings[i - 1], s), termOf(bindings[i], s))).toBeLessThanOrEqual(0);
        }
        const plain = await HdtDocument.fromBuffer(data, { orderedBindings: false });
        await decodeAll(document, bindings);
        const expected = await all(plain.matchBindings(BF, s, predicate, object, G));
        expect(bindings.map(bindingsString).sort()).toEqual(expected.map(bindingsString).sort());
      });

      it.each([
        [ '?s <p1> ?o', p1, o ],
        [ '?s <p2> "x"', p2, DF.literal('x') ],
      ])('seeks in %s', async(_pattern, predicate, object) => {
        const all1 = await all(document.matchBindings(BF, s, predicate, object, G, { encodedTerms: true }));
        await decodeAll(document, all1);
        const order = (<KeyedStepsIterator> <unknown> document
          .matchBindings(BF, s, predicate, object, G, { encodedTerms: true })).resultOrderComparator!;
        for (const index of [ 0, 3, Math.floor(all1.length / 2), all1.length - 1 ]) {
          const target = termOf(all1[index], s);
          const expected = all1.filter(item => order.compare(termOf(item, s), target) >= 0).map(bindingsString);
          const iterator = <KeyedStepsIterator> <unknown> document
            .matchBindings(BF, s, predicate, object, G, { encodedTerms: true });
          iterator.seekTo!('subject', target);
          const rest = await all(<AsyncIterator<RDF.Bindings>> <unknown> iterator);
          await decodeAll(document, rest);
          expect(rest.map(bindingsString)).toEqual(expected);
        }
      });

      it('seeks within read bindings and repeatedly', async() => {
        const all1 = await all(document.matchBindings(BF, s, p1, o, G, { encodedTerms: true }));
        await decodeAll(document, all1);
        const iterator = <KeyedStepsIterator> <unknown> document
          .matchBindings(BF, s, p1, o, G, { encodedTerms: true });
        const order = iterator.resultOrderComparator!;
        const first = await read(<AsyncIterator<RDF.Bindings>> <unknown> iterator, 1);
        // Seeking to a term before or at the current position skips nothing
        iterator.seekTo!('subject', <RDF.Term> <unknown> encodedOf(first[0], s));
        iterator.seekTo!('object', <RDF.Term> <unknown> encodedOf(all1[10], s));
        iterator.seekTo!('subject', DF.namedNode(`${EX}s5`));
        iterator.seekTo!('subject', <RDF.Term> <unknown> encodedOf(all1[2], s));
        const second = await read(<AsyncIterator<RDF.Bindings>> <unknown> iterator, 1);
        expect(order.compare(termOf(second[0], s), termOf(all1[2], s))).toBeGreaterThanOrEqual(0);
        // Seeks to earlier terms do not go back
        iterator.seekTo!('subject', <RDF.Term> <unknown> encodedOf(all1[30], s));
        iterator.seekTo!('subject', <RDF.Term> <unknown> encodedOf(all1[20], s));
        const rest = await all(<AsyncIterator<RDF.Bindings>> <unknown> iterator);
        await decodeAll(document, rest);
        expect(rest.map(bindingsString))
          .toEqual(all1.filter(item => order.compare(termOf(item, s), termOf(all1[30], s)) >= 0)
            .map(bindingsString));
        // Seeks after the end do nothing
        iterator.seekTo!('subject', <RDF.Term> <unknown> encodedOf(all1[1], s));
      });

      it('seeks to every subject after reading any number of bindings', async() => {
        for (const [ predicate, object ] of [[ p1, o ], [ p2, DF.literal('x') ], [ p, o ]]) {
          const all1 = await all(document.matchBindings(BF, s, predicate, object, G, { encodedTerms: true }));
          await decodeAll(document, all1);
          const order = (<KeyedStepsIterator> <unknown> document
            .matchBindings(BF, s, predicate, object, G, { encodedTerms: true })).resultOrderComparator!;
          for (const consumed of [ 0, 1, 2, 5, all1.length - 2 ]) {
            for (let index = 0; index < all1.length; index += 3) {
              const target = termOf(all1[index], s);
              const iterator = <KeyedStepsIterator> <unknown> document
                .matchBindings(BF, s, predicate, object, G, { encodedTerms: true });
              const first = await read(<AsyncIterator<RDF.Bindings>> <unknown> iterator, consumed);
              iterator.seekTo!('subject', target);
              const rest = await all(<AsyncIterator<RDF.Bindings>> <unknown> iterator);
              await decodeAll(document, rest);
              expect(first.length + rest.length).toBeLessThanOrEqual(all1.length);
              expect(rest.map(bindingsString)).toEqual(all1.slice(first.length)
                .filter(item => order.compare(termOf(item, s), target) >= 0).map(bindingsString));
            }
          }
        }
      });

      it('compares only terms of its order', async() => {
        const iterator = <KeyedStepsIterator> <unknown> document
          .matchBindings(BF, s, p1, o, G, { encodedTerms: true });
        const order = iterator.resultOrderComparator!;
        expect(order.idOf(DF.namedNode(`${EX}s0`))).toBeUndefined();
        expect(() => order.compare(DF.namedNode(`${EX}s0`), DF.namedNode(`${EX}s1`)))
          .toThrow('The term http://ex.org/s0 is not ordered by subject id');
      });
    });

    it('merges runs of literals with several strings, and seeks after one is done', async() => {
      // Subjects with either of two strings of the same literal, which are searched in two runs one after another
      const strings: string[] = [];
      for (let i = 0; i < 150; i++) {
        strings.push(`${EX}m${i}`, `${EX}p5`, '"x"', `${EX}n${i}`, `${EX}p5`, `"x"^^<${XSD}string>`);
      }
      const chunks: Uint8Array[] = [];
      for await (const chunk of serializeHdtStrings([ strings ])) {
        chunks.push(chunk);
      }
      const large = new Uint8Array(Buffer.concat(chunks));
      const document = await HdtDocument.fromBlob(new Blob([ large ]), { ...REMOTE, batchSize: 4 });
      await all(document.matchBindings(BF, DF.namedNode(`${EX}m0`), p, o, G, { encodedTerms: true }));
      const search = (): KeyedStepsIterator => <KeyedStepsIterator> <unknown> document
        .matchBindings(BF, s, DF.namedNode(`${EX}p5`), DF.literal('x'), G, { encodedTerms: true });
      const order = search().resultOrderComparator!;
      const bindings = await all(<AsyncIterator<RDF.Bindings>> <unknown> search());
      expect(bindings).toHaveLength(300);
      for (let i = 1; i < bindings.length; i++) {
        expect(order.compare(termOf(bindings[i - 1], s), termOf(bindings[i], s))).toBeLessThan(0);
      }
      const iterator = search();
      const first = await read(<AsyncIterator<RDF.Bindings>> <unknown> iterator, 160);
      iterator.seekTo!('subject', termOf(bindings[250], s));
      const rest = await all(<AsyncIterator<RDF.Bindings>> <unknown> iterator);
      expect(first.length + rest.length).toBe(210);
      await decodeAll(document, [ ...bindings, ...rest ]);
      expect(rest.map(bindingsString)).toEqual(bindings.slice(250).map(bindingsString));
    });

    it('binds graph variables to the default graph', async() => {
      const document = await HdtDocument.fromBuffer(data);
      const g = DF.variable('g');
      const iterator = document.matchBindings(BF, s, p1, o, g, { encodedTerms: true });
      expect((<KeyedStepsIterator> <unknown> iterator).resultOrderComparator).toBeDefined();
      const bindings = await all(iterator);
      expect(bindings).toHaveLength(62);
      expect(bindings.every(item => termOf(item, g).equals(G))).toBe(true);
    });

    it('is not used for sliced bindings', async() => {
      const document = await HdtDocument.fromBuffer(data);
      const iterator = document.matchBindings(BF, s, p1, o, G, { encodedTerms: true, offset: 1, limit: 3 });
      expect((<KeyedStepsIterator> <unknown> iterator).resultOrderComparator).toBeUndefined();
      await expect(all(iterator)).resolves.toHaveLength(3);
    });

    it('is not used for documents with literal subjects', async() => {
      const document = await HdtDocument.fromBuffer(literalData);
      expect(document.hasIdOrder()).toBe(false);
      const iterator = document.matchBindings(BF, s, p1, o, G, { encodedTerms: true });
      expect((<KeyedStepsIterator> <unknown> iterator).resultOrderComparator).toBeUndefined();
      await expect(all(iterator)).resolves.toHaveLength(63);
    });
  });
});
