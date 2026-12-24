import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { CliError } from './errors';

const XSD_STRING = 'http://www.w3.org/2001/XMLSchema#string';
/* eslint-disable no-control-regex */
const ESCAPED_LITERAL = /["\\\u0000-\u001F\u007F]/u;
const ESCAPED_LITERAL_ALL = /["\\\u0000-\u001F\u007F]/gu;
const ESCAPED_IRI = /[\u0000-\u0020<>"{}|^`\\]/u;
const ESCAPED_IRI_ALL = /[\u0000-\u0020<>"{}|^`\\]/gu;
/* eslint-enable no-control-regex */
const ESCAPE = /\\(?:u([\dA-Fa-f]{4})|U([\dA-Fa-f]{8})|(.)|$)/gu;
const LANGUAGE = /^@([A-Za-z]+(?:-[\dA-Za-z]+)*)(?:--([A-Za-z]+))?/u;
const BLANK_NODE_END = /[\s"#<]/u;
const ECHARS = new Map([
  [ '\b', '\\b' ],
  [ '\t', '\\t' ],
  [ '\n', '\\n' ],
  [ '\f', '\\f' ],
  [ '\r', '\\r' ],
  [ '"', '\\"' ],
  [ '\\', '\\\\' ],
]);
const UNESCAPED = new Map([
  [ 'b', '\b' ],
  [ 't', '\t' ],
  [ 'n', '\n' ],
  [ 'f', '\f' ],
  [ 'r', '\r' ],
  [ '"', '"' ],
  [ '\'', '\'' ],
  [ '\\', '\\' ],
]);

/**
 * Serialize a character as a UCHAR escape.
 */
function uchar(character: string): string {
  return `\\u${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Serialize an IRI as an N-Triples IRIREF.
 */
function iriToNTriples(iri: string): string {
  return `<${ESCAPED_IRI.test(iri) ? iri.replaceAll(ESCAPED_IRI_ALL, uchar) : iri}>`;
}

/**
 * Serialize a term in N-Triples syntax, in its canonical form.
 */
export function termToNTriples(term: RDF.Term): string {
  switch (term.termType) {
    case 'NamedNode':
      return iriToNTriples(term.value);
    case 'BlankNode':
      return `_:${term.value}`;
    case 'Literal': {
      const value = ESCAPED_LITERAL.test(term.value) ?
        term.value.replaceAll(ESCAPED_LITERAL_ALL, character => ECHARS.get(character) ?? uchar(character)) :
        term.value;
      if (term.language) {
        return `"${value}"@${term.language}${term.direction ? `--${term.direction}` : ''}`;
      }
      return term.datatype.value === XSD_STRING ? `"${value}"` : `"${value}"^^${iriToNTriples(term.datatype.value)}`;
    }
    default:
      throw new Error(`${term.termType} terms can not be written as N-Triples`);
  }
}

/**
 * Serialize the triple of a quad as an N-Triples line.
 */
export function tripleToNTriples(quad: RDF.Quad): string {
  return `${termToNTriples(quad.subject)} ${termToNTriples(quad.predicate)} ${termToNTriples(quad.object)} .\n`;
}

/**
 * Parses lines of N-Triples and N-Quads, of which the graphs are optional.
 */
export class NTriplesParser {
  private readonly dataFactory: RDF.DataFactory;
  private readonly name: string;
  private line = '';
  private lineNumber = 0;
  private position = 0;

  /**
   * @param name The name of the input in errors, such as its file name.
   * @param dataFactory The factory of terms and quads.
   */
  public constructor(name: string, dataFactory: RDF.DataFactory = new DataFactory()) {
    this.name = name;
    this.dataFactory = dataFactory;
  }

  /**
   * Parse a line, which is a quad, or empty or a comment.
   * @param line The line, without line ending.
   * @param lineNumber The number of the line, for errors.
   */
  public parseLine(line: string, lineNumber: number): RDF.Quad | undefined {
    this.line = line;
    this.lineNumber = lineNumber;
    this.position = 0;
    this.skipWhitespace();
    // #
    if (this.position === line.length || line.codePointAt(this.position) === 35) {
      return undefined;
    }
    const subject = this.readTerm('subject');
    const predicate = this.readTerm('predicate');
    const object = this.readTerm('object');
    let graph: RDF.Term = this.dataFactory.defaultGraph();
    // .
    if (this.position < line.length && line.codePointAt(this.position) !== 46) {
      graph = this.readTerm('graph or "."');
    }
    if (line.codePointAt(this.position) !== 46) {
      this.fail('Expected "." at the end of the statement');
    }
    this.position++;
    this.skipWhitespace();
    if (this.position < line.length && line.codePointAt(this.position) !== 35) {
      this.fail('Expected the end of the line after "."');
    }
    if (subject.termType === 'Literal') {
      this.fail('A subject can not be a literal');
    }
    if (predicate.termType !== 'NamedNode') {
      this.fail('A predicate must be an IRI');
    }
    if (graph.termType === 'Literal') {
      this.fail('A graph can not be a literal');
    }
    return this.dataFactory.quad(subject, predicate, object, <RDF.Quad_Graph>graph);
  }

  /**
   * Parse a single term, such as a command line argument.
   */
  public parseTerm(text: string): RDF.Term {
    this.line = text;
    this.lineNumber = 0;
    this.position = 0;
    this.skipWhitespace();
    const term = this.readTerm('term');
    if (this.position < text.length) {
      this.fail('Expected a single term');
    }
    return term;
  }

  /**
   * Read a term and the whitespace after it.
   */
  private readTerm(role: string): RDF.NamedNode | RDF.BlankNode | RDF.Literal {
    let term: RDF.NamedNode | RDF.BlankNode | RDF.Literal;
    switch (this.line.codePointAt(this.position)) {
      // <
      case 60:
        if (this.line.startsWith('<<', this.position)) {
          this.fail('Triple terms are not supported');
        }
        term = this.dataFactory.namedNode(this.readIri());
        break;
      // _
      case 95:
        term = this.readBlankNode();
        break;
      // "
      case 34:
        term = this.readLiteral();
        break;
      default:
        this.fail(`Expected the ${role}`);
    }
    this.skipWhitespace();
    return term;
  }

  private readIri(): string {
    const end = this.line.indexOf('>', this.position + 1);
    if (end < 0) {
      this.fail('Expected ">" at the end of the IRI');
    }
    const iri = this.line.slice(this.position + 1, end);
    this.position = end + 1;
    return iri.includes('\\') ? this.unescape(iri, false) : iri;
  }

  private readBlankNode(): RDF.BlankNode {
    // :
    if (this.line.codePointAt(this.position + 1) !== 58) {
      this.fail('Expected ":" after "_" of a blank node');
    }
    const start = this.position + 2;
    let end = start;
    while (end < this.line.length && !BLANK_NODE_END.test(this.line[end])) {
      end++;
    }
    // A label does not end with ".", which ends the statement instead
    while (end > start && this.line.codePointAt(end - 1) === 46) {
      end--;
    }
    if (end === start) {
      this.fail('Expected the label of a blank node');
    }
    this.position = end;
    return this.dataFactory.blankNode(this.line.slice(start, end));
  }

  private readLiteral(): RDF.Literal {
    let end = this.position + 1;
    for (;;) {
      end = this.line.indexOf('"', end);
      if (end < 0) {
        this.fail('Expected \'"\' at the end of the literal');
      }
      // A quote is escaped if an odd number of backslashes precede it
      let backslashes = 0;
      while (this.line.codePointAt(end - 1 - backslashes) === 92) {
        backslashes++;
      }
      if (backslashes % 2 === 0) {
        break;
      }
      end++;
    }
    const raw = this.line.slice(this.position + 1, end);
    const value = raw.includes('\\') ? this.unescape(raw, true) : raw;
    this.position = end + 1;
    switch (this.line.codePointAt(this.position)) {
      // @
      case 64: {
        const match = LANGUAGE.exec(this.line.slice(this.position));
        if (!match) {
          this.fail('Expected a language tag after "@"');
        }
        this.position += match[0].length;
        if (!match[2]) {
          return this.dataFactory.literal(value, match[1]);
        }
        const direction = match[2].toLowerCase();
        if (direction !== 'ltr' && direction !== 'rtl') {
          this.fail(`Unknown direction ${match[2]}`);
        }
        return this.dataFactory.literal(value, { language: match[1], direction });
      }
      // ^
      case 94:
        if (!this.line.startsWith('^^<', this.position)) {
          this.fail('Expected "^^<" before the datatype');
        }
        this.position += 2;
        return this.dataFactory.literal(value, this.dataFactory.namedNode(this.readIri()));
      default:
        return this.dataFactory.literal(value);
    }
  }

  private unescape(text: string, literal: boolean): string {
    return text.replaceAll(ESCAPE, (escape: string, short?: string, long?: string, character?: string) => {
      const hex = short ?? long;
      if (hex) {
        const code = Number.parseInt(hex, 16);
        if (code > 0x10_FF_FF) {
          this.fail(`Invalid escape ${escape}`);
        }
        return String.fromCodePoint(code);
      }
      const unescaped = literal && character !== undefined ? UNESCAPED.get(character) : undefined;
      if (unescaped === undefined) {
        this.fail(`Invalid escape ${escape}`);
      }
      return unescaped;
    });
  }

  private skipWhitespace(): void {
    while (this.position < this.line.length) {
      const code = this.line.codePointAt(this.position);
      if (code !== 32 && code !== 9) {
        break;
      }
      this.position++;
    }
  }

  private fail(message: string): never {
    throw new CliError(this.lineNumber > 0 ?
      `${this.name}, line ${this.lineNumber}: ${message}` :
      `Invalid term ${this.line}: ${message}`);
  }
}

/**
 * Parse N-Triples or N-Quads from chunks of text.
 * @param chunks The text.
 * @param name The name of the input in errors, such as its file name.
 * @param dataFactory The factory of terms and quads.
 */
export async function* parseNTriples(
  chunks: AsyncIterable<string>,
  name: string,
  dataFactory?: RDF.DataFactory,
): AsyncGenerator<RDF.Quad> {
  const parser = new NTriplesParser(name, dataFactory);
  let rest = '';
  let lineNumber = 0;
  for await (const chunk of chunks) {
    const text = rest + chunk;
    let start = 0;
    for (let end = text.indexOf('\n'); end >= 0; end = text.indexOf('\n', start)) {
      // \r
      const quad = parser.parseLine(text.slice(start, text.codePointAt(end - 1) === 13 ? end - 1 : end), ++lineNumber);
      if (quad) {
        yield quad;
      }
      start = end + 1;
    }
    rest = text.slice(start);
  }
  const quad = parser.parseLine(rest.endsWith('\r') ? rest.slice(0, -1) : rest, ++lineNumber);
  if (quad) {
    yield quad;
  }
}
