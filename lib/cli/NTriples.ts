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
const LANGUAGE = /@([A-Za-z]+(?:-[\dA-Za-z]+)*)(?:--([A-Za-z]+))?/uy;
const BLANK_NODE_END = /[\s"#<]/u;
// The kinds of terms
const IRI = 1;
const BLANK_NODE = 2;
const LITERAL = 3;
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
 * Lexes lines of N-Triples and N-Quads, of which the graphs are optional, into terms that subclasses create.
 */
abstract class NTriplesLexer<T> {
  protected readonly name: string;
  protected line = '';
  protected lineNumber = 0;
  protected position = 0;
  /**
   * The terms of the last statement, of which the graph is undefined if it has none.
   */
  protected subject!: T;
  protected predicate!: T;
  protected object!: T;
  protected graph: T | undefined;
  // The kind of the last term
  private kind = 0;

  /**
   * @param name The name of the input in errors, such as its file name.
   */
  public constructor(name: string) {
    this.name = name;
  }

  /**
   * Create an IRI.
   */
  protected abstract namedNode(iri: string): T;

  /**
   * Create a blank node, of which the label is from start to end in the line.
   */
  protected abstract blankNode(start: number, end: number): T;

  /**
   * Create a literal, which is from start up to the current position in the line.
   * @param start The position of its opening quote.
   * @param end The position of its closing quote.
   * @param value The unescaped value if it has escapes, or undefined if it is the text between the quotes.
   * @param language The language tag, or the empty string.
   * @param direction The lowercase direction, or the empty string.
   * @param datatype The datatype IRI, if any.
   */
  protected abstract literal(
    start: number,
    end: number,
    value: string | undefined,
    language: string,
    direction: string,
    datatype?: string,
  ): T;

  /**
   * Parse a line into the terms of its statement, unless it is empty or a comment.
   * @param line The line, without line ending.
   * @param lineNumber The number of the line, for errors.
   * @return If the line is a statement.
   */
  protected parseStatement(line: string, lineNumber: number): boolean {
    this.start(line, lineNumber);
    // #
    if (this.position === line.length || line.codePointAt(this.position) === 35) {
      return false;
    }
    this.subject = this.readTerm('subject');
    const subjectKind = this.kind;
    this.predicate = this.readTerm('predicate');
    const predicateKind = this.kind;
    this.object = this.readTerm('object');
    this.graph = undefined;
    let graphKind = 0;
    // .
    if (this.position < line.length && line.codePointAt(this.position) !== 46) {
      this.graph = this.readTerm('graph or "."');
      graphKind = this.kind;
    }
    if (line.codePointAt(this.position) !== 46) {
      this.fail('Expected "." at the end of the statement');
    }
    this.position++;
    this.skipWhitespace();
    if (this.position < line.length && line.codePointAt(this.position) !== 35) {
      this.fail('Expected the end of the line after "."');
    }
    if (subjectKind === LITERAL) {
      this.fail('A subject can not be a literal');
    }
    if (predicateKind !== IRI) {
      this.fail('A predicate must be an IRI');
    }
    if (graphKind === LITERAL) {
      this.fail('A graph can not be a literal');
    }
    return true;
  }

  /**
   * Start reading a line at its first term.
   */
  protected start(line: string, lineNumber: number): void {
    this.line = line;
    this.lineNumber = lineNumber;
    this.position = 0;
    this.skipWhitespace();
  }

  /**
   * Read a term and the whitespace after it.
   */
  protected readTerm(role: string): T {
    let term: T;
    switch (this.line.codePointAt(this.position)) {
      // <
      case 60:
        if (this.line.startsWith('<<', this.position)) {
          this.fail('Triple terms are not supported');
        }
        this.kind = IRI;
        term = this.namedNode(this.readIri());
        break;
      // _
      case 95:
        this.kind = BLANK_NODE;
        term = this.readBlankNode();
        break;
      // "
      case 34:
        this.kind = LITERAL;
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

  private readBlankNode(): T {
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
    return this.blankNode(start, end);
  }

  private readLiteral(): T {
    const start = this.position;
    let end = start + 1;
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
    const escape = this.line.indexOf('\\', start + 1);
    const value = escape >= 0 && escape < end ? this.unescape(this.line.slice(start + 1, end), true) : undefined;
    this.position = end + 1;
    switch (this.line.codePointAt(this.position)) {
      // @
      case 64: {
        LANGUAGE.lastIndex = this.position;
        const match = LANGUAGE.exec(this.line);
        if (!match) {
          this.fail('Expected a language tag after "@"');
        }
        this.position += match[0].length;
        if (!match[2]) {
          return this.literal(start, end, value, match[1], '');
        }
        const direction = match[2].toLowerCase();
        if (direction !== 'ltr' && direction !== 'rtl') {
          this.fail(`Unknown direction ${match[2]}`);
        }
        return this.literal(start, end, value, match[1], direction);
      }
      // ^
      case 94:
        if (!this.line.startsWith('^^<', this.position)) {
          this.fail('Expected "^^<" before the datatype');
        }
        this.position += 2;
        return this.literal(start, end, value, '', '', this.readIri());
      default:
        return this.literal(start, end, value, '', '');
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

  protected fail(message: string): never {
    throw new CliError(this.lineNumber > 0 ?
      `${this.name}, line ${this.lineNumber}: ${message}` :
      `Invalid term ${this.line}: ${message}`);
  }
}

/**
 * Parses lines of N-Triples and N-Quads, of which the graphs are optional, into quads.
 */
export class NTriplesParser extends NTriplesLexer<RDF.Term> {
  private readonly dataFactory: RDF.DataFactory;

  /**
   * @param name The name of the input in errors, such as its file name.
   * @param dataFactory The factory of terms and quads.
   */
  public constructor(name: string, dataFactory: RDF.DataFactory = new DataFactory()) {
    super(name);
    this.dataFactory = dataFactory;
  }

  /**
   * Parse a line, which is a quad, or empty or a comment.
   * @param line The line, without line ending.
   * @param lineNumber The number of the line, for errors.
   */
  public parseLine(line: string, lineNumber: number): RDF.Quad | undefined {
    if (!this.parseStatement(line, lineNumber)) {
      return undefined;
    }
    return this.dataFactory.quad(
      <RDF.Quad_Subject> this.subject,
      <RDF.Quad_Predicate> this.predicate,
      <RDF.Quad_Object> this.object,
      <RDF.Quad_Graph> this.graph ?? this.dataFactory.defaultGraph(),
    );
  }

  /**
   * Parse a single term, such as a command line argument.
   */
  public parseTerm(text: string): RDF.Term {
    this.start(text, 0);
    const term = this.readTerm('term');
    if (this.position < text.length) {
      this.fail('Expected a single term');
    }
    return term;
  }

  protected namedNode(iri: string): RDF.Term {
    return this.dataFactory.namedNode(iri);
  }

  protected blankNode(start: number, end: number): RDF.Term {
    return this.dataFactory.blankNode(this.line.slice(start, end));
  }

  protected literal(
    start: number,
    end: number,
    value: string | undefined,
    language: string,
    direction: string,
    datatype?: string,
  ): RDF.Term {
    const lexical = value ?? this.line.slice(start + 1, end);
    if (direction) {
      return this.dataFactory.literal(lexical, { language, direction: <'ltr' | 'rtl'> direction });
    }
    if (language) {
      return this.dataFactory.literal(lexical, language);
    }
    return this.dataFactory.literal(lexical, datatype === undefined ? undefined : this.dataFactory.namedNode(datatype));
  }
}

/**
 * Parses lines of N-Triples and N-Quads, of which the graphs are optional, into the HDT strings of the terms of
 * their triples, without creating terms.
 * The strings are the ones that TermConverter.termToString gives for the terms of NTriplesParser,
 * of which language tags are lowercase.
 */
export class NTriplesStringParser extends NTriplesLexer<string> {
  /**
   * Parse a line, which is a statement, or empty or a comment.
   * @param line The line, without line ending.
   * @param lineNumber The number of the line, for errors.
   * @param strings The array to which the strings of the subject, predicate, and object of a statement are appended.
   * @return If the line is a statement.
   */
  public parseLine(line: string, lineNumber: number, strings: string[]): boolean {
    if (!this.parseStatement(line, lineNumber)) {
      return false;
    }
    strings.push(this.subject, this.predicate, this.object);
    return true;
  }

  protected namedNode(iri: string): string {
    return iri;
  }

  protected blankNode(start: number, end: number): string {
    // With the _: before the label
    return this.line.slice(start - 2, end);
  }

  protected literal(
    start: number,
    end: number,
    value: string | undefined,
    language: string,
    direction: string,
    datatype?: string,
  ): string {
    // The literal as it is written, if that is its HDT string
    if (value === undefined) {
      if (language) {
        if (!direction && language.toLowerCase() === language) {
          return this.line.slice(start, this.position);
        }
      } else if (datatype === undefined || datatype === XSD_STRING) {
        return this.line.slice(start, end + 1);
      } else if (datatype.length === this.position - end - 5) {
        // The datatype IRI has no escapes, which are longer than the characters they stand for
        return this.line.slice(start, this.position);
      }
    }
    const lexical = `"${value ?? this.line.slice(start + 1, end)}"`;
    if (language) {
      return `${lexical}@${language.toLowerCase()}${direction ? `--${direction}` : ''}`;
    }
    return datatype === undefined || datatype === XSD_STRING ? lexical : `${lexical}^^<${datatype}>`;
  }
}

/**
 * Parse the lines of chunks of text, of which the results are yielded per chunk.
 * @param chunks The text.
 * @param parse Parses a line, without line ending, and appends its results.
 */
async function* parseLines<T>(
  chunks: AsyncIterable<string>,
  parse: (line: string, lineNumber: number, results: T[]) => void,
): AsyncGenerator<T[]> {
  let rest = '';
  let lineNumber = 0;
  for await (const chunk of chunks) {
    const text = rest + chunk;
    const results: T[] = [];
    let start = 0;
    for (let end = text.indexOf('\n'); end >= 0; end = text.indexOf('\n', start)) {
      // \r
      parse(text.slice(start, text.codePointAt(end - 1) === 13 ? end - 1 : end), ++lineNumber, results);
      start = end + 1;
    }
    rest = text.slice(start);
    if (results.length > 0) {
      yield results;
    }
  }
  const results: T[] = [];
  parse(rest.endsWith('\r') ? rest.slice(0, -1) : rest, ++lineNumber, results);
  if (results.length > 0) {
    yield results;
  }
}

/**
 * Parse N-Triples or N-Quads from chunks of text, into the quads of each chunk.
 * @param chunks The text.
 * @param name The name of the input in errors, such as its file name.
 * @param dataFactory The factory of terms and quads.
 */
export function parseNTriples(
  chunks: AsyncIterable<string>,
  name: string,
  dataFactory?: RDF.DataFactory,
): AsyncGenerator<RDF.Quad[]> {
  const parser = new NTriplesParser(name, dataFactory);
  return parseLines<RDF.Quad>(chunks, (line, lineNumber, quads) => {
    const quad = parser.parseLine(line, lineNumber);
    if (quad) {
      quads.push(quad);
    }
  });
}

/**
 * Parse N-Triples or N-Quads from chunks of text, into the HDT strings of the terms of the triples of each chunk,
 * three per triple, in the order subject, predicate, object.
 * @param chunks The text.
 * @param name The name of the input in errors, such as its file name.
 */
export function parseNTriplesStrings(chunks: AsyncIterable<string>, name: string): AsyncGenerator<string[]> {
  const parser = new NTriplesStringParser(name);
  return parseLines<string>(chunks, (line, lineNumber, strings) => {
    parser.parseLine(line, lineNumber, strings);
  });
}
