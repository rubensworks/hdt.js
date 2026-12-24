import type * as RDF from '@rdfjs/types';

/**
 * The parts of rdf-parse that are used.
 */
export interface IRdfParser {
  parse: (
    input: NodeJS.ReadableStream,
    options: { contentType?: string; path?: string; baseIRI: string },
  ) => AsyncIterable<RDF.Quad>;
}

/**
 * The installed rdf-parse, which is not a dependency of this package, or undefined if it is not installed.
 * It is looked up next to this package, such as among the global packages if this one is installed globally,
 * and in the current directory.
 */
export function loadRdfParser(name = 'rdf-parse'): IRdfParser | undefined {
  let path: string;
  try {
    path = require.resolve(name, { paths: [ __dirname, process.cwd() ]});
  } catch {
    return undefined;
  }
  // eslint-disable-next-line ts/no-require-imports, ts/no-var-requires
  return (<{ rdfParser: IRdfParser }> require(path)).rdfParser;
}
