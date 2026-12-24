import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { NTriplesParser, parseNTriples, termToNTriples, tripleToNTriples } from '../../lib/cli/NTriples';

const DF = new DataFactory();
const XSD = 'http://www.w3.org/2001/XMLSchema#';

async function* chunks(...texts: string[]): AsyncGenerator<string> {
  yield* texts;
}

async function parse(...texts: string[]): Promise<RDF.Quad[]> {
  const quads: RDF.Quad[] = [];
  for await (const quad of parseNTriples(chunks(...texts), 'data.nt')) {
    quads.push(quad);
  }
  return quads;
}

function line(text: string): RDF.Quad | undefined {
  return new NTriplesParser('data.nt').parseLine(text, 3);
}

describe('termToNTriples', () => {
  it('writes IRIs, escaping characters that IRIs can not contain', () => {
    expect(termToNTriples(DF.namedNode('http://ex.org/a'))).toBe('<http://ex.org/a>');
    expect(termToNTriples(DF.namedNode('http://ex.org/a b>\u0001'))).toBe('<http://ex.org/a\\u0020b\\u003E\\u0001>');
  });

  it('writes blank nodes', () => {
    expect(termToNTriples(DF.blankNode('b0'))).toBe('_:b0');
  });

  it('writes literals, escaping quotes, backslashes, and control characters', () => {
    expect(termToNTriples(DF.literal('plain'))).toBe('"plain"');
    expect(termToNTriples(DF.literal('a"b\\c\nd\re\tf\bg\fh\u0001i\u007Fj é 😀')))
      .toBe('"a\\"b\\\\c\\nd\\re\\tf\\bg\\fh\\u0001i\\u007Fj é 😀"');
  });

  it('writes literals with language tags and directions', () => {
    expect(termToNTriples(DF.literal('a', 'en'))).toBe('"a"@en');
    expect(termToNTriples(DF.literal('a', { language: 'ar', direction: 'rtl' }))).toBe('"a"@ar--rtl');
  });

  it('writes literals with datatypes, except xsd:string', () => {
    expect(termToNTriples(DF.literal('1', DF.namedNode(`${XSD}integer`)))).toBe(`"1"^^<${XSD}integer>`);
    expect(termToNTriples(DF.literal('a', DF.namedNode(`${XSD}string`)))).toBe('"a"');
  });

  it('throws for other terms', () => {
    expect(() => termToNTriples(DF.variable('x'))).toThrow('Variable terms can not be written as N-Triples');
  });

  it('writes triples of quads, without graph', () => {
    expect(tripleToNTriples(DF.quad(DF.namedNode('s'), DF.namedNode('p'), DF.literal('o'), DF.namedNode('g'))))
      .toBe('<s> <p> "o" .\n');
  });
});

describe('NTriplesParser', () => {
  it('parses triples of all kinds of terms', () => {
    expect(line('<http://ex.org/s> <http://ex.org/p> <http://ex.org/o> .'))
      .toEqual(DF.quad(DF.namedNode('http://ex.org/s'), DF.namedNode('http://ex.org/p'), DF.namedNode('http://ex.org/o')));
    expect(line('_:b0 <p> "a"@en-GB .')!.object).toEqual(DF.literal('a', 'en-GB'));
    expect(line('_:b0 <p> "a"@ar--RTL .')!.object).toEqual(DF.literal('a', { language: 'ar', direction: 'rtl' }));
    expect(line(`_:b0 <p> "1"^^<${XSD}integer> .`)!.object).toEqual(DF.literal('1', DF.namedNode(`${XSD}integer`)));
    expect(line('_:b0 <p> "plain" .')!.object).toEqual(DF.literal('plain'));
    expect(line('_:b0 <p> _:b1 .')!.subject).toEqual(DF.blankNode('b0'));
  });

  it('parses quads with graphs', () => {
    expect(line('<s> <p> <o> <g> .')!.graph).toEqual(DF.namedNode('g'));
    expect(line('<s> <p> "o" _:g .')!.graph).toEqual(DF.blankNode('g'));
    expect(line('<s> <p> <o> .')!.graph).toEqual(DF.defaultGraph());
  });

  it('parses without whitespace between delimited terms, and with tabs and comments', () => {
    expect(line('<s><p>"o".')).toEqual(DF.quad(DF.namedNode('s'), DF.namedNode('p'), DF.literal('o')));
    expect(line('\t<s>\t<p>\t_:o.\t# comment'))
      .toEqual(DF.quad(DF.namedNode('s'), DF.namedNode('p'), DF.blankNode('o')));
    expect(line('_:a.b <p> _:c.d. ')!.object).toEqual(DF.blankNode('c.d'));
  });

  it('skips empty lines and comments', () => {
    expect(line('')).toBeUndefined();
    expect(line('   ')).toBeUndefined();
    expect(line('  # a comment')).toBeUndefined();
  });

  it('unescapes literals and IRIs', () => {
    expect(line('<s> <p> "a\\"b\\\\c\\nd\\re\\tf\\bg\\fh\\\'i\\u00E9\\U0001F600" .')!.object)
      .toEqual(DF.literal('a"b\\c\nd\re\tf\bg\fh\'ié😀'));
    expect(line('<s> <p> "\\\\" .')!.object).toEqual(DF.literal('\\'));
    expect(line('<s> <p> "a\\\\\\"" .')!.object).toEqual(DF.literal('a\\"'));
    expect(line('<http://ex.org/\\u0020> <p> <o> .')!.subject).toEqual(DF.namedNode('http://ex.org/ '));
  });

  it.each([
    [ '<s> <p> <o>', 'Expected "." at the end of the statement' ],
    [ '<s> <p> <o> . <x>', 'Expected the end of the line after "."' ],
    [ '"s" <p> <o> .', 'A subject can not be a literal' ],
    [ '<s> _:p <o> .', 'A predicate must be an IRI' ],
    [ '<s> <p> <o> "g" .', 'A graph can not be a literal' ],
    [ '<s> <p> << <a> <b> <c> >> .', 'Triple terms are not supported' ],
    [ '<s> <p> <<( <a> <b> <c> )>> .', 'Triple terms are not supported' ],
    [ '<s> <p> <o', 'Expected ">" at the end of the IRI' ],
    [ '<s> <p> _o .', 'Expected ":" after "_" of a blank node' ],
    [ '<s> <p> _: .', 'Expected the label of a blank node' ],
    [ '<s> <p> "o .', 'Expected \'"\' at the end of the literal' ],
    [ '<s> <p> "o\\" .', 'Expected \'"\' at the end of the literal' ],
    [ '<s> <p> "o"@ .', 'Expected a language tag after "@"' ],
    [ '<s> <p> "o"@en--up .', 'Unknown direction up' ],
    [ '<s> <p> "o"^<t> .', 'Expected "^^<" before the datatype' ],
    [ '<s> <p> "o"^^t .', 'Expected "^^<" before the datatype' ],
    [ '<s> <p> "\\x" .', 'Invalid escape \\x' ],
    [ '<s> <p> "\\u12" .', 'Invalid escape \\u' ],
    [ '<s> <p> "\\U00110000" .', 'Invalid escape \\U00110000' ],
    [ '<\\n> <p> <o> .', 'Invalid escape \\n' ],
    [ '<\\> <p> <o> .', 'Invalid escape \\' ],
    [ '<s> <p> ?o .', 'Expected the object' ],
    [ '<s> <p>', 'Expected the object' ],
  ])('rejects %s', (text, message) => {
    expect(() => line(text)).toThrow(`data.nt, line 3: ${message}`);
  });

  it('parses single terms', () => {
    const parser = new NTriplesParser('argument');
    expect(parser.parseTerm(' <http://ex.org/a> ')).toEqual(DF.namedNode('http://ex.org/a'));
    expect(parser.parseTerm('"a"@en')).toEqual(DF.literal('a', 'en'));
    expect(() => parser.parseTerm('<a> <b>')).toThrow('Invalid term <a> <b>: Expected a single term');
    expect(() => parser.parseTerm('a')).toThrow('Invalid term a: Expected the term');
  });
});

describe('parseNTriples', () => {
  it('parses lines split over chunks, with LF and CRLF line endings', async() => {
    await expect(parse('<s> <p> "a"', ' .\r\n# c\n\n<s> <p> "b', '" .\r\n<s> <p> "c" .'))
      .resolves.toEqual([ 'a', 'b', 'c' ]
        .map(value => DF.quad(DF.namedNode('s'), DF.namedNode('p'), DF.literal(value))));
  });

  it('parses a last line that ends with CR', async() => {
    await expect(parse('<s> <p> "a" .\r')).resolves.toHaveLength(1);
  });

  it('parses nothing', async() => {
    await expect(parse()).resolves.toEqual([]);
    await expect(parse('\n')).resolves.toEqual([]);
  });

  it('reports the number of the line of errors', async() => {
    await expect(parse('<s> <p> "a" .\n\n<s> <p> "b"\n')).rejects
      .toThrow('data.nt, line 3: Expected "." at the end of the statement');
  });
});
