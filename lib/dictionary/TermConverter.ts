import type * as RDF from '@rdfjs/types';

const XSD_STRING = 'http://www.w3.org/2001/XMLSchema#string';

/**
 * Converts between HDT dictionary strings and RDF/JS terms.
 *
 * HDT stores IRIs without angle brackets, blank nodes with a `_:` prefix,
 * and literals in unescaped N-Triples form, such as `"abc"@en` or `"1"^^<http://...#integer>`.
 */
export class TermConverter {
  private readonly dataFactory: RDF.DataFactory;

  public constructor(dataFactory: RDF.DataFactory) {
    this.dataFactory = dataFactory;
  }

  /**
   * Convert an HDT string to a term.
   */
  public stringToTerm(value: string): RDF.Term {
    const first = value.codePointAt(0);
    // "
    if (first === 34) {
      const end = value.lastIndexOf('"');
      const lexical = value.slice(1, end);
      if (end === value.length - 1) {
        return this.dataFactory.literal(lexical);
      }
      // @
      if (value.codePointAt(end + 1) === 64) {
        const tag = value.slice(end + 2);
        const separator = tag.indexOf('--');
        return separator < 0 ?
          this.dataFactory.literal(lexical, tag) :
          this.dataFactory.literal(lexical, {
            language: tag.slice(0, separator),
            direction: <'ltr' | 'rtl'>tag.slice(separator + 2),
          });
      }
      // ^^<datatype>
      const datatype = value.codePointAt(end + 3) === 60 ? value.slice(end + 4, -1) : value.slice(end + 3);
      return this.dataFactory.literal(lexical, this.dataFactory.namedNode(datatype));
    }
    // _:
    if (first === 95 && value.codePointAt(1) === 58) {
      return this.dataFactory.blankNode(value.slice(2));
    }
    return this.dataFactory.namedNode(value);
  }

  /**
   * Convert a term to its HDT string, in the form that hdt-cpp produces from N-Triples.
   * Literals of type xsd:string are stored without datatype.
   */
  public static termToString(term: RDF.Term): string {
    switch (term.termType) {
      case 'NamedNode':
        return term.value;
      case 'BlankNode':
        return `_:${term.value}`;
      case 'Literal':
        if (term.language) {
          return `"${term.value}"@${term.language}${term.direction ? `--${term.direction}` : ''}`;
        }
        return term.datatype.value === XSD_STRING ? `"${term.value}"` : `"${term.value}"^^<${term.datatype.value}>`;
      default:
        throw new Error(`HDT can not contain ${term.termType} terms`);
    }
  }

  /**
   * Convert a term to its possible HDT strings, in order of preference.
   * Returns undefined for terms that act as wildcards, such as variables.
   */
  public termToStrings(term: RDF.Term | undefined | null): string[] | undefined {
    if (!term) {
      return undefined;
    }
    switch (term.termType) {
      case 'NamedNode':
        return [ term.value ];
      case 'BlankNode':
        return [ `_:${term.value}` ];
      case 'Literal': {
        const lexical = `"${term.value}"`;
        if (term.language) {
          return TermConverter.languageVariants(term.language)
            .map(language => `${lexical}@${language}${term.direction ? `--${term.direction}` : ''}`);
        }
        if (!term.datatype || term.datatype.value === XSD_STRING) {
          return [ lexical, `${lexical}^^<${XSD_STRING}>` ];
        }
        return [ `${lexical}^^<${term.datatype.value}>` ];
      }
      case 'Quad':
        // HDT does not contain quoted triples
        return [];
      default:
        return undefined;
    }
  }

  /**
   * Common casings of a language tag, since HDT stores tags as they appear in the source data,
   * while RDF/JS factories may normalize them.
   */
  public static languageVariants(language: string): string[] {
    const lower = language.toLowerCase();
    const parts = lower.split('-');
    const canonical = parts.map((part, i) => {
      if (i > 0 && part.length === 2) {
        return part.toUpperCase();
      }
      if (i > 0 && part.length === 4) {
        return part.charAt(0).toUpperCase() + part.slice(1);
      }
      return part;
    }).join('-');
    return [ ...new Set([ language, lower, canonical, language.toUpperCase() ]) ];
  }
}

/**
 * If the given graph term matches the default graph, in which all HDT triples are.
 */
export function matchesDefaultGraph(graph: RDF.Term | null | undefined): boolean {
  return !graph || graph.termType === 'DefaultGraph' || graph.termType === 'Variable';
}
