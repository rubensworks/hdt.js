import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import {
  NTriplesParser,
  NTriplesStringParser,
  parseNTriples,
  parseNTriplesStrings,
  termToNTriples,
  tripleToNTriples,
} from '../../lib/cli/NTriples';
import { TermConverter } from '../../lib/dictionary/TermConverter';

const DF = new DataFactory();
const XSD = 'http://www.w3.org/2001/XMLSchema#';

async function* chunks(...texts: string[]): AsyncGenerator<string> {
  yield* texts;
}

async function parse(...texts: string[]): Promise<RDF.Quad[]> {
  const quads: RDF.Quad[] = [];
  for await (const batch of parseNTriples(chunks(...texts), 'data.nt')) {
    quads.push(...batch);
  }
  return quads;
}

function line(text: string): RDF.Quad | undefined {
  return new NTriplesParser('data.nt').parseLine(text, 3);
}

function lineStrings(text: string): string[] | undefined {
  const strings: string[] = [];
  return new NTriplesStringParser('data.nt').parseLine(text, 3, strings) ? strings : undefined;
}

/**
 * The HDT strings of the triple of the quad of a line.
 */
function quadStrings(text: string): string[] | undefined {
  const quad = line(text);
  return quad && [ quad.subject, quad.predicate, quad.object ].map(term => TermConverter.termToString(term));
}

const LINES = [
  '<http://ex.org/s> <http://ex.org/p> <http://ex.org/o> .',
  '<http://ex.org/\\u0020s\\U0001F600> <http://ex.org/p> <http://ex.org/é> .',
  '_:b0 <p> _:b1 .',
  '_:a.b <p> _:c.d. ',
  '<s> <p> "plain" .',
  '<s> <p> "" .',
  '<s> <p> "a\\"b\\\\c\\nd\\u00E9\\U0001F600" .',
  '<s> <p> "a"@en .',
  '<s> <p> "a"@en-GB .',
  '<s> <p> "a\\t"@nl-be .',
  '<s> <p> "a"@ar--rtl .',
  '<s> <p> "a"@AR--LTR .',
  '<s> <p> "a\\""@ar--ltr .',
  '<s> <p> "1"^^<http://www.w3.org/2001/XMLSchema#integer> .',
  '<s> <p> "1\\n"^^<http://www.w3.org/2001/XMLSchema#integer> .',
  '<s> <p> "1"^^<http://ex.org/\\u0041> .',
  '<s> <p> "a"^^<http://www.w3.org/2001/XMLSchema#string> .',
  '<s> <p> "a\\r"^^<http://www.w3.org/2001/XMLSchema#string> .',
  '<s> <p> "a"^^<http://www.w3.org/2001/XMLSchema\\u0023string> .',
  '<s> <p> "a"^^<http://www.w3.org/1999/02/22-rdf-syntax-ns#langString> .',
  '<s> <p> "a"^^<> .',
  '<s><p>"o"^^<t>.',
  '\t<s>\t<p>\t"o"@de\t.\t# comment',
  '<s> <p> "o" <g> .',
  '<s> <p> "o"@en _:g .',
];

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

describe('NTriplesStringParser', () => {
  it.each(LINES)('parses %s into the HDT strings of the terms of NTriplesParser', (text) => {
    expect(lineStrings(text)).toEqual(quadStrings(text));
  });

  it('parses triples into HDT strings', () => {
    expect(lineStrings('_:b0 <http://ex.org/p> "a"@EN-gb <http://ex.org/g> .')).toEqual([ '_:b0', 'http://ex.org/p', '"a"@en-gb' ]);
    expect(lineStrings('<s> <p> "a\\"b"^^<t> .')).toEqual([ 's', 'p', '"a"b"^^<t>' ]);
  });

  it('appends to the strings of earlier lines', () => {
    const parser = new NTriplesStringParser('data.nt');
    const strings: string[] = [];
    expect(parser.parseLine('<a> <b> <c> .', 1, strings)).toBe(true);
    expect(parser.parseLine('# comment', 2, strings)).toBe(false);
    expect(parser.parseLine('', 3, strings)).toBe(false);
    expect(parser.parseLine('<d> <e> "f" .', 4, strings)).toBe(true);
    expect(strings).toEqual([ 'a', 'b', 'c', 'd', 'e', '"f"' ]);
  });

  it.each([
    [ '"s" <p> <o> .', 'A subject can not be a literal' ],
    [ '<s> _:p <o> .', 'A predicate must be an IRI' ],
    [ '<s> <p> <o> "g" .', 'A graph can not be a literal' ],
    [ '<s> <p> "o"@en--up .', 'Unknown direction up' ],
    [ '<s> <p> "\\x" .', 'Invalid escape \\x' ],
    [ '<s> <p>', 'Expected the object' ],
  ])('rejects %s like NTriplesParser', (text, message) => {
    expect(() => lineStrings(text)).toThrow(`data.nt, line 3: ${message}`);
  });
});

describe('parseNTriplesStrings', () => {
  async function parseStrings(...texts: string[]): Promise<string[][]> {
    const batches: string[][] = [];
    for await (const batch of parseNTriplesStrings(chunks(...texts), 'data.nt')) {
      batches.push(batch);
    }
    return batches;
  }

  it('parses the lines of each chunk into a batch', async() => {
    await expect(parseStrings('<s> <p> "a"', ' .\r\n# c\n\n<s> <p> "b', '" .\r\n<s> <p> "c" .')).resolves.toEqual([
      [ 's', 'p', '"a"' ],
      [ 's', 'p', '"b"' ],
      [ 's', 'p', '"c"' ],
    ]);
    await expect(parseStrings('<s> <p> "a" .\n<s> <p> "b" .\n')).resolves
      .toEqual([[ 's', 'p', '"a"', 's', 'p', '"b"' ]]);
  });

  it('parses nothing', async() => {
    await expect(parseStrings()).resolves.toEqual([]);
    await expect(parseStrings('\n# comment\n')).resolves.toEqual([]);
  });

  it('reports the number of the line of errors', async() => {
    await expect(parseStrings('<s> <p> "a" .\n\n<s> <p> "b"\n')).rejects
      .toThrow('data.nt, line 3: Expected "." at the end of the statement');
  });
});

describe('parseNTriples', () => {
  it('parses the lines of each chunk into a batch', async() => {
    const batches: RDF.Quad[][] = [];
    for await (const batch of parseNTriples(chunks('<s> <p> "a" .\n<s> <p> "b" .\n', '<s> <p> "c" .'), 'data.nt')) {
      batches.push(batch);
    }
    expect(batches.map(batch => batch.length)).toEqual([ 2, 1 ]);
  });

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
