import type * as RDF from '@rdfjs/types';

/**
 * Priority of each term type in the term order.
 */
export const TERM_TYPE_PRIORITY: Record<string, number> = {
  /* eslint-disable ts/naming-convention */
  DefaultGraph: 0,
  BlankNode: 1,
  NamedNode: 2,
  Literal: 3,
  Quad: 4,
  Variable: 5,
  /* eslint-enable ts/naming-convention */
};

/**
 * Compare two terms in the term order of Comunica's `termOrder` metadata and of rdf-stores:
 * on term type, then on value as JavaScript strings, then on datatype, language, and base direction.
 * @return A negative number if `left` comes first, a positive number if `right` comes first, and 0 if they are equal.
 */
export function compareTerms(left: RDF.Term, right: RDF.Term): number {
  if (left.termType !== right.termType) {
    return TERM_TYPE_PRIORITY[left.termType] - TERM_TYPE_PRIORITY[right.termType];
  }
  if (left.value !== right.value) {
    return left.value < right.value ? -1 : 1;
  }
  if (left.termType === 'Literal') {
    const rightLiteral = <RDF.Literal> right;
    if (left.datatype.value !== rightLiteral.datatype.value) {
      return left.datatype.value < rightLiteral.datatype.value ? -1 : 1;
    }
    if (left.language !== rightLiteral.language) {
      return left.language < rightLiteral.language ? -1 : 1;
    }
    const leftDirection = left.direction ?? '';
    const rightDirection = rightLiteral.direction ?? '';
    if (leftDirection !== rightDirection) {
      return leftDirection < rightDirection ? -1 : 1;
    }
  }
  return 0;
}
