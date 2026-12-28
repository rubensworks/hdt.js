import type * as RDF from '@rdfjs/types';
import type { FourSectionDictionary } from './dictionary/FourSectionDictionary';
import { TripleComponentRole } from './dictionary/FourSectionDictionary';

/**
 * Decodes encoded terms of a document.
 */
export interface IEncodedTermDecoder {
  readonly dictionary: FourSectionDictionary;
  /**
   * Decode the term of an id, of which the dictionary data must be loaded, unless it loads synchronously.
   */
  term: (id: number, role: TripleComponentRole) => RDF.Term;
  /**
   * Decode the given terms of this decoder, loading their dictionary data.
   * Returns undefined if nothing had to be loaded.
   */
  decodeTerms: (terms: RDF.Term[]) => Promise<void> | undefined;
}

/**
 * A term that is identified by its dictionary id, and decoded once its value is read.
 * Terms of the same dictionary are compared by their ids.
 * The values of terms of remote documents can only be read once they are decoded via `decodeTerms`.
 */
export class EncodedTerm {
  public readonly termType: 'NamedNode' | 'BlankNode' | 'Literal';
  public readonly decoder: IEncodedTermDecoder;
  public readonly role: TripleComponentRole;
  public readonly id: number;
  private decodedTerm: RDF.Term | undefined;

  public constructor(
    decoder: IEncodedTermDecoder,
    role: TripleComponentRole,
    id: number,
    termType: 'NamedNode' | 'BlankNode' | 'Literal',
  ) {
    this.decoder = decoder;
    this.role = role;
    this.id = id;
    this.termType = termType;
  }

  /**
   * The decoded term, if it was decoded.
   */
  public get decoded(): RDF.Term | undefined {
    return this.decodedTerm;
  }

  /**
   * Decode this term, of which the dictionary data must be loaded, unless it loads synchronously.
   */
  public decode(): RDF.Term {
    if (!this.decodedTerm) {
      this.decodedTerm = this.decoder.term(this.id, this.role);
    }
    return this.decodedTerm;
  }

  /**
   * Set the decoded term, which must be the term of this id.
   */
  public setDecoded(term: RDF.Term): void {
    this.decodedTerm = term;
  }

  public get value(): string {
    return this.decode().value;
  }

  public get language(): string | undefined {
    return (<RDF.Literal> this.decode()).language;
  }

  public get direction(): RDF.Literal['direction'] {
    return (<RDF.Literal> this.decode()).direction;
  }

  public get datatype(): RDF.NamedNode | undefined {
    return (<RDF.Literal> this.decode()).datatype;
  }

  public equals(other: RDF.Term | null | undefined): boolean {
    if (<unknown> other === this) {
      return true;
    }
    // Terms of other types, such as variables, are never equal
    if (!other || other.termType !== this.termType) {
      return false;
    }
    if (other instanceof EncodedTerm && other.decoder.dictionary === this.decoder.dictionary) {
      const same = this.sameIds(other);
      if (same !== undefined) {
        return same;
      }
    } else if (!this.decodedTerm && this.termType === 'NamedNode') {
      // IRIs that were looked up recently, such as those of queries, are compared by id
      const id = this.decoder.dictionary.cachedId(other.value, this.role);
      if (id !== undefined) {
        return id === this.id;
      }
    }
    return this.decode().equals(other);
  }

  /**
   * If this term equals a term of the same dictionary, or undefined if that is not known from their ids.
   */
  protected sameIds(other: EncodedTerm): boolean | undefined {
    const id = this.idFor(other.role);
    if (id === other.id) {
      return true;
    }
    // Strings of literals can differ for the same literal, such as by datatype
    return id === undefined || this.termType === 'Literal' ? undefined : false;
  }

  /**
   * The id of this term in the given role of its dictionary,
   * 0 if it does not occur in that role, or undefined if that is not known without decoding it.
   * Literals can have several ids in a role, of which this is only one.
   */
  public idFor(role: TripleComponentRole): number | undefined {
    if (role === this.role) {
      return this.id;
    }
    // Predicates have their own ids
    if (role === TripleComponentRole.predicate || this.role === TripleComponentRole.predicate) {
      return undefined;
    }
    // Subjects and objects share the ids of the shared section, and terms of the other sections are in one role only
    return this.id <= this.decoder.dictionary.numShared ? this.id : 0;
  }

  public toJSON(): unknown {
    return this.decode();
  }
}
