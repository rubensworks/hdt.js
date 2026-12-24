import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../lib/HdtDocument';
import { runItemStepsSynchronously } from '../lib/util/Steps';
import { serializeHdt } from '../lib/write/serializeHdt';
import { BF, readAsset } from './util';

const DF = new DataFactory();

// The test bindings factory represents bindings as objects of terms by variable name
function keys(bindings: RDF.Bindings[]): string[] {
  return bindings.map(item => Object.entries(<Record<string, RDF.Term>> <unknown> item)
    .map(([ variable, term ]) => `${variable}=${term.termType}:${term.value}`).sort().join(' ')).sort();
}

describe('HdtDocument lookups of terms with known ids', () => {
  const s = DF.variable('s');
  const p = DF.variable('p');
  const o = DF.variable('o');
  const g = DF.variable('g');
  let document: HdtDocument;
  let quads: RDF.Quad[];

  beforeAll(async() => {
    document = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    quads = [];
    for await (const quad of document.match()) {
      quads.push(quad);
    }
  });

  // Bindings through steps, which looks terms up as usual
  function viaSteps(...terms: [RDF.Term, RDF.Term, RDF.Term, RDF.Term?, RDF.Variable[]?]): string[] {
    const [ subject, predicate, object, graph, unused ] = terms;
    const options = { unusedVariables: unused };
    return keys(runItemStepsSynchronously(document.bindingsSteps(BF, subject, predicate, object, graph, options)));
  }

  function viaGetBindings(...terms: [RDF.Term, RDF.Term, RDF.Term, RDF.Term?, RDF.Variable[]?]): string[] {
    const [ subject, predicate, object, graph, unused ] = terms;
    const options = { unusedVariables: unused };
    return keys(document.getBindings!(BF, subject, predicate, object, graph ?? DF.defaultGraph(), options));
  }

  it('finds the same bindings as lookups through steps, before and after the ids are known', () => {
    for (const quad of quads) {
      // Each combination of bound and variable positions
      for (let mask = 0; mask < 8; mask++) {
        const subject = mask & 1 ? quad.subject : s;
        const predicate = mask & 2 ? quad.predicate : p;
        const object = mask & 4 ? quad.object : o;
        const expected = viaSteps(subject, predicate, object);
        expect(expected.length).toBeGreaterThan(0);
        expect(viaGetBindings(subject, predicate, object)).toEqual(expected);
        expect(viaGetBindings(subject, predicate, object)).toEqual(expected);
      }
    }
  });

  it('looks up subjects and predicates without steps', () => {
    // Only the ids of IRIs are known without looking them up
    const quad = quads
      .find(({ subject, object }) => subject.termType === 'NamedNode' && object.termType === 'NamedNode')!;
    const expected = viaSteps(quad.subject, quad.predicate, o, g);
    const expectedUnused = viaSteps(quad.subject, quad.predicate, o, undefined, [ o ]);
    const expectedObject = viaSteps(quad.subject, quad.predicate, quad.object);
    viaGetBindings(quad.subject, quad.predicate, quad.object);
    const spy = jest.spyOn(document.searcher, 'searchSteps');
    try {
      expect(viaGetBindings(quad.subject, quad.predicate, o, g)).toEqual(expected);
      expect(viaGetBindings(quad.subject, quad.predicate, o, undefined, [ o ])).toEqual(expectedUnused);
      expect(viaGetBindings(quad.subject, quad.predicate, quad.object)).toEqual(expectedObject);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('finds the same bindings with repeated, unused and graph variables', () => {
    const [ quad ] = quads;
    expect(viaGetBindings(s, p, s)).toEqual(viaSteps(s, p, s));
    expect(viaGetBindings(s, quad.predicate, o, g)).toEqual(viaSteps(s, quad.predicate, o, g));
    expect(viaGetBindings(s, quad.predicate, o, undefined, [ o ]))
      .toEqual(viaSteps(s, quad.predicate, o, undefined, [ o ]));
  });

  it('finds nothing in other graphs, or for a graph variable that is also a subject, predicate, or object', () => {
    const [ quad ] = quads;
    expect(viaGetBindings(quad.subject, quad.predicate, o, DF.namedNode('http://ex.org/graph'))).toEqual([]);
    expect(viaGetBindings(s, quad.predicate, o, s)).toEqual([]);
    expect(viaGetBindings(quad.subject, quad.predicate, o, o)).toEqual([]);
  });

  it('finds nothing for IRIs that are not in the dictionary', () => {
    const missing = DF.namedNode('http://ex.org/missing');
    expect(viaGetBindings(missing, p, o)).toEqual([]);
    expect(viaGetBindings(missing, p, o)).toEqual([]);
  });

  it('finds the same bindings in documents that load data asynchronously, before their index is loaded', async() => {
    const blob = await HdtDocument.fromBlob(new Blob([ readAsset('edge.hdt') ]));
    const quad = quads.find(({ subject }) => subject.termType === 'NamedNode')!;
    const matched = async(...terms: [RDF.Term, RDF.Term, RDF.Term]): Promise<string[]> =>
      keys(await blob.matchBindings(BF, ...terms, DF.defaultGraph()).toArray());
    // This lookup needs no index, and makes the ids of its terms known
    await expect(matched(quad.subject, quad.predicate, o)).resolves.toEqual(viaSteps(quad.subject, quad.predicate, o));
    expect((<any> blob).indexResult).toBeUndefined();
    // Known ids are not looked up together with the index, so the search loads it
    await expect(matched(s, quad.predicate, o)).resolves.toEqual(viaSteps(s, quad.predicate, o));
    expect((<any> blob).indexResult).toBeDefined();
    await blob.close();
  });

  it('recognizes more terms than it keeps recently', async() => {
    const knows = DF.namedNode('http://ex.org/knows');
    const subjects = Array.from({ length: 20 }, (value, i) => DF.namedNode(`http://ex.org/person${i}`));
    const parts: Uint8Array[] = [];
    const knowing = subjects.map((subject, i) => DF.quad(subject, knows, subjects[(i + 1) % 20]));
    for await (const chunk of serializeHdt(knowing)) {
      parts.push(chunk);
    }
    document = await HdtDocument.fromBuffer(new Uint8Array(Buffer.concat(parts)));
    for (let round = 0; round < 2; round++) {
      for (const subject of subjects) {
        expect(viaGetBindings(subject, knows, o)).toEqual(viaSteps(subject, knows, o));
        expect(viaGetBindings(subject, knows, o)).toHaveLength(1);
      }
    }
  });
});
