import { DataFactory } from 'rdf-data-factory';
import { TermConverter } from '../../lib/dictionary/TermConverter';

const DF = new DataFactory();
const XSD = 'http://www.w3.org/2001/XMLSchema#';

describe('TermConverter', () => {
  const converter = new TermConverter(DF);

  describe('stringToTerm', () => {
    it('converts IRIs', () => {
      expect(converter.stringToTerm('http://ex.org/a')).toEqual(DF.namedNode('http://ex.org/a'));
      expect(converter.stringToTerm('_x')).toEqual(DF.namedNode('_x'));
    });

    it('converts blank nodes', () => {
      expect(converter.stringToTerm('_:b1')).toEqual(DF.blankNode('b1'));
    });

    it('converts literals', () => {
      expect(converter.stringToTerm('"a "b" c"')).toEqual(DF.literal('a "b" c'));
      expect(converter.stringToTerm('"a"@en-US')).toEqual(DF.literal('a', 'en-US'));
      expect(converter.stringToTerm('"a"@en--rtl')).toEqual(DF.literal('a', { language: 'en', direction: 'rtl' }));
      expect(converter.stringToTerm(`"1"^^<${XSD}integer>`)).toEqual(DF.literal('1', DF.namedNode(`${XSD}integer`)));
      expect(converter.stringToTerm(`"1"^^${XSD}integer`)).toEqual(DF.literal('1', DF.namedNode(`${XSD}integer`)));
      expect(converter.stringToTerm(`"x"^^<${XSD}string>`)).toEqual(DF.literal('x'));
    });
  });

  describe('termToStrings', () => {
    it('handles wildcards', () => {
      expect(converter.termToStrings(undefined)).toBeUndefined();
      expect(converter.termToStrings(null)).toBeUndefined();
      expect(converter.termToStrings(DF.variable('v'))).toBeUndefined();
      expect(converter.termToStrings(DF.defaultGraph())).toBeUndefined();
    });

    it('converts IRIs and blank nodes', () => {
      expect(converter.termToStrings(DF.namedNode('http://ex.org/a'))).toEqual([ 'http://ex.org/a' ]);
      expect(converter.termToStrings(DF.blankNode('b'))).toEqual([ '_:b' ]);
    });

    it('converts string literals in both forms', () => {
      expect(converter.termToStrings(DF.literal('a'))).toEqual([ '"a"', `"a"^^<${XSD}string>` ]);
      expect(converter.termToStrings(<any> { termType: 'Literal', value: 'a', language: '' }))
        .toEqual([ '"a"', `"a"^^<${XSD}string>` ]);
    });

    it('converts datatyped literals', () => {
      expect(converter.termToStrings(DF.literal('1', DF.namedNode(`${XSD}integer`)))).toEqual([ `"1"^^<${XSD}integer>` ]);
    });

    it('converts language-tagged literals with casing variants', () => {
      expect(converter.termToStrings(DF.literal('a', 'en-us')))
        .toEqual([ '"a"@en-us', '"a"@en-US', '"a"@EN-US' ]);
      expect(converter.termToStrings(DF.literal('a', { language: 'en', direction: 'ltr' })))
        .toEqual([ '"a"@en--ltr', '"a"@EN--ltr' ]);
    });
  });

  describe('languageVariants', () => {
    it('produces common casings', () => {
      expect(TermConverter.languageVariants('zh-hans-cn')).toEqual([ 'zh-hans-cn', 'zh-Hans-CN', 'ZH-HANS-CN' ]);
      expect(TermConverter.languageVariants('EN-us')).toEqual([ 'EN-us', 'en-us', 'en-US', 'EN-US' ]);
      expect(TermConverter.languageVariants('x-private1')).toEqual([ 'x-private1', 'X-PRIVATE1' ]);
    });
  });

  describe('termToString', () => {
    it('converts terms into the strings of hdt-cpp', () => {
      expect(TermConverter.termToString(DF.namedNode('http://ex.org/a'))).toBe('http://ex.org/a');
      expect(TermConverter.termToString(DF.blankNode('b'))).toBe('_:b');
      expect(TermConverter.termToString(DF.literal('a"b'))).toBe('"a"b"');
      expect(TermConverter.termToString(DF.literal('a', 'en'))).toBe('"a"@en');
      expect(TermConverter.termToString(DF.literal('a', { language: 'ar', direction: 'rtl' }))).toBe('"a"@ar--rtl');
      expect(TermConverter.termToString(DF.literal('1', DF.namedNode('http://www.w3.org/2001/XMLSchema#integer'))))
        .toBe('"1"^^<http://www.w3.org/2001/XMLSchema#integer>');
      expect(TermConverter.termToString(DF.literal('a', DF.namedNode('http://www.w3.org/2001/XMLSchema#string'))))
        .toBe('"a"');
    });

    it('throws on other terms', () => {
      expect(() => TermConverter.termToString(DF.variable('v'))).toThrow('HDT can not contain Variable terms');
    });

    it('converts terms into strings that convert back into the same terms', () => {
      const converter = new TermConverter(DF);
      for (const term of [ DF.namedNode('http://ex.org/a'), DF.literal('a', 'en'), DF.literal('a', { language: 'ar', direction: 'rtl' }) ]) {
        expect(converter.stringToTerm(TermConverter.termToString(term)).equals(term)).toBe(true);
      }
    });
  });
});
