import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { compareTerms } from '../../lib/util/compareTerms';

const DF = new DataFactory();

describe('compareTerms', () => {
  it('orders on term type first', () => {
    expect(compareTerms(DF.blankNode('z'), DF.namedNode('a'))).toBeLessThan(0);
    expect(compareTerms(DF.literal('a'), DF.namedNode('z'))).toBeGreaterThan(0);
  });

  it('orders on value', () => {
    expect(compareTerms(DF.namedNode('a'), DF.namedNode('b'))).toBeLessThan(0);
    expect(compareTerms(DF.namedNode('b'), DF.namedNode('a'))).toBeGreaterThan(0);
    expect(compareTerms(DF.literal('a'), DF.literal('a b'))).toBeLessThan(0);
    expect(compareTerms(DF.namedNode('a'), DF.namedNode('a'))).toBe(0);
  });

  it('orders literals on datatype, language, and direction', () => {
    expect(compareTerms(DF.literal('a', DF.namedNode('x:a')), DF.literal('a', DF.namedNode('x:b')))).toBeLessThan(0);
    expect(compareTerms(DF.literal('a', DF.namedNode('x:b')), DF.literal('a', DF.namedNode('x:a'))))
      .toBeGreaterThan(0);
    expect(compareTerms(DF.literal('a', 'en'), DF.literal('a', 'nl'))).toBeLessThan(0);
    expect(compareTerms(DF.literal('a', 'nl'), DF.literal('a', 'en'))).toBeGreaterThan(0);
    const ltr = DF.literal('a', { language: 'en', direction: 'ltr' });
    const rtl = DF.literal('a', { language: 'en', direction: 'rtl' });
    expect(compareTerms(ltr, rtl)).toBeLessThan(0);
    expect(compareTerms(rtl, ltr)).toBeGreaterThan(0);
    // Literals without direction have another datatype
    expect(compareTerms(ltr, DF.literal('a', 'en'))).toBeLessThan(0);
    // Terms of other factories may lack a direction
    const without = <RDF.Literal> { ...ltr, direction: undefined };
    expect(compareTerms(without, ltr)).toBeLessThan(0);
    expect(compareTerms(rtl, without)).toBeGreaterThan(0);
    expect(compareTerms(DF.literal('a', 'en'), DF.literal('a', 'en'))).toBe(0);
  });
});
