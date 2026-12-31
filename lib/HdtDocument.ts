import type * as RDF from '@rdfjs/types';
import type { AsyncIterator } from 'asynciterator';
import { DataFactory } from 'rdf-data-factory';
import { totalMemory, writeAtomically, writeAtomicallyAt } from './dataset/files';
import { FourSectionDictionary, TripleComponentRole } from './dictionary/FourSectionDictionary';
import type { PfcSection } from './dictionary/PfcSection';
import { matchesDefaultGraph, TermConverter } from './dictionary/TermConverter';
import { DistinctTerms } from './DistinctTerms';
import type { QuadTermName } from './DistinctTerms';
import { EncodedTerm } from './EncodedTerm';
import { ControlInformationType, parseControlInformation } from './format/ControlInformation';
import { ByteSourceBlob } from './io/ByteSourceBlob';
import { ByteSourceBuffer } from './io/ByteSourceBuffer';
import { ByteSourceFile, fileExists, readFileToBuffer } from './io/ByteSourceFile';
import type { IByteSourceHttpOptions } from './io/ByteSourceHttp';
import { appendToUrlPath, ByteSourceHttp, PREFIX_LENGTH } from './io/ByteSourceHttp';
import type { IByteSource } from './io/IByteSource';
import { clearCache, PageCache, PinSet } from './io/PageCache';
import { PagedRegion } from './io/PagedRegion';
import { PrefetchingByteSource, RecordingByteSource } from './io/PrefetchingByteSource';
import { WindowReader } from './io/WindowReader';
import type { IRdfJsSourceExtended } from './IRdfJsSourceExtended';
import { StepsIterator } from './StepsIterator';
import type { IBitmap } from './structure/Bitmap';
import type { ICountsFile, IPredicateCounts } from './structure/CountsFile';
import { parseCountsFile, serializeCountsFile } from './structure/CountsFile';
import type { IReadBitmapOptions } from './structure/PagedBitmap';
import { readCrc } from './structure/PagedBitmap';
import type { IOpenRange, IRankDirectoryEntry, IRanksFile } from './structure/RankDirectory';
import { parseRanksFile, serializeRanksFile } from './structure/RankDirectory';
import type { IFileTarget } from './structure/SectionFile';
import { sameTarget } from './structure/SectionFile';
import type {
  IIdOrder,
  IKeyedBatch,
  IOrderedBindingsSteps,
  ISubjectGroup,
  ISubjectRun,
  KeyedSteps,
} from './SubjectOrderedSearch';
import {
  appendSorted,
  createKeyedBatch,
  HIGH_CODE_UNIT,
  KeyedStepsIterator,
  SubjectIdOrderedSearch,
  SubjectOrderedSearch,
  termOrderSteps,
} from './SubjectOrderedSearch';
import { BitmapTriples } from './triples/BitmapTriples';
import type { IWriteIndexOptions } from './triples/IndexWriter';
import { writeIndexSteps } from './triples/IndexWriter';
import type { TripleDeletions } from './triples/TripleDeletions';
import type { ITripleIdBatch } from './triples/TripleIdBatch';
import { createTripleIdBatch } from './triples/TripleIdBatch';
import { TriplesIndex } from './triples/TriplesIndex';
import type { ISearchOptions } from './triples/TriplesSearcher';
import { TriplesSearcher } from './triples/TriplesSearcher';
import { crc32c } from './util/Crc';
import { HdtFormatError } from './util/HdtFormatError';
import type { ItemSteps, Steps } from './util/Steps';
import {
  allSteps,
  loadSteps,
  noSteps,
  runItemStepsSynchronously,
  runSteps,
  loaded,
  runStepsSynchronously,
  valueSteps,
} from './util/Steps';

const HDT_CONTAINER_PREFIX = '<http://purl.org/HDT/hdt#HDTv1';
const TERM_CACHE_SIZE = 16_384;
// The number of recently looked up terms per role that are recognized by reference, which is faster than by string
const RECENT_TERMS = 8;
// Parts of files of more than this many bytes are mostly read at random, so they use pages of the given size
const LARGE_REGIONS = { length: 67_108_864, pageSize: 16_384 };
/**
 * Default cache size, so that the pages of documents that are queried repeatedly are not read again.
 */
export const DEFAULT_CACHE_SIZE = 536_870_912;
// The pages of documents in shared caches are evicted once the documents are garbage collected
const sharedCaches = new FinalizationRegistry<PageCache>(clearCache);
// Default maximum size of bitmaps and block offsets of local files that are loaded completely, as hdt-cpp loads
// all bitmaps, which only larger files exceed, for which memory would otherwise not be bounded
const FILE_RESIDENT_SIZE = 1_073_741_824;
const ENCODER = new TextEncoder();
// The names of ranks files in warnings
const RANKS_FILE = 'The ranks file';
const INDEX_RANKS_FILE = 'The ranks file of the index';
// Size of the first batch of ordered bindings, which grows up to the batch size
const INITIAL_BATCH_SIZE = 16;
// How many terms a document decodes rather than waiting for the ranges of term types
const DECODES_WITHOUT_RANGES = 64;

/**
 * Options for opening an HDT document.
 */
export interface IHdtDocumentOptions {
  /**
   * Factory for the produced terms and quads.
   */
  dataFactory?: RDF.DataFactory;
  /**
   * Source of an hdt-cpp compatible index (`.hdt.index.v1-1`), or false to never read one.
   */
  index?: IByteSource | false;
  /**
   * If an index may be generated in memory when it is needed but not available, which loads all triples.
   * Defaults to true.
   */
  generateIndex?: boolean;
  /**
   * Stores the chunks of an index once it is generated, such as in a file.
   * Failures are ignored, since the generated index is used in any case.
   * `fromFile` uses this to write the index next to the HDT file, unless `writeIndex` is false.
   */
  storeIndex?: (chunks: AsyncIterable<Uint8Array>) => Promise<void>;
  /**
   * Source of the counts file of the HDT file, as written by `serializeCounts`, or false to never read one.
   */
  counts?: IByteSource | false;
  /**
   * Stores the counts file of an index once it is generated, such as in a file.
   * Failures are ignored.
   * `fromFile` uses this to write the counts file next to the HDT file together with the index.
   */
  storeCounts?: (bytes: Uint8Array) => Promise<void>;
  /**
   * If the index is loaded or generated when opening, instead of when it is first needed.
   * Defaults to false.
   */
  eagerIndex?: boolean;
  /**
   * Page size in bytes for lazily loaded triples and indexes.
   * Defaults to 256 KiB for files and blobs, and 16 KiB otherwise.
   */
  pageSize?: number;
  /**
   * Page size in bytes for lazily loaded dictionary strings.
   * Defaults to the given page size, or otherwise to the default page size, but at least 64 KiB.
   */
  dictionaryPageSize?: number;
  /**
   * Maximum number of bytes of lazily loaded pages to keep in memory. Defaults to 512 MiB.
   */
  cacheSize?: number;
  /**
   * Bitmaps with at most this many bytes are loaded completely when the document is opened,
   * and larger ones in pages, as they are needed, so that memory does not grow with the size of the file.
   * Paged bitmaps are read once when opening, to count their ones, unless their rank directory is given.
   * Defaults to 1 GiB for `fromFile`, and 64 MiB otherwise. Documents in memory always load bitmaps completely.
   */
  residentSize?: number;
  /**
   * Source of the rank directory of the bitmaps of the HDT file, as written by `serializeRanks`,
   * or false to never read one, in which case paged bitmaps are read once when opening.
   */
  ranks?: IByteSource | false;
  /**
   * Source of the rank directory of the bitmaps of the index, as written by `serializeIndexRanks`,
   * or false to never read one.
   */
  indexRanks?: IByteSource | false;
  /**
   * Called with a message when an index, ranks file, or counts file is invalid, or a counts file can not be read,
   * after which it is not used, as if it did not exist. Without it, an error is thrown instead.
   */
  onWarning?: (message: string) => void;
  /**
   * Number of triples produced per batch. Defaults to 4096.
   */
  batchSize?: number;
  /**
   * If bindings are produced in the term order of their subject or predicate where possible,
   * which lets query engines such as Comunica merge-join them.
   * Defaults to true for documents of which all data can be read synchronously,
   * since merge joins over other documents wait for data each time they skip ahead.
   */
  orderedBindings?: boolean;
}

/**
 * Options for opening an HDT document from a local file.
 */
export interface IHdtFileOptions extends IHdtDocumentOptions {
  /**
   * If the files are read completely when opening. Defaults to false.
   */
  loadIntoMemory?: boolean;
  /**
   * If files are read synchronously, which is faster, but blocks the event loop while reading. Defaults to true.
   */
  syncReads?: boolean;
  /**
   * If an index that is generated is written to `<path>.index.v1-1`, if no index was found or given.
   * Defaults to true.
   */
  writeIndex?: boolean;
  /**
   * If a counts file is written to `<path>.counts` together with an index that is written next to the HDT file.
   * Defaults to true.
   */
  writeCounts?: boolean;
  /**
   * If generating an index in memory would take more than this many bytes, it is generated on disk instead,
   * when opening, if it can be written. Defaults to half of the memory available to the process,
   * which respects memory limits of containers.
   */
  indexMemoryLimit?: number;
  /**
   * Approximate maximum number of bytes for generating an index on disk. Defaults to 1 GiB.
   */
  indexMemoryBudget?: number;
}

/**
 * Options for matching quads, bindings, or triple ids.
 */
export interface IMatchOptions {
  /**
   * Number of matching results to skip.
   */
  offset?: number;
  /**
   * Maximum number of results to produce.
   */
  limit?: number;
}

/**
 * Options for matching bindings.
 */
export interface IMatchBindingsOptions {
  /**
   * Variables of which the values are not needed, such as variables that occur once in a query and are not projected,
   * which are matched as wildcards without binding them, so that their terms are not decoded.
   */
  unusedVariables?: RDF.Variable[];
  /**
   * If terms are produced as encoded terms.
   */
  encodedTerms?: boolean;
  /**
   * Number of matching bindings to skip, such as for the OFFSET of a query of a single pattern.
   * Bindings with an offset or limit are not ordered.
   */
  offset?: number;
  /**
   * Maximum number of bindings to produce, such as for the LIMIT of a query of a single pattern.
   */
  limit?: number;
}

/**
 * If the given options skip or limit bindings.
 */
function sliced(options: IMatchBindingsOptions | undefined): boolean {
  return options?.offset !== undefined || options?.limit !== undefined;
}

/**
 * The variables of the subject, predicate, and object of a pattern that are bound,
 * which are all except unused ones that occur once, since the occurrences of a variable are compared.
 */
function boundVariables(
  terms: (RDF.Term | null | undefined)[],
  unused: RDF.Variable[] | undefined,
): (RDF.Variable | undefined)[] {
  return terms.map(term => term?.termType === 'Variable' && !(unused?.some(variable => variable.equals(term)) &&
    terms.filter(other => other?.equals(term)).length === 1) ?
    term :
    undefined);
}

/**
 * The parts of a document that its views with deletions share.
 */
interface IHdtDocumentArgs {
  source: IByteSource;
  header: string;
  /**
   * The size of the file and the CRC of its start up to the end of the header, which identify it.
   */
  target: IFileTarget;
  dictionary: FourSectionDictionary;
  triples: BitmapTriples;
  dataFactory: RDF.DataFactory;
  indexSource: IByteSource | undefined;
  ranks: IByteSource | undefined;
  indexRanks: IByteSource | undefined;
  generateIndex: boolean;
  storeIndex: ((chunks: AsyncIterable<Uint8Array>) => Promise<void>) | undefined;
  warn: UnusedFileReporter;
  /**
   * The distinct subjects and objects of each predicate, from a counts file of this file.
   */
  counts: IPredicateCounts | undefined;
  /**
   * The ids of the predicates by their strings, for counts of documents that are not synchronous.
   */
  predicateIds: Map<string, number> | undefined;
  storeCounts: ((bytes: Uint8Array) => Promise<void>) | undefined;
  residentCache: PageCache;
  cache: PageCache;
  pageSize: number;
  residentSize: number;
  batchSize: number;
  synchronous: boolean;
  orderedBindings: boolean;
}

/**
 * An HDT document that can be searched by triple patterns.
 */
export class HdtDocument implements IRdfJsSourceExtended {
  public readonly source: IByteSource;
  public readonly header: string;
  public readonly dictionary: FourSectionDictionary;
  public readonly triples: BitmapTriples;
  public readonly searcher: TriplesSearcher;
  public readonly dataFactory: RDF.DataFactory;
  public readonly converter: TermConverter;
  /**
   * If all data can be loaded synchronously, which is the case for buffers and local files.
   */
  public readonly synchronous: boolean;
  /**
   * Features for query engines such as Comunica.
   */
  public readonly features: {
    quotedTripleFiltering: boolean;
    indexNodes: boolean;
    indexDistinctTerms: boolean;
    indexDistinctSubjectCounts: boolean;
    indexDistinctObjectCounts: boolean;
    unusedVariables: boolean;
    offsetLimit: boolean;
    encodedTerms: boolean;
    lazyTerms: boolean;
  };

  /**
   * If false, this document certainly contains no blank nodes.
   * Only determined for synchronous documents.
   */
  public hasBlankNodes: boolean | undefined;

  /**
   * Synchronously get all bindings matching the given pattern.
   * Only available for synchronous documents.
   */
  public readonly getBindings?: (
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    options?: IMatchBindingsOptions,
  ) => RDF.Bindings[];

  /**
   * Count the distinct combinations of the given terms.
   * Only available for synchronous documents.
   */
  public readonly countDistinctTerms?: (termNames: QuadTermName[], filters?: (RDF.Term | undefined)[]) => number;

  /**
   * Produce the distinct combinations of the given terms.
   * Only available for synchronous documents.
   */
  public readonly matchDistinctTerms?: (
    termNames: QuadTermName[],
    filters?: (RDF.Term | undefined)[],
  ) => AsyncIterator<RDF.Term[]>;

  private readonly indexSource: IByteSource | undefined;
  private readonly ranks: IByteSource | undefined;
  private readonly indexRanks: IByteSource | undefined;
  private readonly generateIndex: boolean;
  private readonly residentCache: PageCache;
  private readonly cache: PageCache;
  private readonly pageSize: number;
  private readonly residentSize: number;
  private readonly batchSize: number;
  private readonly orderedBindings: boolean;
  private subjectGroups: ISubjectGroup[] | undefined;
  private indexPromise: Promise<TriplesIndex | undefined> | undefined;
  // Storing an index that was generated, which resolves to whether it succeeded
  private indexStoring: Promise<boolean> | undefined;
  // The distinct subjects and objects of each predicate, as counted when writing the index with generateIndexFile
  private writtenCounts: IPredicateCounts | undefined;
  // The index, once it is loaded or generated
  private indexResult: { index: TriplesIndex | undefined } | undefined;
  // The index of the index source, which synchronous documents read upfront
  private sourceIndex: { index: TriplesIndex | undefined } | undefined;

  private readonly predicateTerms: RDF.Term[];
  /**
   * Recently looked up IRIs per role and their ids, as joins look up the same term objects repeatedly.
   */
  private readonly recentTerms: (RDF.Term | undefined)[][] = [[], [], []];
  private readonly recentIds: number[][][] = [[], [], []];
  private readonly recentNext = [ 0, 0, 0 ];
  private readonly subjectTermKeys: Float64Array;
  private readonly subjectTerms: RDF.Term[];
  private readonly objectTermKeys: Float64Array;
  private readonly objectTerms: RDF.Term[];
  // Encoded terms per role, so that joins can compare the same objects
  // Allocated on first use, as most documents are not queried with encoded terms
  private readonly encodedTermCache: IEncodedTermCache;
  // Local ids per dictionary section of its first and after its last literal,
  // and of its first and after its last blank node
  private termTypeRangesValue: Map<PfcSection, number[]> | undefined;
  private termTypeRangesLoading: Promise<void> | undefined;
  // How many more terms are decoded rather than waiting for the ranges of term types
  private decodesWithoutRanges = DECODES_WITHOUT_RANGES;
  private readonly defaultGraph: RDF.DefaultGraph;
  /**
   * The triples that are deleted from this view of a document, if any.
   */
  public readonly deletions: TripleDeletions | undefined;
  // The document of which this is a view with deletions, which holds the index and caches
  private readonly base: HdtDocument | undefined;
  private readonly args: IHdtDocumentArgs;

  protected constructor(args: IHdtDocumentArgs & { deletions?: TripleDeletions; base?: HdtDocument }) {
    const { deletions, base, ...shared } = args;
    this.args = shared;
    this.base = base;
    this.deletions = deletions && deletions.count > 0 ? deletions : undefined;
    this.predicateTerms = base ? base.predicateTerms : [];
    // Caches of small documents have a slot per id, since documents are opened often, such as segments of datasets
    const subjectSlots = cacheSlots(args.dictionary.numSubjects);
    const objectSlots = cacheSlots(args.dictionary.numObjects);
    this.subjectTermKeys = base ? base.subjectTermKeys : new Float64Array(subjectSlots).fill(-1);
    this.subjectTerms = base ? base.subjectTerms : Array.from({ length: subjectSlots });
    this.objectTermKeys = base ? base.objectTermKeys : new Float64Array(objectSlots).fill(-1);
    this.objectTerms = base ? base.objectTerms : Array.from({ length: objectSlots });
    this.encodedTermCache = base ?
      base.encodedTermCache :
        { slots: [ subjectSlots, cacheSlots(args.dictionary.numPredicates), objectSlots ]};
    this.hasBlankNodes = base?.hasBlankNodes;
    this.source = args.source;
    this.header = args.header;
    this.dictionary = args.dictionary;
    this.triples = args.triples;
    this.dataFactory = args.dataFactory;
    this.converter = new TermConverter(args.dataFactory);
    this.indexSource = args.indexSource;
    this.ranks = args.ranks;
    this.indexRanks = args.indexRanks;
    this.generateIndex = args.generateIndex;
    this.residentCache = args.residentCache;
    this.cache = args.cache;
    this.pageSize = args.pageSize;
    this.residentSize = args.residentSize;
    this.batchSize = args.batchSize;
    this.orderedBindings = args.orderedBindings;
    this.searcher = new TriplesSearcher(this.triples, () => this.indexSteps(), this.deletions, args.counts);
    this.defaultGraph = this.dataFactory.defaultGraph();
    this.synchronous = args.synchronous;
    const { counts, predicateIds } = args;
    const indexedCounts = !this.deletions && (this.synchronous ?
      this.generateIndex || Boolean(base?.sourceIndex?.index) || Boolean(counts) :
      Boolean(predicateIds));
    this.features = {
      quotedTripleFiltering: true,
      // Nodes are read from the dictionary, which also contains terms of deleted triples
      indexNodes: !this.deletions,
      indexDistinctTerms: this.synchronous,
      // Distinct subjects and objects of a predicate are read from the counts file or counted from the index,
      // which deletions would make inexact.
      // Without counts file, objects are counted per predicate when first needed, from the triples of the predicate.
      indexDistinctSubjectCounts: indexedCounts,
      indexDistinctObjectCounts: indexedCounts,
      unusedVariables: true,
      offsetLimit: true,
      encodedTerms: true,
      lazyTerms: this.synchronous,
    };
    if (this.synchronous) {
      this.getBindings = (bindingsFactory, subject, predicate, object, graph, options) =>
        (sliced(options) ?
          undefined :
          this.knownBindings(bindingsFactory, subject, predicate, object, graph, options)) ??
        runItemStepsSynchronously(this.bindingsSteps(bindingsFactory, subject, predicate, object, graph, options));
      const distinctTerms = new DistinctTerms(this);
      this.countDistinctTerms = (termNames, filters) => distinctTerms.count(termNames, filters);
      this.matchDistinctTerms = (termNames, filters) => distinctTerms.match(termNames, filters);
    } else if (indexedCounts) {
      this.countDistinctTerms = (termNames, filters) =>
        this.countPredicateTerms(counts!, predicateIds!, termNames, filters);
    }
  }

  /**
   * Count the distinct subjects or objects of a predicate from the counts file.
   */
  protected countPredicateTerms(
    counts: IPredicateCounts,
    predicateIds: Map<string, number>,
    termNames: QuadTermName[],
    filters: (RDF.Term | undefined)[] = [],
  ): number {
    const [ subject, predicate, object, graph ] = filters;
    const bound = (term: RDF.Term | undefined): boolean => Boolean(term) && term!.termType !== 'Variable';
    // The predicate and the graph are bound, so they do not change the count
    const names = new Set(termNames.filter(name => name !== 'predicate' && name !== 'graph'));
    if (names.size !== 1 || !bound(predicate) || bound(subject) || bound(object)) {
      throw new Error(
        'Documents that are not synchronous can only count the distinct subjects or objects of a predicate',
      );
    }
    if (!matchesDefaultGraph(graph)) {
      return 0;
    }
    const id = (this.converter.termToStrings(predicate) ?? []).map(value => predicateIds.get(value) ?? 0).find(Boolean);
    return id ? (names.has('subject') ? counts.subjects : counts.objects)[id - 1] : 0;
  }

  /**
   * Open an HDT document from any byte source.
   * @param source The byte source.
   * @param options Options.
   */
  public static async fromSource(source: IByteSource, options: IHdtDocumentOptions = {}): Promise<HdtDocument> {
    return HdtDocument.openSource(source, options, unusedFileReporter(options));
  }

  /**
   * Open an HDT document from a byte source.
   * @param source The source.
   * @param options Options.
   * @param warn Reports optional files that are not used.
   */
  private static async openSource(source: IByteSource, options: IHdtDocumentOptions, warn: UnusedFileReporter):
  Promise<HdtDocument> {
    const shared = options.cacheSize === undefined && !source.inMemory ?
      source.sharedCache?.share(largeRegionsOf(source, options)) :
      undefined;
    try {
      const document = await HdtDocument.openSourceWith(source, options, warn, shared);
      if (shared) {
        sharedCaches.register(document, shared);
      }
      return document;
    } catch (error: unknown) {
      shared?.clear();
      throw error;
    }
  }

  /**
   * Open an HDT document from a byte source.
   * @param source The source.
   * @param options Options.
   * @param warn Reports optional files that are not used.
   * @param shared The part of the cache of the source that the document uses, if it shares one.
   */
  private static async openSourceWith(
    source: IByteSource,
    options: IHdtDocumentOptions,
    warn: UnusedFileReporter,
    shared: PageCache | undefined,
  ): Promise<HdtDocument> {
    const preferredPageSize = source.preferredPageSize ?? 16_384;
    const pageSize = options.pageSize ?? preferredPageSize;
    const dictionaryPageSize = options.dictionaryPageSize ?? options.pageSize ?? Math.max(pageSize, 65_536);
    for (const size of [ pageSize, dictionaryPageSize ]) {
      if (size % 8 !== 0 || size <= 0) {
        throw new Error(`The page size must be a positive multiple of 8, got ${size}`);
      }
    }
    // The counts file is read in parallel with the start of the file
    const countsLoading = options.counts ? loadCountsFile(options.counts, warn) : undefined;
    const residentCache = new PageCache(Number.POSITIVE_INFINITY);
    const cache = source.inMemory ?
      residentCache :
      shared ?? new PageCache(options.cacheSize ?? DEFAULT_CACHE_SIZE, largeRegionsOf(source, options));
    const regionPageSize = source.inMemory ? Number.POSITIVE_INFINITY : pageSize;
    // Opening reads the headers and resident parts, of which the rest of the file is not a sample
    const reader = new WindowReader(new PagedRegion(source, cache, 0, await source.getSize(), pageSize, false));

    // Global control information
    const global = await reader.parse(0, parseControlInformation);
    if (global.type !== ControlInformationType.global || !global.format.startsWith(HDT_CONTAINER_PREFIX)) {
      throw new Error(`Unsupported HDT container format ${global.format}`);
    }
    let position = global.byteLength;

    // Header
    const headerCi = await reader.parse(position, parseControlInformation);
    if (headerCi.format !== 'ntriples') {
      throw new Error(`Unsupported HDT header format ${headerCi.format}`);
    }
    position += headerCi.byteLength;
    const headerLength = Number(headerCi.properties.length);
    const header = new TextDecoder().decode(headerLength > 0 ? await reader.window(position, headerLength) : undefined);
    position += headerLength;
    // Identifies the file for ranks files
    const target = {
      size: await source.getSize(),
      headerLength: position,
      headerCrc: crc32c(await reader.window(0, position), 0, position),
    };

    // Dictionary and triples
    const residentSize = source.inMemory ? Number.POSITIVE_INFINITY : options.residentSize ?? 67_108_864;
    const { dictionary, byteLength } = await FourSectionDictionary.read(
      reader,
      position,
      cache,
      residentCache,
      source.inMemory ? Number.POSITIVE_INFINITY : dictionaryPageSize,
      residentSize,
    );
    position += byteLength;
    if (options.ranks && !source.inMemory && !source.readInto) {
      // Sampled keys make remote lookups read fewer blocks, if they were made for this file.
      // A ranks file that can not be read only fails opening if its rank directories are needed.
      const file = await loadRanksFile(options.ranks, warn, RANKS_FILE).catch((): IRanksFile | undefined => void 0);
      const samples = file?.target && sameTarget(file.target, target) ? file.samples : [];
      for (const section of [ dictionary.shared, dictionary.subjects, dictionary.predicates, dictionary.objects ]) {
        samples.some(sample => section.useSamples(sample));
      }
    }
    const indexSource = options.index === false ? undefined : options.index;
    const isSynchronous = (byteSource: IByteSource): boolean => byteSource.inMemory || Boolean(byteSource.readInto);
    const synchronous = isSynchronous(source) && (!indexSource || isSynchronous(indexSource));
    // Counts files are only used for the file that they were made for
    const countsFile = await countsLoading;
    const matchingCounts = countsFile && sameTarget(countsFile.target, target) &&
      countsFile.counts.subjects.length === dictionary.numPredicates ?
      countsFile :
      undefined;
    // Documents that are not synchronous look up the predicates of counts without waiting, if they are not too many
    const predicateIdsLoading = matchingCounts && !synchronous && dictionary.predicates.text.length <= residentSize ?
      readStringIds(dictionary.predicates) :
      undefined;
    const triples = await BitmapTriples.read(reader, position, {
      residentCache,
      cache,
      pageSize,
      residentSize,
      directory: rankDirectoryLoader(options.ranks, warn, RANKS_FILE),
    }, cache, regionPageSize);

    // Load everything upfront if the source is in memory anyway
    if (source.inMemory) {
      await Promise.all([
        ...[ dictionary.shared, dictionary.subjects, dictionary.predicates, dictionary.objects ]
          .flatMap(section => [ section.blocks.region, section.text ]),
        triples.arrayY.region,
        triples.arrayZ.region,
      ].map(region => region.ensure(0, region.length)));
    }

    const predicateIds = await predicateIdsLoading;
    const counts = matchingCounts?.numTriples === triples.numTriples ? matchingCounts.counts : undefined;
    const document = new HdtDocument({
      source,
      header,
      target,
      dictionary,
      triples,
      dataFactory: options.dataFactory ?? new DataFactory(),
      indexSource,
      ranks: options.ranks === false ? undefined : options.ranks,
      indexRanks: options.indexRanks === false ? undefined : options.indexRanks,
      generateIndex: options.generateIndex ?? true,
      storeIndex: options.storeIndex,
      warn,
      counts,
      predicateIds: counts && predicateIds,
      storeCounts: options.storeCounts,
      residentCache,
      cache,
      pageSize: regionPageSize,
      residentSize,
      batchSize: options.batchSize ?? 4_096,
      synchronous,
      orderedBindings: options.orderedBindings ?? synchronous,
    });
    if (document.synchronous) {
      // Read an index upfront, so that all searches can be done synchronously.
      // If none exists, it is generated synchronously when needed.
      document.sourceIndex = { index: await document.readIndex() };
      document.features.indexDistinctSubjectCounts ||= Boolean(document.sourceIndex.index);
      document.features.indexDistinctObjectCounts ||= Boolean(document.sourceIndex.index);
      document.hasBlankNodes = document.containsBlankNodes();
    }
    if (options.eagerIndex) {
      await document.getIndex();
    }
    return document;
  }

  /**
   * Open an HDT document from a buffer.
   * @param buffer The HDT file contents.
   * @param options Options.
   */
  public static fromBuffer(buffer: Uint8Array, options: IHdtDocumentOptions = {}): Promise<HdtDocument> {
    return HdtDocument.fromSource(new ByteSourceBuffer(buffer), options);
  }

  /**
   * Open an HDT document from a Blob, such as a File in a browser, only reading the parts that are needed.
   * @param blob The HDT file.
   * @param options Options.
   */
  public static fromBlob(blob: Blob, options: IHdtDocumentOptions = {}): Promise<HdtDocument> {
    return HdtDocument.fromSource(new ByteSourceBlob(blob), options);
  }

  /**
   * Open an HDT document from a local file in Node.js.
   * Unless an index is passed in the options, an index at `<path>.index.v1-1` or `<path>.index` is used if it exists.
   * If none exists, an index that is generated is written to `<path>.index.v1-1` by default, as hdt-cpp does,
   * so that it is not generated again. It is written in the background, via a temporary file,
   * and the document is used meanwhile. `indexStored` tells when it is written.
   * If generating the index in memory would take more than `indexMemoryLimit`,
   * it is instead generated in bounded memory and written to that file when opening, after which it is read from it.
   * Files are read synchronously by default, which is faster, but blocks the event loop while reading.
   * @param path The HDT file path.
   * @param options Options.
   */
  public static async fromFile(path: string, options: IHdtFileOptions = {}): Promise<HdtDocument> {
    let index = options.index;
    let indexRanks = options.indexRanks;
    // Sources that are opened here, which are closed if the document can not be opened
    const opened: IByteSource[] = [];
    if (index === undefined) {
      for (const indexPath of [ `${path}.index.v1-1`, `${path}.index` ]) {
        if (await fileExists(indexPath)) {
          index = options.loadIntoMemory ?
            new ByteSourceBuffer(await readFileToBuffer(indexPath)) :
            new ByteSourceFile(indexPath, { sync: options.syncReads ?? true });
          opened.push(index);
          if (indexRanks === undefined) {
            indexRanks = await optionalFile(`${indexPath}.ranks`, options);
            if (indexRanks) {
              opened.push(indexRanks);
            }
          }
          break;
        }
      }
    }
    const source = options.loadIntoMemory ?
      new ByteSourceBuffer(await readFileToBuffer(path)) :
      new ByteSourceFile(path, { sync: options.syncReads ?? true });
    opened.push(source);
    let ranks = options.ranks;
    if (ranks === undefined) {
      ranks = await optionalFile(`${path}.ranks`, options);
      if (ranks) {
        opened.push(ranks);
      }
    }
    const countsPath = `${path}.counts`;
    // Counts files are small and only read when opening
    const counts = options.counts ??
      (await fileExists(countsPath) ? new ByteSourceBuffer(await readFileToBuffer(countsPath)) : undefined);
    const writeIndex = index === undefined && (options.writeIndex ?? true);
    const writeCounts = writeIndex && !options.storeIndex && (options.writeCounts ?? true);
    let document: HdtDocument;
    try {
      document = await HdtDocument.openSource(source, {
        ...options,
        residentSize: options.residentSize ?? FILE_RESIDENT_SIZE,
        index,
        ranks,
        indexRanks,
        counts,
        storeIndex: options.storeIndex ?? (writeIndex ?
          chunks => writeAtomically(`${path}.index.v1-1`, chunks) :
          undefined),
        storeCounts: options.storeCounts ?? (writeCounts ? bytes => writeAtomically(countsPath, [ bytes ]) : undefined),
      }, unusedFileReporter(options, path));
    } catch (error: unknown) {
      await Promise.all(opened.map(opening => opening.close()));
      throw error;
    }
    if (writeIndex && !options.storeIndex && (options.generateIndex ?? true) &&
      TriplesIndex.estimateGenerationBytes(document.triples, document.dictionary.numObjects) >
      (options.indexMemoryLimit ?? totalMemory() / 2)) {
      try {
        await document.generateIndexFile(`${path}.index.v1-1`, { memoryBudget: options.indexMemoryBudget });
      } catch {
        // The index is generated in memory once it is needed instead
        return document;
      }
      if (writeCounts) {
        // Without counts file, they are counted when needed
        await writeAtomically(countsPath, [ await document.serializeCounts() ]).catch(() => {});
      }
      await document.close();
      return HdtDocument.fromFile(path, options);
    }
    return document;
  }

  /**
   * Generate the index of this document and write it to a file in Node.js,
   * in the format of hdt-cpp's `.hdt.index.v1-1` files, without keeping it in memory.
   * The triples are read in chunks, and sorted in ranges within a memory budget.
   * The file is written via a temporary file, so that it only exists once it is complete.
   * The distinct subjects and objects of each predicate are counted along the way, for `serializeCounts`.
   * @param path The path of the index file.
   * @param options Options.
   */
  public async generateIndexFile(path: string, options: IWriteIndexOptions = {}): Promise<void> {
    let counts: IPredicateCounts | undefined;
    await writeAtomicallyAt(path, async(write) => {
      ({ counts } = await runSteps(writeIndexSteps(this.triples, write, options)));
    });
    // Predicates that no triples use are not counted
    const numPredicates = this.dictionary.numPredicates;
    const written = { subjects: new Float64Array(numPredicates), objects: new Float64Array(numPredicates) };
    written.subjects.set(counts!.subjects);
    written.objects.set(counts!.objects);
    (this.base ?? this).writtenCounts = written;
  }

  /**
   * Open an HDT document over HTTP(S), only fetching the parts that are needed via Range requests.
   * Unless an index is passed in the options, an index at `<url>.index.v1-1` is used if it exists.
   * Likewise for the ranks files at `<url>.ranks` and `<url>.index.v1-1.ranks`, and the counts file at `<url>.counts`.
   * These suffixes are added to the path of the URL, before its query string.
   * @param url The HDT file URL.
   * @param options Options.
   */
  public static async fromUrl(url: string, options: IHdtDocumentOptions & IByteSourceHttpOptions = {}):
  Promise<HdtDocument> {
    const ranks = options.ranks ?? new OptionalByteSource(new ByteSourceHttp(appendToUrlPath(url, '.ranks'), options));
    const indexRanks = options.indexRanks ??
      new OptionalByteSource(new ByteSourceHttp(appendToUrlPath(url, '.index.v1-1.ranks'), options));
    const counts = options.counts ??
      new OptionalByteSource(new ByteSourceHttp(appendToUrlPath(url, '.counts'), options));
    // The ranks files are fetched in parallel with the start of the file,
    // after which the ranges that opening reads are fetched in parallel
    const http = new ByteSourceHttp(url, options);
    const residentSize = options.residentSize ?? 67_108_864;
    const warn = unusedFileReporter(options, url);
    const openRanges = async(ranksSource: IByteSource | false, name: string): Promise<number[] | undefined> => {
      if (!ranksSource) {
        return;
      }
      const file = await loadRanksFile(ranksSource, warn, name);
      // Data of bitmaps that are loaded in pages is not read when opening,
      // which are those with a rank directory if reads have a cost
      return file?.openRanges?.filter(({ bitmap }) => bitmap === undefined ||
        (!(http.readCost && file.directories.has(bitmap)) &&
          Math.ceil((file.directories.get(bitmap)?.bits ?? 0) / 8) <= residentSize))
        .flatMap(({ start, end }) => [ start, end ]);
    };
    const source = new PrefetchingByteSource(http, openRanges(ranks, RANKS_FILE), PREFIX_LENGTH);
    const index = options.index ?? new OptionalByteSource(new PrefetchingByteSource(
      new ByteSourceHttp(appendToUrlPath(url, '.index.v1-1'), options),
      openRanges(indexRanks, INDEX_RANKS_FILE),
      PREFIX_LENGTH,
    ));
    const document = await HdtDocument.openSource(source, { ...options, index, ranks, indexRanks, counts }, warn);
    source.release();
    return document;
  }

  /**
   * A view of this document of which the given triples are deleted.
   * The view shares the data, caches, and index of this document, so creating it is cheap,
   * and closing either closes both.
   * @param deletions The deleted triples of this document, or undefined to delete none.
   */
  public withDeletions(deletions: TripleDeletions | undefined): HdtDocument {
    return new HdtDocument({ ...this.args, deletions, base: this.base ?? this });
  }

  /**
   * Get the index, which is loaded or generated on first use.
   * Resolves to undefined if no index is available and generation is disabled.
   */
  public getIndex(): Promise<TriplesIndex | undefined> {
    if (this.base) {
      return this.base.getIndex();
    }
    if (!this.indexPromise) {
      this.indexPromise = this.loadIndex().then((index) => {
        this.indexResult = { index };
        return index;
      });
    }
    return this.indexPromise;
  }

  /**
   * Serialize the index in the format of hdt-cpp's `.hdt.index.v1-1` files, loading or generating it if needed.
   * This allows an index that is generated in memory to be stored next to the HDT file.
   * @return Chunks of bytes.
   */
  public async* serializeIndex(): AsyncGenerator<Uint8Array> {
    const index = await this.getIndex();
    if (!index) {
      throw new Error('No index is available, and generating one is disabled');
    }
    yield* index.serialize(this.triples.numTriples);
  }

  /**
   * Get the index as steps, which only yield if data must be loaded.
   */
  public* indexSteps(): Steps<TriplesIndex | undefined> {
    if (this.base) {
      return yield* this.base.indexSteps();
    }
    if (!this.indexResult) {
      if (this.sourceIndex && this.synchronous && !this.indexPromise) {
        // Synchronous documents can generate an index without waiting
        const index = this.sourceIndex.index ?? (this.generateIndex ?
          this.generated(runStepsSynchronously(TriplesIndex.generateSteps(this.triples, this.residentCache))) :
          undefined);
        this.indexResult = { index };
        this.indexPromise = Promise.resolve(index);
      } else {
        yield this.getIndex().then(() => {});
      }
    }
    return this.indexResult!.index;
  }

  protected async loadIndex(): Promise<TriplesIndex | undefined> {
    const index = this.sourceIndex ? this.sourceIndex.index : await this.readIndex();
    if (!index && this.generateIndex) {
      return this.generated(await runSteps(TriplesIndex.generateSteps(this.triples, this.residentCache)));
    }
    return index;
  }

  /**
   * Store an index that was generated, if a way to store it was given.
   */
  protected generated(index: TriplesIndex): TriplesIndex {
    const { storeIndex, storeCounts } = this.args;
    if (storeIndex ?? storeCounts) {
      const indexStoring = storeIndex ?
        storeIndex(index.serialize(this.triples.numTriples)).then(() => true, () => false) :
        Promise.resolve(false);
      const countsStoring = storeCounts?.(this.countsFile(index.generatedCounts(this.dictionary.numPredicates)))
        .catch(() => {});
      this.indexStoring = Promise.all([ indexStoring, countsStoring ]).then(([ stored ]) => stored);
    }
    return index;
  }

  /**
   * Wait until an index that was generated is stored, via the `storeIndex` option,
   * such as the index file that `fromFile` writes, and its counts file via the `storeCounts` option.
   * @return If an index was generated and stored.
   */
  public indexStored(): Promise<boolean> {
    if (this.base) {
      return this.base.indexStored();
    }
    return this.indexStoring ?? Promise.resolve(false);
  }

  /**
   * Options for reading the bitmaps of the index.
   */
  protected indexBitmapOptions(): IReadBitmapOptions {
    return {
      residentCache: this.residentCache,
      cache: this.cache,
      pageSize: this.pageSize,
      residentSize: this.indexSource!.inMemory ? Number.POSITIVE_INFINITY : this.residentSize,
      directory: rankDirectoryLoader(this.indexRanks, this.args.warn, INDEX_RANKS_FILE),
    };
  }

  /**
   * Serialize the ranks file of the HDT file, which helps reading it remotely.
   * It contains the rank directories of the bitmaps, so that bitmaps that are loaded in pages
   * do not have to be read once when opening, the ranges that opening reads, so that they can be read in parallel,
   * and sampled keys of the dictionary, so that a lookup reads only the blocks between two samples.
   * Stored at `<file>.ranks`, it is found by `fromFile` and `fromUrl`.
   * @param options Options.
   * @param options.sampleSpan The number of bytes of dictionary text per sample.
   */
  public async serializeRanks(options: { sampleSpan?: number } = {}): Promise<Uint8Array<ArrayBuffer>> {
    const bitmaps = [ this.triples.bitmapY, this.triples.bitmapZ ];
    const directories = await Promise.all(bitmaps.map(bitmap => rankDirectoryEntry(this.source, bitmap)));
    // The reads of opening remotely with default options, which include the predicates if there is a counts file
    const recorder = new RecordingByteSource(this.source);
    const counts = this.args.counts ? new ByteSourceBuffer(this.countsFile(this.args.counts)) : false;
    await HdtDocument.fromSource(recorder, { index: false, counts });
    const openRanges = recordedOpenRanges(recorder.ranges, bitmaps);
    const { shared, subjects, predicates, objects } = this.dictionary;
    const samples = [];
    for (const section of [ shared, subjects, predicates, objects ]) {
      samples.push(await section.computeSamples(options.sampleSpan ?? 65_536));
    }
    return serializeRanksFile({ target: this.args.target, directories, openRanges, samples });
  }

  /**
   * Serialize the ranks file of the index, which must have been read from an index source.
   * It contains the rank directories of the bitmaps of the index and the ranges that opening the index reads.
   * Stored at `<index file>.ranks`, it is found by `fromFile` and `fromUrl`.
   */
  public async serializeIndexRanks(): Promise<Uint8Array<ArrayBuffer>> {
    const index = await this.getIndex();
    if (!index?.objectBitmap.location || !this.indexSource) {
      throw new Error('The index was not read from an index source');
    }
    const bitmaps = [ index.objectBitmap, index.predicateBitmap ];
    const directories = await Promise.all(bitmaps.map(bitmap => rankDirectoryEntry(this.indexSource!, bitmap)));
    // The reads of opening the index remotely with default options
    const recorder = new RecordingByteSource(this.indexSource);
    const size = await recorder.getSize();
    const reader = new WindowReader(new PagedRegion(recorder, new PageCache(134_217_728), 0, size, 16_384));
    await TriplesIndex.read(reader, this.triples.numTriples, {
      residentCache: new PageCache(Number.POSITIVE_INFINITY),
      cache: new PageCache(134_217_728),
      pageSize: 16_384,
      residentSize: 67_108_864,
    }, new PageCache(134_217_728), 16_384);
    return serializeRanksFile({ directories, openRanges: recordedOpenRanges(recorder.ranges, bitmaps), samples: []});
  }

  /**
   * Serialize the counts file of the HDT file.
   */
  public async serializeCounts(): Promise<Uint8Array<ArrayBuffer>> {
    const counts = (this.base ?? this).writtenCounts ?? this.args.counts ??
      await runSteps(this.searcher.predicateCountsSteps(this.dictionary.numPredicates));
    if (!counts) {
      throw new Error('No index is available, and generating one is disabled');
    }
    return this.countsFile(counts);
  }

  /**
   * The counts file of this HDT file with the given counts.
   */
  protected countsFile(counts: IPredicateCounts): Uint8Array<ArrayBuffer> {
    return serializeCountsFile({ target: this.args.target, numTriples: this.triples.numTriples, counts });
  }

  /**
   * This document with its bitmaps loaded completely, for operations that read all triples, such as merging.
   */
  public async withResidentTriples(): Promise<HdtDocument> {
    if (!this.triples.paged) {
      return this;
    }
    return new HdtDocument({
      ...this.args,
      triples: await this.triples.toResident(),
      deletions: this.deletions,
      base: this.base ?? this,
    });
  }

  /**
   * Read the index from the index source, if it exists.
   */
  protected async readIndex(): Promise<TriplesIndex | undefined> {
    if (this.indexSource) {
      try {
        const reader = new WindowReader(new PagedRegion(
          this.indexSource,
          this.cache,
          0,
          await this.indexSource.getSize(),
          Math.min(this.pageSize, 65_536),
          false,
        ));
        const index = await TriplesIndex
          .read(reader, this.triples.numTriples, this.indexBitmapOptions(), this.cache, this.pageSize);
        this.indexSource.release?.();
        return index;
      } catch (error: unknown) {
        if (error instanceof HdtFormatError) {
          this.indexSource.release?.();
          this.args.warn('The index', error);
          return;
        }
        if (!(error instanceof OptionalSourceMissingError)) {
          throw error;
        }
      }
    }
  }

  /**
   * Get the ids of a term for the given role.
   * @return The ids, an empty array if the term does not occur, or undefined if the term is a wildcard.
   */
  public async termToIds(term: RDF.Term | undefined | null, role: TripleComponentRole): Promise<number[] | undefined> {
    const pins = new PinSet();
    try {
      // Avoid the overhead of awaiting if nothing must be loaded
      const steps = this.termToIdsSteps(term, role, pins);
      let step = steps.next();
      while (!step.done) {
        await step.value;
        step = steps.next();
      }
      return step.value;
    } finally {
      pins.release();
    }
  }

  public* termToIdsSteps(
    term: RDF.Term | undefined | null,
    role: TripleComponentRole,
    pins: PinSet,
  ): Steps<number[] | undefined> {
    if (term instanceof EncodedTerm) {
      const id = this.encodedId(term, role);
      if (id !== undefined) {
        return id > 0 ? [ id ] : [];
      }
      // Other terms are looked up by their strings
      yield* loadSteps(term.decoded ? undefined : term.decoder.decodeTerms([ <RDF.Term> <unknown> term ]));
    }
    const strings = this.converter.termToStrings(term);
    if (!strings) {
      return undefined;
    }
    if (strings.length === 1) {
      const id = yield* this.dictionary.stringToIdSteps(strings[0], role, pins);
      return id > 0 ? [ id ] : [];
    }
    const ids = yield* allSteps(strings.map(value => this.dictionary.stringToIdSteps(value, role, pins)));
    return ids.filter(id => id > 0);
  }

  /**
   * Count the quads matching the given pattern, as a cardinality that is exact or an estimate.
   * Variables and undefined terms are wildcards.
   */
  public async countQuadsCardinality(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
  ): Promise<RDF.QueryResultCardinality> {
    if (!matchesDefaultGraph(graph)) {
      return { type: 'exact', value: 0 };
    }
    const patterns = await this.toIdPatterns(subject, predicate, object);
    let count = 0;
    let exact = !HdtDocument.hasRepeatedVariables(subject, predicate, object);
    for (const [ s, p, o ] of patterns) {
      const result = await this.searcher.count(s, p, o);
      count += result.count;
      exact &&= result.exact;
    }
    return { type: exact ? 'exact' : 'estimate', value: count };
  }

  /**
   * Match triple ids of the given pattern of ids, where 0 is a wildcard.
   * The arrays of produced batches may be reused for subsequent batches.
   */
  public matchTripleIds(
    subject: number,
    predicate: number,
    object: number,
    options: IMatchOptions = {},
  ): AsyncGenerator<ITripleIdBatch> {
    return this.searcher.search(subject, predicate, object, {
      offset: options.offset ?? 0,
      limit: options.limit ?? Number.POSITIVE_INFINITY,
      batchSize: this.batchSize,
    });
  }

  protected quadsMaterializer(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    repeated: boolean,
  ): (batch: ITripleIdBatch) => Steps<RDF.Quad[]> {
    const subjectObject = subject?.termType === 'Variable' && subject.equals(object);
    return (batch) => {
      const quads = this.materializeSteps(subjectObject ? this.filterEqualSubjectObject(batch) : batch);
      if (!repeated) {
        return quads;
      }
      return HdtDocument.mapSteps(quads, all => all
        .filter(quad => HdtDocument.matchesRepeatedVariables(quad, subject, predicate, object)));
    };
  }

  /**
   * Synchronously search bindings like `bindingsSteps`, without steps,
   * if the ids of all terms are known without looking them up, as in most lookups of joins.
   * @return The bindings, or undefined if a term must be looked up.
   */
  protected knownBindings(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term | undefined,
    options: IMatchBindingsOptions | undefined,
  ): RDF.Bindings[] | undefined {
    const unused = options?.unusedVariables;
    const variables = boundVariables([ subject, predicate, object ], unused);
    // Terms are only created for bound variables
    const encoded = HdtDocument.encodesTerms(subject, predicate, object, options) && variables.some(Boolean);
    if (encoded && !this.termTypeRanges) {
      return undefined;
    }
    const subjects = this.knownIds(subject, TripleComponentRole.subject);
    const predicates = this.knownIds(predicate, TripleComponentRole.predicate);
    const objects = this.knownIds(object, TripleComponentRole.object);
    if (subjects === null || predicates === null || objects === null) {
      return undefined;
    }
    if (!matchesDefaultGraph(graph) ||
      (graph?.termType === 'Variable' && (subject.equals(graph) || predicate.equals(graph) || object.equals(graph)))) {
      // The default graph is not a subject, predicate, or object
      return [];
    }
    const graphVariable = graph?.termType === 'Variable' ? graph : undefined;
    // Lookups of a subject and predicate, the most common ones, are searched without steps where possible
    if (subjects?.length === 1 && predicates?.length === 1 && objects?.length !== 0 &&
      this.synchronous && !this.deletions && !this.triples.paged) {
      const batch = this.searcher.searchSubjectPredicateSynchronously(subjects[0], predicates[0], objects?.[0] ?? 0);
      return this.materializeBindings(batch, bindingsFactory, variables, graphVariable, encoded);
    }
    const searchOptions = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: this.batchSize };
    const bindings: RDF.Bindings[] = [];
    for (const [ s, p, o ] of HdtDocument.idPatterns(subjects, predicates, objects)) {
      for (const step of this.searcher.searchSteps(s, p, o, searchOptions)) {
        for (const item of this.materializeBindings(loaded(step), bindingsFactory, variables, graphVariable, encoded)) {
          bindings.push(item);
        }
      }
    }
    return bindings;
  }

  /**
   * Convert a batch of triple ids into bindings like `materializeBindingsSteps`, of data that is loaded synchronously.
   */
  protected materializeBindings(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    encoded: boolean,
  ): RDF.Bindings[] {
    if (variables[0]?.equals(variables[2])) {
      batch = this.filterEqualSubjectObject(batch);
    }
    const { length } = batch;
    const ids = [ batch.subjects, batch.predicates, batch.objects ];
    const pins = new PinSet();
    try {
      const terms: RDF.Term[][] = [];
      for (let position = 0; position < 3; position++) {
        // Terms of non-variables are not needed
        terms.push(variables[position] ?
          runStepsSynchronously(encoded ?
            this.resolveEncodedTerms(ids[position], length, position, pins) :
            this.resolveTerms(ids[position], length, position, pins)) :
            []);
      }
      return this.createBindings(batch, bindingsFactory, variables, terms, graphVariable, undefined, 0);
    } finally {
      pins.release();
    }
  }

  /**
   * Match bindings as steps, which also binds a graph variable to the default graph.
   * Undefined and null terms are wildcards that are not bound.
   */
  public bindingsSteps(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    graph: RDF.Term | null | undefined,
    options: IMatchBindingsOptions = {},
  ): ItemSteps<RDF.Bindings> {
    if (!matchesDefaultGraph(graph) ||
      (graph?.termType === 'Variable' && [ subject, predicate, object ].some(term => term?.equals(graph)))) {
      // The default graph is not a subject, predicate, or object
      return noSteps();
    }
    const variables = boundVariables([ subject, predicate, object ], options.unusedVariables);
    const graphVariable = graph?.termType === 'Variable' ? graph : undefined;
    // Terms are only created for bound variables
    const encoded = HdtDocument.encodesTerms(subject, predicate, object, options) && variables.some(Boolean);
    if (encoded) {
      // The ranges are loaded while the search reads its data, and only awaited to create terms
      this.loadTermTypeRanges()?.catch(() => {});
    }
    return this.searchItemsSteps(
      subject,
      predicate,
      object,
      options,
      HdtDocument.hasRepeatedVariables(subject, predicate, object),
      batch => this.materializeBindingsSteps(batch, bindingsFactory, variables, graphVariable, encoded),
    );
  }

  /**
   * Produce the arrays of items of steps, awaiting the promises they yield.
   */
  protected static async* batches<T>(steps: ItemSteps<T>): AsyncGenerator<T[]> {
    for (const step of steps) {
      if (step instanceof Promise) {
        await step;
      } else {
        yield step;
      }
    }
  }

  /**
   * Search a pattern of terms, and materialize the resulting batches of ids, as steps.
   * @param subject Subject term.
   * @param predicate Predicate term.
   * @param object Object term.
   * @param options Search options.
   * @param filtering If materialization may filter out results,
   * in which case offsets and limits are applied afterwards.
   * @param materialize Materializes a batch of ids.
   */
  protected* searchItemsSteps<T>(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    options: IMatchOptions,
    filtering: boolean,
    materialize: (batch: ITripleIdBatch) => Steps<T[]>,
  ): ItemSteps<T> {
    const pins = new PinSet();
    let patterns: [number, number, number][];
    try {
      patterns = yield* this.toIdPatternsSteps(subject, predicate, object, pins);
    } finally {
      pins.release();
    }
    const direct = patterns.length === 1 && !filtering;
    let skip = direct ? 0 : options.offset ?? 0;
    let remaining = direct ? Number.POSITIVE_INFINITY : options.limit ?? Number.POSITIVE_INFINITY;
    const searchOptions = {
      offset: direct ? options.offset ?? 0 : 0,
      limit: direct ? options.limit ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY,
      batchSize: this.batchSize,
    };
    for (const [ s, p, o ] of patterns) {
      for (const step of this.searcher.searchSteps(s, p, o, searchOptions)) {
        if (step instanceof Promise) {
          yield step;
          continue;
        }
        let items = yield* materialize(step);
        if (skip > 0) {
          const skipped = Math.min(skip, items.length);
          items = items.slice(skipped);
          skip -= skipped;
        }
        if (items.length > remaining) {
          items = items.slice(0, remaining);
        }
        remaining -= items.length;
        if (items.length > 0) {
          yield items;
        }
        if (remaining <= 0) {
          return;
        }
      }
    }
  }

  /**
   * Transform the result of steps.
   */
  protected static* mapSteps<TIn, TOut>(steps: Steps<TIn>, mapper: (value: TIn) => TOut): Steps<TOut> {
    return mapper(yield* steps);
  }

  /**
   * Convert a batch of triple ids into quads.
   */
  public materialize(batch: ITripleIdBatch): Promise<RDF.Quad[]> {
    return runSteps(this.materializeSteps(batch));
  }

  /**
   * Convert a batch of triple ids into quads, as steps that only yield when dictionary data must be loaded.
   */
  public* materializeSteps(batch: ITripleIdBatch): Steps<RDF.Quad[]> {
    const { subjects, predicates, objects, length } = batch;
    const pins = new PinSet();
    try {
      const [ subjectTerms, predicateTerms, objectTerms ] = yield* allSteps([
        this.resolveTerms(subjects, length, TripleComponentRole.subject, pins),
        this.resolveTerms(predicates, length, TripleComponentRole.predicate, pins),
        this.resolveTerms(objects, length, TripleComponentRole.object, pins),
      ]);
      return this.createQuads(subjectTerms, predicateTerms, objectTerms, length);
    } finally {
      pins.release();
    }
  }

  /**
   * Convert a batch of triple ids into bindings, as steps that only yield when dictionary data must be loaded.
   * Only the terms of variables are materialized.
   * @param batch The batch of ids.
   * @param bindingsFactory Factory for bindings.
   * @param variables Variable per triple position, if any.
   * @param graphVariable A variable to bind to the default graph, if any.
   */
  public* materializeBindingsSteps(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    encoded: boolean,
  ): Steps<RDF.Bindings[]> {
    if (variables[0]?.equals(variables[2])) {
      batch = this.filterEqualSubjectObject(batch);
    }
    const { length } = batch;
    const ids = [ batch.subjects, batch.predicates, batch.objects ];
    const pins = new PinSet();
    try {
      // Terms of non-variables are not needed
      const terms = yield* allSteps([ 0, 1, 2 ].map((position) => {
        if (!variables[position]) {
          return valueSteps<RDF.Term[]>([]);
        }
        return encoded ?
          this.resolveEncodedTerms(ids[position], length, position, pins) :
          this.resolveTerms(ids[position], length, position, pins);
      }));
      return this.createBindings(batch, bindingsFactory, variables, terms, graphVariable, undefined, 0);
    } finally {
      pins.release();
    }
  }

  /**
   * Convert a batch of triple ids into bindings that are added to a keyed batch,
   * as steps that only yield when dictionary data must be loaded.
   * If all data can be read synchronously, only the keys are materialized upfront,
   * and other terms and the bindings once the bindings are read.
   * @param batch The batch of ids.
   * @param bindingsFactory Factory for bindings.
   * @param variables Variable per triple position, if any.
   * @param graphVariable A variable to bind to the default graph, if any.
   * @param keyed The keyed batch to add to.
   * @param keyPosition The triple position of the keys, which must be a variable.
   */
  protected* materializeKeyedSteps(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    keyed: IKeyedBatch,
    keyPosition: TripleComponentRole,
    encoded = false,
  ): Steps<void> {
    if (variables[0]?.equals(variables[2])) {
      batch = this.filterEqualSubjectObject(batch);
    }
    const { length } = batch;
    const ids = [ batch.subjects, batch.predicates, batch.objects ];
    const pins = new PinSet();
    try {
      // Predicates that repeat a variable need their terms to be compared
      if (!this.synchronous ||
        (variables[1] && (variables[1].equals(variables[0]) || variables[1].equals(variables[2])))) {
        const terms = yield* allSteps([ 0, 1, 2 ].map(position => variables[position] ?
            (encoded ?
              this.resolveEncodedTerms(ids[position], length, position, pins) :
              this.resolveTerms(ids[position], length, position, pins)) :
          valueSteps<RDF.Term[]>([])));
        this.createBindings(batch, bindingsFactory, variables, terms, graphVariable, keyed, keyPosition);
        return;
      }
      const keys = encoded ?
        yield* this.resolveEncodedTerms(ids[keyPosition], length, keyPosition, pins) :
        yield* this.resolveTerms(ids[keyPosition], length, keyPosition, pins);
      this.addLazyBindings(batch, bindingsFactory, variables, graphVariable, keyed, keyPosition, keys, encoded);
    } finally {
      pins.release();
    }
  }

  protected addLazyBindings(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    keyed: IKeyedBatch,
    keyPosition: TripleComponentRole,
    keys: RDF.Term[],
    encoded: boolean,
  ): void {
    // The arrays of batches are reused
    const ids = [ batch.subjects, batch.predicates, batch.objects ].map(array => array.slice(0, batch.length));
    const keyIds = ids[keyPosition];
    for (let i = 0; i < batch.length; i++) {
      keyed.items.push(() =>
        this.createLazyBindings(bindingsFactory, variables, graphVariable, keyPosition, keys, ids, i, encoded));
      keyed.keys.push(keys[i]);
      keyed.ids.push(keyIds[i]);
    }
  }

  /**
   * Create the bindings of a triple of which the term at the key position is known,
   * for documents of which all data can be read synchronously.
   */
  protected createLazyBindings(
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    keyPosition: TripleComponentRole,
    keys: RDF.Term[],
    ids: Float64Array[],
    index: number,
    encoded: boolean,
  ): RDF.Bindings {
    const entries: [RDF.Variable, RDF.Term][] = [];
    for (const [ position, variable ] of variables.entries()) {
      // A variable that repeats the subject is bound once
      if (variable && !(position === 2 && variable.equals(variables[0]))) {
        entries.push([
          variable,
          position === keyPosition ?
            keys[index] :
              (encoded ?
                this.synchronousEncodedTerm(ids[position][index], position) :
                this.synchronousTerm(ids[position][index], position)),
        ]);
      }
    }
    if (graphVariable) {
      entries.push([ graphVariable, this.defaultGraph ]);
    }
    return bindingsFactory.bindings(entries);
  }

  /**
   * Get the term of an id of a document of which all data can be read synchronously.
   */
  protected synchronousTerm(id: number, role: TripleComponentRole): RDF.Term {
    const cached = this.cachedTerm(id, role);
    if (cached) {
      return cached;
    }
    // Synchronous documents load synchronously
    runStepsSynchronously(loadSteps(this.dictionary.ensureId(id, role)));
    return this.term(id, role);
  }

  /**
   * Get the encoded term of an id of a document of which all data can be read synchronously.
   */
  protected synchronousEncodedTerm(id: number, role: TripleComponentRole): RDF.Term {
    const term = this.encodedTerm(id, role);
    if (term.termType === 'BlankNode' && !term.decoded) {
      term.decode();
    }
    return <RDF.Term> <unknown> term;
  }

  /**
   * Keep the triples of which the subject and object are equal, which is the case if they have the same shared id.
   */
  protected filterEqualSubjectObject(batch: ITripleIdBatch): ITripleIdBatch {
    const { subjects, predicates, objects } = batch;
    const numShared = this.dictionary.numShared;
    const filtered = createTripleIdBatch(batch.length);
    let length = 0;
    for (let i = 0; i < batch.length; i++) {
      if (subjects[i] === objects[i] && subjects[i] <= numShared) {
        filtered.subjects[length] = subjects[i];
        filtered.predicates[length] = predicates[i];
        filtered.objects[length] = objects[i];
        length++;
      }
    }
    filtered.length = length;
    return filtered;
  }

  protected createBindings(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    terms: (RDF.Term[] | undefined)[],
    graphVariable: RDF.Variable | undefined,
    keys: IKeyedBatch | undefined,
    keyPosition: TripleComponentRole,
  ): RDF.Bindings[] {
    const [ subjectVariable, predicateVariable, objectVariable ] = variables;
    const [ subjectTerms, predicateTerms, objectTerms ] = terms;
    // Positions of repeated variables, which must have equal terms, and are bound once
    const subjectObject = Boolean(subjectVariable?.equals(objectVariable));
    const subjectPredicate = Boolean(subjectVariable?.equals(predicateVariable));
    const predicateObject = !subjectPredicate && Boolean(predicateVariable?.equals(objectVariable));
    const bindings: RDF.Bindings[] = [];
    const keyTerms = terms[keyPosition];
    const keyIds = [ batch.subjects, batch.predicates, batch.objects ][keyPosition];
    for (let i = 0; i < batch.length; i++) {
      // Equal subjects and objects are already filtered by id
      if ((subjectPredicate && !subjectTerms![i].equals(predicateTerms![i])) ||
        (predicateObject && !predicateTerms![i].equals(objectTerms![i]))) {
        continue;
      }
      const entries: [RDF.Variable, RDF.Term][] = [];
      if (subjectVariable) {
        entries.push([ subjectVariable, subjectTerms![i] ]);
      }
      if (predicateVariable && !subjectPredicate) {
        entries.push([ predicateVariable, predicateTerms![i] ]);
      }
      if (objectVariable && !subjectObject && !predicateObject) {
        entries.push([ objectVariable, objectTerms![i] ]);
      }
      if (graphVariable) {
        entries.push([ graphVariable, this.defaultGraph ]);
      }
      const created = bindingsFactory.bindings(entries);
      bindings.push(created);
      if (keys) {
        keys.items.push(created);
        keys.keys.push(keyTerms![i]);
        keys.ids.push(keyIds[i]);
      }
    }
    return bindings;
  }

  // Hot loops are kept out of generators, which V8 optimizes less well
  protected createQuads(subjects: RDF.Term[], predicates: RDF.Term[], objects: RDF.Term[], length: number): RDF.Quad[] {
    const quads: RDF.Quad[] = [];
    for (let i = 0; i < length; i++) {
      quads.push(this.dataFactory.quad(
        <RDF.Quad_Subject> subjects[i],
        <RDF.Quad_Predicate> predicates[i],
        <RDF.Quad_Object> objects[i],
        this.defaultGraph,
      ));
    }
    return quads;
  }

  /**
   * The id of an encoded term in the given role of this document,
   * 0 if it does not occur in that role, or undefined if it must be looked up by its strings.
   */
  protected encodedId(term: EncodedTerm, role: TripleComponentRole): number | undefined {
    // Literals can have several strings
    return term.decoder.dictionary === this.dictionary && term.termType !== 'Literal' ? term.idFor(role) : undefined;
  }

  private get termTypeRanges(): Map<PfcSection, number[]> | undefined {
    return this.base ? this.base.termTypeRanges : this.termTypeRangesValue;
  }

  /**
   * Determine the ranges of ids of literals and blank nodes, as steps,
   * so that the term types of encoded terms are known without decoding them.
   * Dictionary sections are sorted, so all strings that start with `"` or `_:` are consecutive.
   * Callers check if the ranges are known already.
   */
  public* termTypeRangesSteps(): Steps<void> {
    // Views share the dictionary of their base
    if (this.base) {
      yield* this.base.termTypeRangesSteps();
      this.hasBlankNodes ??= this.base.hasBlankNodes;
      return;
    }
    const { shared, subjects, predicates, objects } = this.dictionary;
    const sections = [ shared, subjects, predicates, objects ];
    // ", #, _: and _;
    const keys = [[ 0x22 ], [ 0x23 ], [ 0x5F, 0x3A ], [ 0x5F, 0x3B ]].map(bytes => Uint8Array.from(bytes));
    const pins = new PinSet();
    try {
      const bounds = yield* allSteps(sections.flatMap(section => keys.map((key, i) => i === 0 ?
        // Literals start most sections
        section.lowerBoundNearStartSteps(key, pins) :
        section.lowerBoundSteps(key, pins))));
      this.termTypeRangesValue = new Map(sections.map((section, i) => [ section, bounds.slice(i * 4, (i * 4) + 4) ]));
      // Documents contain blank nodes if a section has strings from `_:` to `_;`
      this.hasBlankNodes ??= sections.some((section, i) => bounds[(i * 4) + 3] > bounds[(i * 4) + 2]);
    } finally {
      pins.release();
    }
  }

  /**
   * Start to determine the ranges of term types once, unless they are known.
   * Errors are passed on to the callers that await the returned promise, and a later call tries again.
   * @return A promise for when the ranges are known, if they must be loaded.
   */
  protected loadTermTypeRanges(): Promise<void> | undefined {
    if (this.termTypeRanges) {
      return undefined;
    }
    if (!this.termTypeRangesLoading) {
      const steps = this.termTypeRangesSteps();
      let step = steps.next();
      if (step.done) {
        return undefined;
      }
      const loading = (async() => {
        while (!step.done) {
          await step.value;
          step = steps.next();
        }
      })();
      this.termTypeRangesLoading = loading;
      loading.then(() => {
        this.termTypeRangesLoading = undefined;
      }, () => {
        this.termTypeRangesLoading = undefined;
      });
    }
    return this.termTypeRangesLoading;
  }

  /**
   * The term type of an id, of which the ranges of term types must be determined.
   */
  public termTypeOf(id: number, role: TripleComponentRole): 'NamedNode' | 'BlankNode' | 'Literal' {
    const [ section, localId ] = this.dictionary.section(id, role);
    const ranges = this.termTypeRanges!.get(section)!;
    if (localId >= ranges[0] && localId < ranges[1]) {
      return 'Literal';
    }
    return localId >= ranges[2] && localId < ranges[3] ? 'BlankNode' : 'NamedNode';
  }

  /**
   * The encoded term of an id, of which the ranges of term types must be determined unless its term is given.
   * @param id The id.
   * @param role The role of the id.
   * @param decoded The term of the id, if it is decoded already.
   */
  public encodedTerm(id: number, role: TripleComponentRole, decoded?: RDF.Term): EncodedTerm {
    const cache = this.encodedTermCache;
    if (!cache.keys) {
      cache.keys = cache.slots.map(slots => new Float64Array(slots).fill(-1));
      cache.terms = cache.slots.map(slots => Array.from({ length: slots }));
    }
    const keys = cache.keys[role];
    const slot = slotOf(id, keys);
    if (keys[slot] === id) {
      return cache.terms![role][slot]!;
    }
    const term = new EncodedTerm(this, role, id, decoded ?
      <EncodedTerm['termType']> decoded.termType :
      this.termTypeOf(id, role));
    decoded ??= this.cachedTerm(id, role);
    if (decoded) {
      term.setDecoded(decoded);
    }
    keys[slot] = id;
    cache.terms![role][slot] = term;
    return term;
  }

  /**
   * Get encoded terms for the given ids, of which blank nodes are decoded,
   * so that they can be distinguished from blank nodes of other sources.
   */
  public* resolveEncodedTerms(
    ids: ArrayLike<number>,
    length: number,
    role: TripleComponentRole,
    pins: PinSet,
  ): Steps<RDF.Term[]> {
    const loading = this.loadTermTypeRanges();
    if (loading) {
      // Finding the ranges takes several reads, so the first terms are decoded instead, which gives their term types
      if (length <= this.decodesWithoutRanges) {
        this.decodesWithoutRanges -= length;
        const decoded = yield* this.resolveTerms(ids, length, role, pins);
        return <RDF.Term[]> <unknown[]> decoded.map((term, i) => this.encodedTerm(ids[i], role, term));
      }
      yield loading;
    }
    const terms: EncodedTerm[] = [];
    let blankNodes: number[] | undefined;
    for (let i = 0; i < length; i++) {
      const term = this.encodedTerm(ids[i], role);
      if (term.termType === 'BlankNode' && !term.decoded) {
        (blankNodes ??= []).push(ids[i]);
      }
      terms.push(term);
    }
    if (blankNodes) {
      yield* loadSteps(this.dictionary.ensureIds(blankNodes, blankNodes.length, role, pins));
      for (const term of terms) {
        if (term.termType === 'BlankNode') {
          term.decode();
        }
      }
    }
    return <RDF.Term[]> <unknown[]> terms;
  }

  /**
   * If the given term is an encoded term of this document.
   */
  public isEncodedTerm(term: RDF.Term): boolean {
    return term instanceof EncodedTerm && term.decoder.dictionary === this.dictionary;
  }

  /**
   * Decode the given encoded terms of this document, loading their dictionary data.
   * Returns undefined if nothing had to be loaded.
   * Terms of documents that load data synchronously are decoded once their values are read.
   */
  public decodeTerms(terms: RDF.Term[]): Promise<void> | undefined {
    if (this.synchronous) {
      return undefined;
    }
    const pending: EncodedTerm[][] = [[], [], []];
    for (const term of terms) {
      if (term instanceof EncodedTerm && term.decoder.dictionary === this.dictionary && !term.decoded) {
        const decoded = this.cachedTerm(term.id, term.role);
        if (decoded) {
          term.setDecoded(decoded);
        } else {
          pending[term.role].push(term);
        }
      }
    }
    const pins = new PinSet();
    const loads: Promise<void>[] = [];
    for (const [ role, roleTerms ] of pending.entries()) {
      const loading = roleTerms.length > 0 ?
        this.dictionary.ensureIds(roleTerms.map(term => term.id), roleTerms.length, role, pins) :
        undefined;
      if (loading) {
        loads.push(loading);
      }
    }
    const decode = (): void => {
      try {
        for (const roleTerms of pending) {
          // Consecutive ids are decoded incrementally
          roleTerms.sort((left, right) => left.id - right.id);
          for (const term of roleTerms) {
            term.decode();
          }
        }
      } finally {
        pins.release();
      }
    };
    if (loads.length === 0) {
      decode();
      return undefined;
    }
    return Promise.all(loads).then(decode, (error: unknown) => {
      pins.release();
      throw error;
    });
  }

  /**
   * Get the terms for the given ids, loading dictionary data for ids that are not cached.
   */
  public* resolveTerms(
    ids: ArrayLike<number>,
    length: number,
    role: TripleComponentRole,
    pins: PinSet,
  ): Steps<RDF.Term[]> {
    if (this.dictionary.loadsSynchronously(role)) {
      return this.resolveTermsSynchronously(ids, length, role);
    }
    const terms: RDF.Term[] = [];
    const missing: number[] = [];
    this.collectCachedTerms(ids, length, role, terms, missing);
    if (missing.length > 0) {
      yield* loadSteps(this.dictionary.ensureIds(missing.map(i => ids[i]), missing.length, role, pins));
      this.fillTerms(ids, role, terms, missing);
    }
    return terms;
  }

  /**
   * Get the terms of ids like `resolveTerms`, of which the dictionary data loads synchronously.
   * Terms are decoded in the same pass as the cache is checked.
   */
  protected resolveTermsSynchronously(ids: ArrayLike<number>, length: number, role: TripleComponentRole): RDF.Term[] {
    const terms: RDF.Term[] = [];
    // Consecutive ids are often equal, such as the subject of the triples of a subject
    let previousId = -1;
    let previous: RDF.Term | undefined;
    for (let i = 0; i < length; i++) {
      const id = ids[i];
      if (id !== previousId) {
        previous = this.cachedTerm(id, role) ?? this.term(id, role);
        previousId = id;
      }
      terms.push(previous!);
    }
    return terms;
  }

  protected collectCachedTerms(
    ids: ArrayLike<number>,
    length: number,
    role: TripleComponentRole,
    terms: RDF.Term[],
    missing: number[],
  ): void {
    for (let i = 0; i < length; i++) {
      const term = this.cachedTerm(ids[i], role);
      if (!term) {
        missing.push(i);
      }
      terms.push(term!);
    }
  }

  protected fillTerms(ids: ArrayLike<number>, role: TripleComponentRole, terms: RDF.Term[], missing: number[]): void {
    for (const i of missing) {
      terms[i] = this.term(ids[i], role);
    }
  }

  /**
   * Get the term for an id from the cache, if present.
   */
  protected cachedTerm(id: number, role: TripleComponentRole): RDF.Term | undefined {
    if (role === TripleComponentRole.predicate) {
      return this.predicateTerms[id];
    }
    if (role === TripleComponentRole.subject) {
      const slot = slotOf(id, this.subjectTermKeys);
      return this.subjectTermKeys[slot] === id ? this.subjectTerms[slot] : undefined;
    }
    const slot = slotOf(id, this.objectTermKeys);
    return this.objectTermKeys[slot] === id ? this.objectTerms[slot] : undefined;
  }

  /**
   * Get the term of an id, of which the dictionary data must be loaded.
   */
  public term(id: number, role: TripleComponentRole): RDF.Term {
    const term = this.converter.stringToTerm(this.dictionary.idToString(id, role));
    if (role === TripleComponentRole.predicate) {
      this.predicateTerms[id] = term;
    } else if (role === TripleComponentRole.subject) {
      const slot = slotOf(id, this.subjectTermKeys);
      this.subjectTermKeys[slot] = id;
      this.subjectTerms[slot] = term;
    } else {
      const slot = slotOf(id, this.objectTermKeys);
      this.objectTermKeys[slot] = id;
      this.objectTerms[slot] = term;
    }
    return term;
  }

  /**
   * Match quads, as an RDF/JS source.
   * Variables and undefined terms are wildcards.
   */
  public match(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
    options: IMatchOptions = {},
  ): AsyncIterator<RDF.Quad> {
    return new StepsIterator(this.matchSteps(subject, predicate, object, graph, options));
  }

  /**
   * Match quads like `match`, produced in arrays, which is slightly faster.
   */
  public matchQuadBatches(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
    options: IMatchOptions = {},
  ): AsyncGenerator<RDF.Quad[]> {
    return HdtDocument.batches(this.matchSteps(subject, predicate, object, graph, options));
  }

  /**
   * Match quads like `match`, as steps that only yield promises when data must be loaded.
   */
  public matchSteps(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
    options: IMatchOptions = {},
  ): ItemSteps<RDF.Quad> {
    if (!matchesDefaultGraph(graph)) {
      return noSteps();
    }
    const repeated = HdtDocument.hasRepeatedVariables(subject, predicate, object);
    return this.searchItemsSteps(subject, predicate, object, options, repeated, this
      .quadsMaterializer(subject, predicate, object, repeated));
  }

  /**
   * If bindings of a pattern have encoded terms.
   * Not if a variable is both the predicate and another term, which are compared by value.
   */
  protected static encodesTerms(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    options: IMatchBindingsOptions | undefined,
  ): boolean {
    return Boolean(options?.encodedTerms) && !(predicate?.termType === 'Variable' &&
      (predicate.equals(subject) || predicate.equals(object)));
  }

  /**
   * Match bindings for the variables in the given pattern, as an extended RDF/JS source for Comunica.
   * Undefined and null terms are wildcards that are not bound, and a graph variable is bound to the default graph.
   * Bindings are only produced in a term order if all terms are given, without an offset or limit.
   */
  public matchBindings(
    bindingsFactory: RDF.BindingsFactory,
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
    options: IMatchBindingsOptions = {},
  ): AsyncIterator<RDF.Bindings> {
    // Offsets and limits are applied in the order of the index, which can skip over triples without reading them
    const encoded = HdtDocument.encodesTerms(subject, predicate, object, options);
    if (subject && predicate && object && graph && !sliced(options) && !encoded) {
      const ordered = this
        .orderedBindingsSteps(bindingsFactory, subject, predicate, object, graph, options.unusedVariables);
      if (ordered) {
        return new KeyedStepsIterator(ordered.steps, ordered.order, ordered.search);
      }
    }
    if (subject && predicate && object && graph && !sliced(options) && encoded &&
      this.bindingsOrder(subject, predicate, object, graph, options.unusedVariables) === 'subject' &&
      this.hasIdOrder()) {
      const search = this.subjectIdOrderedSearch(
        bindingsFactory,
        <RDF.Variable> subject,
        predicate,
        object,
        graph,
        options.unusedVariables,
      );
      return new KeyedStepsIterator(search.steps(), 'subject', search, this.subjectIdOrder);
    }
    return new StepsIterator(this.bindingsSteps(bindingsFactory, subject, predicate, object, graph, options));
  }

  /**
   * Match bindings like `matchBindings`, produced in arrays and not in a term order, which is slightly faster.
   */
  public matchBindingBatches(
    bindingsFactory: RDF.BindingsFactory,
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
    options: IMatchBindingsOptions = {},
  ): AsyncGenerator<RDF.Bindings[]> {
    return HdtDocument.batches(this.bindingsSteps(bindingsFactory, subject, predicate, object, graph, options));
  }

  /**
   * Returns the batch of bindings matching the given quad patterns.
   * @param bindingsFactory The factory to create bindings with.
   * @param patterns The subject, predicate, object and graph of each pattern.
   * @param options Options for all patterns.
   */
  public getBindingsBatch(
    bindingsFactory: RDF.BindingsFactory,
    patterns: RDF.Term[][],
    options: IMatchBindingsOptions = {},
  ): RDF.Bindings[][] | Promise<RDF.Bindings[][]> {
    const results: RDF.Bindings[][] = [];
    const steps: ItemSteps<RDF.Bindings>[] = [];
    let pending: number[] = [];
    let loads: Promise<void>[] = [];
    const advance = (i: number): void => {
      for (let step = steps[i].next(); !step.done; step = steps[i].next()) {
        if (step.value instanceof Promise) {
          pending.push(i);
          loads.push(step.value);
          return;
        }
        for (const item of step.value) {
          results[i].push(item);
        }
      }
    };
    // Lets unfinished steps release their pins
    const stop = (): void => {
      for (const generator of steps) {
        generator.return();
      }
    };
    try {
      for (const [ subject, predicate, object, graph ] of patterns) {
        const i = results.length;
        if (this.getBindings) {
          results.push(this.getBindings(bindingsFactory, subject, predicate, object, graph, options));
          continue;
        }
        results.push([]);
        steps[i] = this.bindingsSteps(bindingsFactory, subject, predicate, object, graph, options);
        advance(i);
      }
    } catch (error: unknown) {
      stop();
      throw error;
    }
    if (pending.length === 0) {
      return results;
    }
    return (async() => {
      try {
        while (pending.length > 0) {
          await Promise.all(loads);
          const waiting = pending;
          pending = [];
          loads = [];
          for (const i of waiting) {
            advance(i);
          }
        }
        return results;
      } catch (error: unknown) {
        stop();
        throw error;
      }
    })();
  }

  /**
   * Bindings of a pattern in the term order of one of its components,
   * if this document orders bindings, and can do so for the pattern.
   */
  public orderedBindingsSteps(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    unused?: RDF.Variable[],
  ): IOrderedBindingsSteps | undefined {
    switch (this.bindingsOrder(subject, predicate, object, graph, unused)) {
      case 'subject': {
        const search = this
          .subjectOrderedSearch(bindingsFactory, <RDF.Variable> subject, predicate, object, graph, unused);
        return { steps: search.steps(), order: 'subject', search };
      }
      case 'predicate': {
        const steps = this
          .predicateOrderedSteps(bindingsFactory, subject, <RDF.Variable> predicate, object, graph, unused);
        return { steps: termOrderSteps(steps), order: 'predicate' };
      }
      default:
        return undefined;
    }
  }

  /**
   * The component in whose term order bindings of the given pattern are produced, if any.
   */
  public bindingsOrder(
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    unused?: RDF.Variable[],
  ): 'subject' | 'predicate' | undefined {
    if (this.orderedBindings && matchesDefaultGraph(graph) &&
      !(graph.termType === 'Variable' && [ subject, predicate, object ].some(term => term.equals(graph)))) {
      // Bindings are not ordered on a variable that is not bound
      const [ boundSubject, boundPredicate ] = boundVariables([ subject, predicate, object ], unused);
      // The object index orders the triples of an object on predicate first
      if (boundSubject && !(predicate.termType === 'Variable' && object.termType !== 'Variable')) {
        return 'subject';
      }
      // Literals may have multiple ids, of which the triples are produced one after the other
      if (boundPredicate && subject.termType !== 'Variable' && subject.termType !== 'Literal' &&
        object.termType !== 'Literal') {
        return 'predicate';
      }
    }
    return undefined;
  }

  /**
   * Bindings of a pattern with a bound subject and variable predicate, of which the predicates are the keys.
   */
  protected* predicateOrderedSteps(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Variable,
    object: RDF.Term,
    graph: RDF.Term,
    unused?: RDF.Variable[],
  ): KeyedSteps {
    const variables = boundVariables([ subject, predicate, object ], unused);
    const graphVariable = graph.termType === 'Variable' ? graph : undefined;
    const options = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: this.batchSize };
    const pins = new PinSet();
    let patterns: [number, number, number][];
    try {
      patterns = yield* this.toIdPatternsSteps(subject, predicate, object, pins);
    } finally {
      pins.release();
    }
    for (const [ s, p, o ] of patterns) {
      for (const step of this.searcher.searchSteps(s, p, o, options)) {
        if (step instanceof Promise) {
          yield step;
          continue;
        }
        const keyed = createKeyedBatch();
        yield* this.materializeKeyedSteps(
          step,
          bindingsFactory,
          variables,
          graphVariable,
          keyed,
          TripleComponentRole.predicate,
        );
        if (keyed.items.length > 0) {
          yield keyed;
        }
      }
    }
  }

  /**
   * Search bindings of a pattern with a variable subject, in the term order of their subjects.
   */
  protected subjectOrderedSearch(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Variable,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    unused?: RDF.Variable[],
  ): SubjectOrderedSearch {
    const variables = boundVariables([ subject, predicate, object ], unused);
    const graphVariable = graph.termType === 'Variable' ? graph : undefined;
    const options = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: this.batchSize };
    return new SubjectOrderedSearch(
      () => this.subjectRunsSteps(predicate, object),
      (run, from) => this.subjectRunSteps(run, from, bindingsFactory, variables, graphVariable, options),
      (group, target, pins) => this.subjectLowerBoundSteps(group, target, pins),
      this.batchSize,
      INITIAL_BATCH_SIZE,
    );
  }

  /**
   * The order of subjects by id.
   */
  public get subjectIdOrder(): IIdOrder {
    this.subjectIdOrderValue ??= {
      // Views of a document share its dictionary, and so its ids
      scope: this.dictionary,
      compare: (left, right) => this.subjectIdOf(left) - this.subjectIdOf(right),
      idOf: term => (term instanceof EncodedTerm ? this.encodedId(term, TripleComponentRole.subject) : undefined),
    };
    return this.subjectIdOrderValue;
  }

  private subjectIdOrderValue: IIdOrder | undefined;

  /**
   * The subject id of a term in a stream in the subject id order.
   */
  protected subjectIdOf(term: RDF.Term): number {
    const id = this.subjectIdOrder.idOf(term);
    if (id === undefined) {
      throw new Error(`The term ${term.value} is not ordered by subject id`);
    }
    return id;
  }

  /**
   * If subjects can be ordered by id.
   */
  public hasIdOrder(): boolean {
    if (this.base) {
      return this.base.hasIdOrder();
    }
    if (!this.termTypeRanges && this.synchronous) {
      runStepsSynchronously(this.termTypeRangesSteps());
    }
    if (!this.termTypeRanges) {
      return false;
    }
    return [ this.dictionary.shared, this.dictionary.subjects ].every((section) => {
      const ranges = this.termTypeRanges!.get(section)!;
      return ranges[1] <= ranges[0];
    });
  }

  /**
   * Search bindings of a pattern with a variable subject, in the order of the ids of their subjects,
   * with encoded terms.
   */
  protected subjectIdOrderedSearch(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Variable,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    unused?: RDF.Variable[],
  ): SubjectIdOrderedSearch {
    const variables = boundVariables([ subject, predicate, object ], unused);
    const graphVariable = graph.termType === 'Variable' ? graph : undefined;
    const options = { offset: 0, limit: Number.POSITIVE_INFINITY, batchSize: this.batchSize };
    const numSubjects = this.dictionary.numShared + this.dictionary.subjects.numStrings;
    const group: ISubjectGroup = {
      termType: 'NamedNode',
      section: this.dictionary.subjects,
      offset: 0,
      ranges: [[ 1, numSubjects + 1 ]],
    };
    return new SubjectIdOrderedSearch(
      () => this.subjectIdRunsSteps(predicate, object, group),
      (run, from) => this.subjectIdRangeSteps(run, from, bindingsFactory, variables, graphVariable, options),
      this.subjectIdOrder.idOf,
      this.batchSize,
      INITIAL_BATCH_SIZE,
    );
  }

  /**
   * The runs of subject ids of a pattern with a variable subject, one per id pattern.
   */
  protected* subjectIdRunsSteps(predicate: RDF.Term, object: RDF.Term, group: ISubjectGroup): Steps<ISubjectRun[]> {
    const pins = new PinSet();
    try {
      const patterns = yield* this.toIdPatternsSteps(undefined, predicate, object, pins);
      return patterns.map(([ , p, o ]) => ({
        group,
        predicate: p,
        object: o,
        memo: { positions: new Map<number, number>() },
        sizer: { size: INITIAL_BATCH_SIZE },
      }));
    } finally {
      pins.release();
    }
  }

  /**
   * The bindings of a run of subject ids, from the given subject id onwards, with encoded terms.
   */
  protected* subjectIdRangeSteps(
    run: ISubjectRun,
    from: number,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    options: ISearchOptions,
  ): KeyedSteps {
    const [ rangeFrom, rangeTo ] = run.group.ranges[0];
    const runOptions = { ...options, sizer: run.sizer };
    for (const step of this.searcher.searchSubjectRangeSteps(
      run.predicate,
      run.object,
      Math.max(rangeFrom, from),
      rangeTo,
      runOptions,
      run.memo,
    )) {
      if (step instanceof Promise) {
        yield step;
        continue;
      }
      const keyed = createKeyedBatch();
      yield* this.materializeKeyedSteps(
        step,
        bindingsFactory,
        variables,
        graphVariable,
        keyed,
        TripleComponentRole.subject,
        true,
      );
      if (keyed.items.length > 0) {
        yield keyed;
      }
    }
  }

  /**
   * Determine the runs of subjects to merge for a pattern with a variable subject.
   */
  protected* subjectRunsSteps(predicate: RDF.Term, object: RDF.Term): Steps<ISubjectRun[]> {
    const pins = new PinSet();
    try {
      const [ patterns, groups ] = yield* allSteps<[number, number, number][] | ISubjectGroup[]>([
        this.toIdPatternsSteps(undefined, predicate, object, pins),
        this.subjectGroupsSteps(pins),
      ]);
      const runs: ISubjectRun[] = [];
      for (const [ , p, o ] of <[number, number, number][]> patterns) {
        const memo = { positions: new Map<number, number>() };
        for (const group of <ISubjectGroup[]> groups) {
          // Merge joins often skip ahead, after which only few bindings may be needed
          runs.push({ group, predicate: p, object: o, memo, sizer: { size: INITIAL_BATCH_SIZE }});
        }
      }
      return runs;
    } finally {
      pins.release();
    }
  }

  /**
   * Determine the groups of subjects whose ids follow the term order, which are cached.
   */
  protected* subjectGroupsSteps(pins: PinSet): Steps<ISubjectGroup[]> {
    if (this.base) {
      return yield* this.base.subjectGroupsSteps(pins);
    }
    if (this.subjectGroups) {
      return this.subjectGroups;
    }
    const sections: [ PfcSection, number ][] = [
      [ this.dictionary.shared, 0 ],
      [ this.dictionary.subjects, this.dictionary.numShared ],
    ];
    // Literals, blank nodes, and IRIs are the strings that start with ", with _:, and with anything else
    const encoder = new TextEncoder();
    const bounds = yield* allSteps(sections.flatMap(([ section ]) => [ '"', '#', '_:', '_;' ]
      .map(prefix => section.lowerBoundSteps(encoder.encode(prefix), pins))));
    const groups: ISubjectGroup[] = [];
    for (const [ i, [ section, offset ]] of sections.entries()) {
      const [ literalFrom, literalTo, blankFrom, blankTo ] = bounds.slice(i * 4, (i * 4) + 4);
      const ranges = (termType: ISubjectGroup['termType'], local: [ number, number ][]): void => {
        const nonEmpty = local.filter(([ from, to ]) => from < to);
        if (nonEmpty.length > 0) {
          const global = nonEmpty.map(([ from, to ]): [ number, number ] => [ from + offset, to + offset ]);
          groups.push({ termType, section, offset, ranges: global });
        }
      };
      ranges('BlankNode', [[ blankFrom, blankTo ]]);
      ranges('NamedNode', [[ 1, literalFrom ], [ literalTo, blankFrom ], [ blankTo, section.numStrings + 1 ]]);
      ranges('Literal', [[ literalFrom, literalTo ]]);
    }
    this.subjectGroups = groups;
    return groups;
  }

  /**
   * The bindings of a run of subjects, from the given subject id onwards.
   */
  protected subjectRunSteps(
    run: ISubjectRun,
    from: number,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    options: ISearchOptions,
  ): KeyedSteps {
    const steps = this.subjectRangesSteps(run, from, bindingsFactory, variables, graphVariable, options);
    // The strings of literals do not sort as their terms, so they are sorted entirely
    return run.group.termType === 'Literal' ? steps : termOrderSteps(steps);
  }

  /**
   * The bindings of a run of subjects, from the given subject id onwards, in the order of their ids.
   * Literals are sorted.
   */
  protected* subjectRangesSteps(
    run: ISubjectRun,
    from: number,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    graphVariable: RDF.Variable | undefined,
    options: ISearchOptions,
  ): KeyedSteps {
    const { group, predicate, object, memo } = run;
    const runOptions = { ...options, sizer: run.sizer };
    const sorted = group.termType !== 'Literal';
    const all = createKeyedBatch();
    for (const [ rangeFrom, rangeTo ] of group.ranges) {
      if (rangeTo <= from) {
        continue;
      }
      for (const step of this.searcher
        .searchSubjectRangeSteps(predicate, object, Math.max(rangeFrom, from), rangeTo, runOptions, memo)) {
        if (step instanceof Promise) {
          yield step;
          continue;
        }
        // Literals are collected to be sorted
        const keyed = sorted ? createKeyedBatch() : all;
        yield* this.materializeKeyedSteps(
          step,
          bindingsFactory,
          variables,
          graphVariable,
          keyed,
          TripleComponentRole.subject,
        );
        if (sorted && keyed.items.length > 0) {
          yield keyed;
        }
      }
    }
    if (!sorted && all.items.length > 0) {
      const batch = createKeyedBatch();
      appendSorted(batch, all);
      yield batch;
    }
  }

  /**
   * The first subject id of a group that is not before the given term.
   */
  protected* subjectLowerBoundSteps(group: ISubjectGroup, target: RDF.Term, pins: PinSet): Steps<number> {
    // Strings that come after the target in the term order can come before it in the order of UTF-8 bytes,
    // if they differ at a code unit from U+D800, so the target is cut off before the first one
    const high = target.value.search(HIGH_CODE_UNIT);
    const cut = high < 0 ? target.value : target.value.slice(0, high);
    const value = target.termType === 'BlankNode' ? `_:${cut}` : cut;
    const local = yield* group.section.lowerBoundSteps(ENCODER.encode(value), pins);
    return local + group.offset;
  }

  /**
   * Count the quads matching the given pattern, which is an estimate for some patterns,
   * as `countQuadsCardinality` tells.
   * Variables and undefined terms are wildcards.
   */
  public async countQuads(
    subject?: RDF.Term,
    predicate?: RDF.Term,
    object?: RDF.Term,
    graph?: RDF.Term,
  ): Promise<number> {
    return (await this.countQuadsCardinality(subject, predicate, object, graph)).value;
  }

  /**
   * Count the nodes in the given graph, which are all terms that are subjects or objects.
   */
  public countNodes(graph: RDF.Term): number {
    if (!matchesDefaultGraph(graph)) {
      return 0;
    }
    return this.dictionary.numShared + this.dictionary.subjects.numStrings + this.dictionary.objects.numStrings;
  }

  /**
   * Produce the nodes in the given graph, which are all terms that are subjects or objects,
   * together with their graph.
   */
  public matchNodes(graph: RDF.Term): AsyncIterator<[RDF.Term, RDF.Term]> {
    if (!matchesDefaultGraph(graph)) {
      return new StepsIterator<[RDF.Term, RDF.Term]>(noSteps());
    }
    const { numShared, numSubjects, numObjects } = this.dictionary;
    return new StepsIterator(this.termsSteps([
      [ 1, numSubjects, TripleComponentRole.subject ],
      [ numShared + 1, numObjects, TripleComponentRole.object ],
    ], term => <[RDF.Term, RDF.Term]> [ this.defaultGraph, term ]));
  }

  /**
   * Produce the distinct terms of ranges of ids, as steps.
   * @param ranges First id (inclusive), last id (inclusive), and role.
   * @param map Mapper of terms to items.
   */
  public* termsSteps<T>(ranges: [number, number, TripleComponentRole][], map: (term: RDF.Term) => T): ItemSteps<T> {
    const ids = new Float64Array(this.batchSize);
    for (const [ first, last, role ] of ranges) {
      // Equal literals can have different ids, such as "a" and "a"^^xsd:string, or "a"@en and "a"@EN.
      // Since those are adjacent, they are deduplicated within groups of literals with a common prefix.
      let groupValue: string | undefined;
      let group: RDF.Term[] = [];
      for (let start = first; start <= last; start += this.batchSize) {
        const count = Math.min(this.batchSize, last - start + 1);
        for (let i = 0; i < count; i++) {
          ids[i] = start + i;
        }
        const pins = new PinSet();
        try {
          const terms = yield* this.resolveTerms(ids, count, role, pins);
          const items: T[] = [];
          for (const term of terms) {
            if (term.termType === 'Literal') {
              if (groupValue !== undefined && (term.value === groupValue || term.value.startsWith(`${groupValue}"`))) {
                if (group.some(other => other.equals(term))) {
                  continue;
                }
                group.push(term);
              } else {
                groupValue = term.value;
                group = [ term ];
              }
            }
            items.push(map(term));
          }
          yield items;
        } finally {
          pins.release();
        }
      }
    }
  }

  /**
   * Equal literals can have different ids, such as "a" and "a"^^xsd:string, or "a"@en and "a"@EN.
   * Since their strings have a common prefix, their ids are adjacent.
   * @param id An object id.
   * @param term The term of the id.
   * @param pins Pins for loaded data.
   * @return The smallest object id of an equal literal, or 0 if there are no equal literals with other ids.
   */
  public* equalLiteralSteps(id: number, term: RDF.Term, pins: PinSet): Steps<number> {
    if (term.termType !== 'Literal') {
      return 0;
    }
    const prefix = `"${term.value}"`;
    let smallest = 0;
    for (let other = id - 1; other > 0; other--) {
      const value = yield* this.objectStringSteps(other, pins);
      if (!value.startsWith(prefix)) {
        break;
      }
      if (this.converter.stringToTerm(value).equals(term)) {
        smallest = other;
      }
    }
    if (smallest > 0) {
      return smallest;
    }
    for (let other = id + 1; other <= this.dictionary.numObjects; other++) {
      const value = yield* this.objectStringSteps(other, pins);
      if (!value.startsWith(prefix)) {
        break;
      }
      if (this.converter.stringToTerm(value).equals(term)) {
        return id;
      }
    }
    return 0;
  }

  protected* objectStringSteps(id: number, pins: PinSet): Steps<string> {
    const loading = this.dictionary.ensureIds([ id ], 1, TripleComponentRole.object, pins);
    if (loading) {
      yield loading;
    }
    return this.dictionary.idToString(id, TripleComponentRole.object);
  }

  /**
   * Check if any subject or object is a blank node, which can only be determined synchronously.
   */
  protected containsBlankNodes(): boolean {
    const pins = new PinSet();
    try {
      return [ this.dictionary.shared, this.dictionary.subjects, this.dictionary.objects ]
        .some(section => runStepsSynchronously(section.hasPrefixSteps('_:', pins)));
    } finally {
      pins.release();
    }
  }

  /**
   * Close the underlying sources, including those of rank directories.
   */
  public async close(): Promise<void> {
    await this.indexStored();
    this.cache.clear();
    await this.source.close();
    await this.indexSource?.close();
    await this.ranks?.close();
    await this.indexRanks?.close();
  }

  /**
   * Convert a pattern of terms into patterns of ids, of which there can be multiple
   * if a term has multiple representations in the dictionary.
   */
  protected async toIdPatterns(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
  ): Promise<[number, number, number][]> {
    const pins = new PinSet();
    try {
      return await runSteps(this.toIdPatternsSteps(subject, predicate, object, pins));
    } finally {
      pins.release();
    }
  }

  public* toIdPatternsSteps(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    pins: PinSet,
  ): Steps<[number, number, number][]> {
    // Joins look up the same IRIs many times, which is faster without starting steps
    const knownSubjects = this.knownIds(subject, TripleComponentRole.subject);
    const knownPredicates = this.knownIds(predicate, TripleComponentRole.predicate);
    const knownObjects = this.knownIds(object, TripleComponentRole.object);
    if (knownSubjects !== null && knownPredicates !== null && knownObjects !== null) {
      return HdtDocument.idPatterns(knownSubjects, knownPredicates, knownObjects);
    }
    // Terms are looked up together, so that their data is loaded in parallel,
    // together with the index if the pattern needs it
    const unbound = (term: RDF.Term | null | undefined): boolean => !term || term.termType === 'Variable';
    const steps: Steps<number[] | undefined>[] = [
      this.termToIdsSteps(subject, TripleComponentRole.subject, pins),
      this.termToIdsSteps(predicate, TripleComponentRole.predicate, pins),
      this.termToIdsSteps(object, TripleComponentRole.object, pins),
    ];
    if (!this.synchronous && unbound(subject) && !(unbound(predicate) && unbound(object))) {
      steps.push((function* (document: HdtDocument): Steps<undefined> {
        yield* document.indexSteps();
      })(this));
    }
    const ids = yield* allSteps(steps);
    return HdtDocument.idPatterns(ids[0], ids[1], ids[2]);
  }

  /**
   * The ids of a term that are known without looking it up:
   * undefined for a wildcard, the ids of an IRI that the dictionary cached, or null if it must be looked up.
   */
  protected knownIds(term: RDF.Term | null | undefined, role: TripleComponentRole): number[] | undefined | null {
    if (!term || term.termType === 'Variable' || term.termType === 'DefaultGraph') {
      return undefined;
    }
    if (term instanceof EncodedTerm) {
      const id = this.encodedId(term, role);
      return id === undefined ? null : (id > 0 ? [ id ] : []);
    }
    if (term.termType !== 'NamedNode') {
      return null;
    }
    const recentTerms = this.recentTerms[role];
    for (let i = 0; i < RECENT_TERMS; i++) {
      if (recentTerms[i] === term) {
        return this.recentIds[role][i];
      }
    }
    const id = this.dictionary.cachedId(term.value, role);
    if (id === undefined) {
      return null;
    }
    const ids = id > 0 ? [ id ] : [];
    const slot = this.recentNext[role];
    recentTerms[slot] = term;
    this.recentIds[role][slot] = ids;
    this.recentNext[role] = (slot + 1) % RECENT_TERMS;
    return ids;
  }

  /**
   * The patterns of ids of all combinations of the given ids, where undefined is a wildcard.
   */
  protected static idPatterns(
    subjectIds: number[] | undefined,
    predicateIds: number[] | undefined,
    objectIds: number[] | undefined,
  ): [number, number, number][] {
    const subjects = subjectIds ?? [ 0 ];
    const predicates = predicateIds ?? [ 0 ];
    const objects = objectIds ?? [ 0 ];
    const patterns: [number, number, number][] = [];
    for (const s of subjects) {
      for (const p of predicates) {
        for (const o of objects) {
          patterns.push([ s, p, o ]);
        }
      }
    }
    return patterns;
  }

  protected static hasRepeatedVariables(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
  ): boolean {
    // Without allocating, as this is checked for every lookup
    return HdtDocument.sameVariable(subject, predicate) || HdtDocument.sameVariable(subject, object) ||
      HdtDocument.sameVariable(predicate, object);
  }

  protected static sameVariable(a: RDF.Term | null | undefined, b: RDF.Term | null | undefined): boolean {
    return a?.termType === 'Variable' && b?.termType === 'Variable' && a.value === b.value;
  }

  protected static matchesRepeatedVariables(
    quad: RDF.Quad,
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
  ): boolean {
    const same = (a?: RDF.Term | null, b?: RDF.Term | null): boolean => Boolean(a?.equals(b));
    return (!same(subject, predicate) || quad.subject.equals(quad.predicate)) &&
      (!same(subject, object) || quad.subject.equals(quad.object)) &&
      (!same(predicate, object) || quad.predicate.equals(quad.object));
  }
}

/**
 * A function that loads a rank directory once it is first needed.
 * @param source The source of the directory, which may not exist.
 * @param warn Reports that the ranks file is invalid.
 * @param name The name of the ranks file in warnings.
 */
function rankDirectoryLoader(
  source: IByteSource | false | undefined,
  warn: UnusedFileReporter,
  name: string,
): () => Promise<Map<number, IRankDirectoryEntry> | undefined> {
  return async() => source ? (await loadRanksFile(source, warn, name))?.directories : undefined;
}

/**
 * The ranges that opening reads, of which bitmap data is marked, followed by the CRCs of the bitmaps,
 * which are read when opening if they are loaded in pages.
 */
function recordedOpenRanges(ranges: number[], bitmaps: IBitmap[]): IOpenRange[] {
  const openRanges: IOpenRange[] = [];
  for (let i = 0; i < ranges.length; i += 2) {
    const [ start, end ] = [ ranges[i], ranges[i + 1] ];
    const bitmap = bitmaps.find(({ location }) => location &&
      start >= location.dataOffset && end <= location.dataOffset + location.dataLength + 4);
    openRanges.push({ start, end, ...bitmap ? { bitmap: bitmap.location!.offset } : {}});
  }
  for (const { location } of bitmaps) {
    const end = location!.dataOffset + location!.dataLength;
    openRanges.push({ start: end, end: end + 4 });
  }
  return openRanges;
}

const ranksFiles = new WeakMap<IByteSource, Promise<IRanksFile | undefined>>();

/**
 * Load a ranks file once, which may not exist, and of which an invalid one is not used.
 * @param source The source of the ranks file.
 * @param warn Reports that the ranks file is invalid.
 * @param name The name of the ranks file in warnings.
 */
function loadRanksFile(source: IByteSource, warn: UnusedFileReporter, name: string):
Promise<IRanksFile | undefined> {
  let loading = ranksFiles.get(source);
  if (!loading) {
    loading = (async() => {
      let bytes: Uint8Array;
      try {
        bytes = await source.read(0, await source.getSize());
      } catch (error: unknown) {
        if (error instanceof OptionalSourceMissingError) {
          return;
        }
        throw error;
      }
      try {
        return parseRanksFile(bytes);
      } catch (error: unknown) {
        warn(name, error);
      }
    })();
    ranksFiles.set(source, loading);
  }
  return loading;
}

/**
 * Load a counts file, of which a missing, unreadable, or invalid one is not used.
 * @param source The source of the counts file.
 * @param warn Reports that the counts file can not be read or is invalid.
 */
async function loadCountsFile(source: IByteSource, warn: UnusedFileReporter):
Promise<ICountsFile | undefined> {
  let bytes: Uint8Array;
  try {
    bytes = await source.read(0, await source.getSize());
  } catch (error: unknown) {
    if (!(error instanceof OptionalSourceMissingError)) {
      warn('The counts file', error, true);
    }
    return;
  }
  try {
    return parseCountsFile(bytes);
  } catch (error: unknown) {
    warn('The counts file', error);
  }
}

/**
 * Reports that an optional file is not used.
 * @param file The name of the file, such as `The index`.
 * @param error The error of reading or parsing the file.
 * @param unreadable If the file could not be read, rather than being invalid.
 */
type UnusedFileReporter = (file: string, error: unknown, unreadable?: boolean) => void;

/**
 * The function that reports optional files that are not used to `onWarning`, or throws without it.
 * @param options The options of opening a document.
 * @param location The location of the HDT file, which is prefixed to messages.
 */
function unusedFileReporter(options: IHdtDocumentOptions, location?: string): UnusedFileReporter {
  const prefix = location === undefined ? '' : `${location}: `;
  return (file, error, unreadable = false) => {
    const problem = `${prefix}${file} ${unreadable ? 'can not be read' : 'is invalid'}`;
    const reason = (<Error>error).message;
    if (!options.onWarning) {
      const message = `${problem} (${reason}); pass onWarning to continue without it`;
      throw unreadable ? new Error(message, { cause: error }) : new HdtFormatError(message, { cause: error });
    }
    options.onWarning(`${problem}, so it is not used (${reason})`);
  };
}

/**
 * The ids of the strings of a dictionary section, for which it is read completely.
 */
async function readStringIds(section: PfcSection): Promise<Map<string, number>> {
  const pins = new PinSet();
  try {
    await section.ensureBlocks(Array.from({ length: section.numBlocks }, (value, block) => block), pins);
    const ids = new Map<string, number>();
    for (let id = 1; id <= section.numStrings; id++) {
      ids.set(section.extract(id), id);
    }
    return ids;
  } finally {
    pins.release();
  }
}

/**
 * The rank directory entry of a bitmap that was read from the given source.
 */
async function rankDirectoryEntry(source: IByteSource, bitmap: IBitmap): Promise<IRankDirectoryEntry> {
  const location = bitmap.location!;
  return {
    offset: location.offset,
    bits: bitmap.bits,
    crc: await readCrc(source, location),
    superRanks: bitmap.superRanks,
  };
}

/**
 * The interned encoded terms of a document per role, allocated on first use.
 */
interface IEncodedTermCache {
  slots: number[];
  keys?: Float64Array[];
  terms?: (EncodedTerm | undefined)[][];
}

/**
 * The large regions of documents of a source, which are mostly read at random,
 * for which large pages read much more than needed.
 * @param source The source.
 * @param options The options of the document.
 */
function largeRegionsOf(source: IByteSource, options: IHdtDocumentOptions): typeof LARGE_REGIONS | undefined {
  return options.pageSize === undefined && options.dictionaryPageSize === undefined &&
    (source.preferredPageSize ?? 16_384) > LARGE_REGIONS.pageSize ?
    LARGE_REGIONS :
    undefined;
}

/**
 * The number of slots of a cache of terms of the given number of ids, which is a power of two.
 */
function cacheSlots(ids: number): number {
  return Math.min(TERM_CACHE_SIZE, 2 ** Math.ceil(Math.log2(ids + 1)));
}

/**
 * The slot of an id in a cache of terms, of which the number of slots is a power of two.
 */
function slotOf(id: number, keys: Float64Array): number {
  // Ids are below 2^53, of which the low 32 bits are kept by bitwise operations
  return id & (keys.length - 1);
}

/**
 * A source of a local file if it exists.
 */
async function optionalFile(
  path: string,
  options: { loadIntoMemory?: boolean; syncReads?: boolean },
): Promise<IByteSource | undefined> {
  // Documents in memory load bitmaps completely
  if (!options.loadIntoMemory && await fileExists(path)) {
    return new ByteSourceFile(path, { sync: options.syncReads ?? true });
  }
}

/**
 * Thrown when an optional byte source does not exist.
 */
export class OptionalSourceMissingError extends Error {}

/**
 * A byte source that may not exist, in which case it throws an OptionalSourceMissingError.
 */
export class OptionalByteSource implements IByteSource {
  public readonly inMemory: boolean;
  public readonly readCost?: number;
  private readonly source: IByteSource;

  public constructor(source: IByteSource) {
    this.source = source;
    this.inMemory = source.inMemory;
    this.readCost = source.readCost;
  }

  public async getSize(): Promise<number> {
    try {
      return await this.source.getSize();
    } catch (error: unknown) {
      throw new OptionalSourceMissingError((<Error> error).message);
    }
  }

  public read(offset: number, length: number): Promise<Uint8Array> {
    return this.source.read(offset, length);
  }

  public release(): void {
    this.source.release?.();
  }

  public close(): Promise<void> {
    return this.source.close();
  }
}
