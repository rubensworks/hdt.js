import type * as RDF from '@rdfjs/types';
import { DataFactory } from 'rdf-data-factory';
import { FourSectionDictionary, TripleComponentRole } from './dictionary/FourSectionDictionary';
import { TermConverter } from './dictionary/TermConverter';
import { ControlInformationType, parseControlInformation } from './format/ControlInformation';
import { ByteSourceBlob } from './io/ByteSourceBlob';
import { ByteSourceBuffer } from './io/ByteSourceBuffer';
import { ByteSourceFile, fileExists, readFileToBuffer } from './io/ByteSourceFile';
import type { IByteSourceHttpOptions } from './io/ByteSourceHttp';
import { ByteSourceHttp } from './io/ByteSourceHttp';
import type { IByteSource } from './io/IByteSource';
import { PageCache, PinSet } from './io/PageCache';
import { PagedRegion } from './io/PagedRegion';
import { WindowReader } from './io/WindowReader';
import { BitmapTriples } from './triples/BitmapTriples';
import type { ITripleCount, ITripleIdBatch } from './triples/TripleIdBatch';
import { TriplesIndex } from './triples/TriplesIndex';
import { TriplesSearcher } from './triples/TriplesSearcher';
import type { Steps } from './util/Steps';
import { runSteps } from './util/Steps';

const HDT_CONTAINER_PREFIX = '<http://purl.org/HDT/hdt#HDTv1';
const TERM_CACHE_SIZE = 16_384;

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
   * Page size in bytes for lazily loaded data.
   * Defaults to 256 KiB for files and blobs, and 64 KiB otherwise.
   */
  pageSize?: number;
  /**
   * Maximum number of bytes of lazily loaded pages to keep in memory. Defaults to 128 MiB.
   */
  cacheSize?: number;
  /**
   * Number of triples produced per batch. Defaults to 4096.
   */
  batchSize?: number;
}

/**
 * Options for searching triples.
 */
export interface ISearchTriplesOptions {
  /**
   * Number of matching triples to skip.
   */
  offset?: number;
  /**
   * Maximum number of triples to produce.
   */
  limit?: number;
}

/**
 * An HDT document that can be searched by triple patterns.
 */
export class HdtDocument {
  public readonly source: IByteSource;
  public readonly header: string;
  public readonly dictionary: FourSectionDictionary;
  public readonly triples: BitmapTriples;
  public readonly searcher: TriplesSearcher;
  public readonly dataFactory: RDF.DataFactory;
  public readonly converter: TermConverter;

  private readonly indexSource: IByteSource | undefined;
  private readonly generateIndex: boolean;
  private readonly residentCache: PageCache;
  private readonly cache: PageCache;
  private readonly pageSize: number;
  private readonly batchSize: number;
  private index: Promise<TriplesIndex | undefined> | undefined;

  private readonly predicateTerms: RDF.Term[] = [];
  private readonly subjectTermKeys = new Float64Array(TERM_CACHE_SIZE).fill(-1);
  private readonly subjectTerms: RDF.Term[] = Array.from({ length: TERM_CACHE_SIZE });
  private readonly objectTermKeys = new Float64Array(TERM_CACHE_SIZE).fill(-1);
  private readonly objectTerms: RDF.Term[] = Array.from({ length: TERM_CACHE_SIZE });
  private readonly defaultGraph: RDF.DefaultGraph;

  protected constructor(args: {
    source: IByteSource;
    header: string;
    dictionary: FourSectionDictionary;
    triples: BitmapTriples;
    dataFactory: RDF.DataFactory;
    indexSource: IByteSource | undefined;
    generateIndex: boolean;
    residentCache: PageCache;
    cache: PageCache;
    pageSize: number;
    batchSize: number;
  }) {
    this.source = args.source;
    this.header = args.header;
    this.dictionary = args.dictionary;
    this.triples = args.triples;
    this.dataFactory = args.dataFactory;
    this.converter = new TermConverter(args.dataFactory);
    this.indexSource = args.indexSource;
    this.generateIndex = args.generateIndex;
    this.residentCache = args.residentCache;
    this.cache = args.cache;
    this.pageSize = args.pageSize;
    this.batchSize = args.batchSize;
    this.searcher = new TriplesSearcher(this.triples, () => this.getIndex());
    this.defaultGraph = this.dataFactory.defaultGraph();
  }

  /**
   * Open an HDT document from any byte source.
   * @param source The byte source.
   * @param options Options.
   */
  public static async fromSource(source: IByteSource, options: IHdtDocumentOptions = {}): Promise<HdtDocument> {
    const pageSize = options.pageSize ?? source.preferredPageSize ?? 65_536;
    if (pageSize % 8 !== 0 || pageSize <= 0) {
      throw new Error(`The page size must be a positive multiple of 8, got ${pageSize}`);
    }
    const residentCache = new PageCache(Number.POSITIVE_INFINITY);
    const cache = source.inMemory ? residentCache : new PageCache(options.cacheSize ?? 134_217_728);
    const regionPageSize = source.inMemory ? Number.POSITIVE_INFINITY : pageSize;
    const reader = new WindowReader(new PagedRegion(source, cache, 0, await source.getSize(), pageSize));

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

    // Dictionary and triples
    const { dictionary, byteLength } = await FourSectionDictionary.read(reader, position, cache, regionPageSize);
    position += byteLength;
    const triples = await BitmapTriples.read(reader, position, residentCache, cache, regionPageSize);

    // Load everything upfront if the source is in memory anyway
    if (source.inMemory) {
      await Promise.all([
        ...[ dictionary.shared, dictionary.subjects, dictionary.predicates, dictionary.objects ]
          .flatMap(section => [ section.blocks.region, section.text ]),
        triples.arrayY.region,
        triples.arrayZ.region,
      ].map(region => region.ensure(0, region.length)));
    }

    return new HdtDocument({
      source,
      header,
      dictionary,
      triples,
      dataFactory: options.dataFactory ?? new DataFactory(),
      indexSource: options.index === false ? undefined : options.index,
      generateIndex: options.generateIndex ?? true,
      residentCache,
      cache,
      pageSize: regionPageSize,
      batchSize: options.batchSize ?? 4_096,
    });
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
   * Files are read synchronously by default, which is faster, but blocks the event loop while reading.
   * @param path The HDT file path.
   * @param options Options.
   */
  public static async fromFile(
    path: string,
    options: IHdtDocumentOptions & { loadIntoMemory?: boolean; syncReads?: boolean } = {},
  ): Promise<HdtDocument> {
    let index = options.index;
    if (index === undefined) {
      for (const indexPath of [ `${path}.index.v1-1`, `${path}.index` ]) {
        if (await fileExists(indexPath)) {
          index = options.loadIntoMemory ?
            new ByteSourceBuffer(await readFileToBuffer(indexPath)) :
            new ByteSourceFile(indexPath, { sync: options.syncReads ?? true });
          break;
        }
      }
    }
    const source = options.loadIntoMemory ?
      new ByteSourceBuffer(await readFileToBuffer(path)) :
      new ByteSourceFile(path, { sync: options.syncReads ?? true });
    return HdtDocument.fromSource(source, { ...options, index });
  }

  /**
   * Open an HDT document over HTTP(S), only fetching the parts that are needed via Range requests.
   * Unless an index is passed in the options, an index at `<url>.index.v1-1` is used if it exists.
   * @param url The HDT file URL.
   * @param options Options.
   */
  public static fromUrl(url: string, options: IHdtDocumentOptions & IByteSourceHttpOptions = {}): Promise<HdtDocument> {
    return HdtDocument.fromSource(new ByteSourceHttp(url, options), {
      ...options,
      index: options.index ?? new OptionalByteSource(new ByteSourceHttp(`${url}.index.v1-1`, options)),
    });
  }

  /**
   * Get the index, which is loaded or generated on first use.
   * Resolves to undefined if no index is available and generation is disabled.
   */
  public getIndex(): Promise<TriplesIndex | undefined> {
    if (!this.index) {
      this.index = this.loadIndex();
    }
    return this.index;
  }

  protected async loadIndex(): Promise<TriplesIndex | undefined> {
    if (this.indexSource) {
      try {
        const reader = new WindowReader(new PagedRegion(
          this.indexSource,
          this.cache,
          0,
          await this.indexSource.getSize(),
          Math.min(this.pageSize, 65_536),
        ));
        return await TriplesIndex.read(reader, this.triples.numTriples, this.residentCache, this.cache, this.pageSize);
      } catch (error: unknown) {
        if (!(error instanceof OptionalSourceMissingError)) {
          throw error;
        }
      }
    }
    return this.generateIndex ? TriplesIndex.generate(this.triples, this.residentCache) : undefined;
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

  protected* termToIdsSteps(
    term: RDF.Term | undefined | null,
    role: TripleComponentRole,
    pins: PinSet,
  ): Steps<number[] | undefined> {
    const strings = this.converter.termToStrings(term);
    if (!strings) {
      return undefined;
    }
    const ids: number[] = [];
    for (const value of strings) {
      const id = yield* this.dictionary.stringToIdSteps(value, role, pins);
      if (id > 0) {
        ids.push(id);
      }
    }
    return ids;
  }

  /**
   * Count the number of triples matching the given pattern.
   * Variables and undefined terms are wildcards.
   */
  public async countTriples(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
  ): Promise<ITripleCount> {
    const patterns = await this.toIdPatterns(subject, predicate, object);
    let count = 0;
    let exact = !HdtDocument.hasRepeatedVariables(subject, predicate, object);
    for (const [ s, p, o ] of patterns) {
      const result = await this.searcher.count(s, p, o);
      count += result.count;
      exact &&= result.exact;
    }
    return { count, exact };
  }

  /**
   * Search triple ids matching the given pattern of ids, where 0 is a wildcard.
   * The arrays of produced batches may be reused for subsequent batches.
   */
  public searchTripleIds(
    subject: number,
    predicate: number,
    object: number,
    options: ISearchTriplesOptions = {},
  ): AsyncGenerator<ITripleIdBatch> {
    return this.searcher.search(subject, predicate, object, {
      offset: options.offset ?? 0,
      limit: options.limit ?? Number.POSITIVE_INFINITY,
      batchSize: this.batchSize,
    });
  }

  /**
   * Search triples matching the given pattern, produced in batches.
   * Variables and undefined terms are wildcards.
   */
  public searchTripleBatches(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    options: ISearchTriplesOptions = {},
  ): AsyncGenerator<RDF.Quad[]> {
    const repeated = HdtDocument.hasRepeatedVariables(subject, predicate, object);
    return this.searchMaterialized(subject, predicate, object, options, repeated, (batch) => {
      const quads = this.materializeSteps(batch);
      if (!repeated) {
        return quads;
      }
      return HdtDocument.mapSteps(quads, all => all
        .filter(quad => HdtDocument.matchesRepeatedVariables(quad, subject, predicate, object)));
    });
  }

  /**
   * Search bindings for the variables in the given pattern, produced in batches.
   * Undefined terms are wildcards that are not bound.
   * @param bindingsFactory Factory for bindings.
   * @param subject Subject term or variable.
   * @param predicate Predicate term or variable.
   * @param object Object term or variable.
   * @param options Search options.
   */
  public searchBindingBatches(
    bindingsFactory: RDF.BindingsFactory,
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    options: ISearchTriplesOptions = {},
  ): AsyncGenerator<RDF.Bindings[]> {
    const variables = [ subject, predicate, object ]
      .map(term => term?.termType === 'Variable' ? term : undefined);
    const repeated = HdtDocument.hasRepeatedVariables(subject, predicate, object);
    return this.searchMaterialized(
      subject,
      predicate,
      object,
      options,
      repeated,
      batch => this.materializeBindingsSteps(batch, bindingsFactory, variables),
    );
  }

  /**
   * Search bindings for the variables in the given pattern.
   * Undefined terms are wildcards that are not bound.
   * @param bindingsFactory Factory for bindings.
   * @param subject Subject term or variable.
   * @param predicate Predicate term or variable.
   * @param object Object term or variable.
   * @param options Search options.
   */
  public async* searchBindings(
    bindingsFactory: RDF.BindingsFactory,
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    options: ISearchTriplesOptions = {},
  ): AsyncGenerator<RDF.Bindings> {
    for await (const bindings of this.searchBindingBatches(bindingsFactory, subject, predicate, object, options)) {
      yield* bindings;
    }
  }

  /**
   * Search a pattern of terms, and materialize the resulting batches of ids.
   * @param subject Subject term.
   * @param predicate Predicate term.
   * @param object Object term.
   * @param options Search options.
   * @param filtering If materialization may filter out results,
   * in which case offsets and limits are applied afterwards.
   * @param materialize Materializes a batch of ids.
   */
  protected async* searchMaterialized<T>(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    options: ISearchTriplesOptions,
    filtering: boolean,
    materialize: (batch: ITripleIdBatch) => Steps<T[]>,
  ): AsyncGenerator<T[]> {
    const patterns = await this.toIdPatterns(subject, predicate, object);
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
          await step;
          continue;
        }
        // Avoid the overhead of awaiting if nothing must be loaded
        const materializing = materialize(step);
        let materialized = materializing.next();
        while (!materialized.done) {
          await materialized.value;
          materialized = materializing.next();
        }
        let items = materialized.value;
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
   * Search triples matching the given pattern.
   * Variables and undefined terms are wildcards.
   */
  public async* searchTriples(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    options: ISearchTriplesOptions = {},
  ): AsyncGenerator<RDF.Quad> {
    for await (const quads of this.searchTripleBatches(subject, predicate, object, options)) {
      yield* quads;
    }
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
      const subjectTerms = yield* this.resolveTerms(subjects, length, TripleComponentRole.subject, pins);
      const predicateTerms = yield* this.resolveTerms(predicates, length, TripleComponentRole.predicate, pins);
      const objectTerms = yield* this.resolveTerms(objects, length, TripleComponentRole.object, pins);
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
   */
  public* materializeBindingsSteps(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
  ): Steps<RDF.Bindings[]> {
    const { length } = batch;
    const ids = [ batch.subjects, batch.predicates, batch.objects ];
    const pins = new PinSet();
    try {
      const terms: (RDF.Term[] | undefined)[] = [];
      for (let position = 0; position < 3; position++) {
        terms.push(variables[position] ?
          yield* this.resolveTerms(ids[position], length, position, pins) :
          undefined);
      }
      return this.createBindings(batch, bindingsFactory, variables, terms);
    } finally {
      pins.release();
    }
  }

  protected createBindings(
    batch: ITripleIdBatch,
    bindingsFactory: RDF.BindingsFactory,
    variables: (RDF.Variable | undefined)[],
    terms: (RDF.Term[] | undefined)[],
  ): RDF.Bindings[] {
    const [ subjectVariable, predicateVariable, objectVariable ] = variables;
    const [ subjectTerms, predicateTerms, objectTerms ] = terms;
    // Positions of repeated variables, which must have equal terms, and are bound once
    const subjectObject = Boolean(subjectVariable?.equals(objectVariable));
    const subjectPredicate = Boolean(subjectVariable?.equals(predicateVariable));
    const predicateObject = !subjectPredicate && Boolean(predicateVariable?.equals(objectVariable));
    const bindings: RDF.Bindings[] = [];
    for (let i = 0; i < batch.length; i++) {
      // Subjects and objects are equal if they have the same id in the shared section
      if (subjectObject &&
        (batch.subjects[i] !== batch.objects[i] || batch.subjects[i] > this.dictionary.numShared)) {
        continue;
      }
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
      bindings.push(bindingsFactory.bindings(entries));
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
   * Get the terms for the given ids, loading dictionary data for ids that are not cached.
   */
  protected* resolveTerms(
    ids: ArrayLike<number>,
    length: number,
    role: TripleComponentRole,
    pins: PinSet,
  ): Steps<RDF.Term[]> {
    const terms: RDF.Term[] = [];
    const missing: number[] = [];
    this.collectCachedTerms(ids, length, role, terms, missing);
    if (missing.length > 0) {
      const loading = this.dictionary.ensureIds(missing.map(i => ids[i]), missing.length, role, pins);
      if (loading) {
        yield loading;
      }
      this.fillTerms(ids, role, terms, missing);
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
    const slot = id % TERM_CACHE_SIZE;
    if (role === TripleComponentRole.subject) {
      return this.subjectTermKeys[slot] === id ? this.subjectTerms[slot] : undefined;
    }
    return this.objectTermKeys[slot] === id ? this.objectTerms[slot] : undefined;
  }

  /**
   * Get the term of an id, of which the dictionary data must be loaded.
   */
  public term(id: number, role: TripleComponentRole): RDF.Term {
    const term = this.converter.stringToTerm(this.dictionary.idToString(id, role));
    if (role === TripleComponentRole.predicate) {
      this.predicateTerms[id] = term;
    } else {
      const slot = id % TERM_CACHE_SIZE;
      if (role === TripleComponentRole.subject) {
        this.subjectTermKeys[slot] = id;
        this.subjectTerms[slot] = term;
      } else {
        this.objectTermKeys[slot] = id;
        this.objectTerms[slot] = term;
      }
    }
    return term;
  }

  /**
   * Close the underlying sources.
   */
  public async close(): Promise<void> {
    await this.source.close();
    await this.indexSource?.close();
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
      const steps = this.toIdPatternsSteps(subject, predicate, object, pins);
      // Avoid the overhead of awaiting if nothing must be loaded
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

  protected* toIdPatternsSteps(
    subject: RDF.Term | null | undefined,
    predicate: RDF.Term | null | undefined,
    object: RDF.Term | null | undefined,
    pins: PinSet,
  ): Steps<[number, number, number][]> {
    const subjects = (yield* this.termToIdsSteps(subject, TripleComponentRole.subject, pins)) ?? [ 0 ];
    const predicates = (yield* this.termToIdsSteps(predicate, TripleComponentRole.predicate, pins)) ?? [ 0 ];
    const objects = (yield* this.termToIdsSteps(object, TripleComponentRole.object, pins)) ?? [ 0 ];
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
    const variables = [ subject, predicate, object ]
      .filter(term => term?.termType === 'Variable')
      .map(term => term.value);
    return new Set(variables).size < variables.length;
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
 * Thrown when an optional byte source does not exist.
 */
export class OptionalSourceMissingError extends Error {}

/**
 * A byte source that may not exist, in which case it throws an OptionalSourceMissingError.
 */
export class OptionalByteSource implements IByteSource {
  public readonly inMemory: boolean;
  private readonly source: IByteSource;

  public constructor(source: IByteSource) {
    this.source = source;
    this.inMemory = source.inMemory;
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

  public close(): Promise<void> {
    return this.source.close();
  }
}
