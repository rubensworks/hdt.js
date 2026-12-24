import type * as RDF from '@rdfjs/types';
import { AsyncIterator } from 'asynciterator';
import type { QuadTermName } from '../DistinctTerms';
import type { IMatchBindingsOptions } from '../HdtDocument';
import type { HdtUnion } from '../HdtUnion';
import type { IRdfJsSourceExtended } from '../IRdfJsSourceExtended';
import type { HdtDataset } from './HdtDataset';

/**
 * A source over the current generation of a dataset, as an extended RDF/JS source for Comunica,
 * which picks up generations that other processes commit.
 *
 * Before each asynchronous search or count, it checks if the directory of the dataset changed,
 * and if so, waits until the newest generation is loaded.
 * Since query engines count the triples of patterns before they search them, queries see the newest generation.
 * Synchronous searches use the generation that is loaded, and start loading a newer one if it may exist.
 */
export class HdtDatasetSource implements IRdfJsSourceExtended {
  public readonly dataset: HdtDataset;
  /**
   * Nodes and distinct terms are not available, since the number of segments can change.
   */
  public readonly features = {
    quotedTripleFiltering: true,
    indexNodes: false,
    indexDistinctTerms: false,
    unusedVariables: true,
  };

  public readonly hasBlankNodes = undefined;

  /**
   * Synchronously get all bindings matching the given pattern, if the segments are synchronous.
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
   * Count the distinct combinations of the given terms, which may be an overestimate,
   * if the segments are synchronous.
   */
  public readonly countDistinctTerms?: (termNames: QuadTermName[], filters?: (RDF.Term | undefined)[]) => number;

  public constructor(dataset: HdtDataset) {
    this.dataset = dataset;
    // All segments are opened with the same options, so this does not change between generations
    if (dataset.source.getBindings) {
      this.getBindings = (bindingsFactory, subject, predicate, object, graph, options) => this
        .loaded().getBindings!(bindingsFactory, subject, predicate, object, graph, options);
    }
    if (dataset.source.countDistinctTerms) {
      this.countDistinctTerms = (termNames, filters) => this.loaded().countDistinctTerms!(termNames, filters);
    }
  }

  /**
   * Match quads, as an RDF/JS source.
   */
  public match(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
  ): AsyncIterator<RDF.Quad> {
    if (!this.dataset.isStale()) {
      return this.dataset.source.match(subject, predicate, object, graph);
    }
    return new DeferredIterator(this.newest().then(source => source.match(subject, predicate, object, graph)));
  }

  /**
   * Match bindings for the variables in the given pattern, as an extended RDF/JS source for Comunica.
   */
  public matchBindings(
    bindingsFactory: RDF.BindingsFactory,
    subject: RDF.Term,
    predicate: RDF.Term,
    object: RDF.Term,
    graph: RDF.Term,
    options?: IMatchBindingsOptions,
  ): AsyncIterator<RDF.Bindings> {
    if (!this.dataset.isStale()) {
      return this.dataset.source.matchBindings(bindingsFactory, subject, predicate, object, graph, options);
    }
    // Segments order the bindings of a pattern the same way, so the order is known before they are loaded,
    // except with an offset or limit, which are applied to bindings that are not ordered
    const order = options?.offset !== undefined || options?.limit !== undefined ?
      undefined :
      this.dataset.source.documents[0]?.bindingsOrder(subject, predicate, object, graph, options?.unusedVariables);
    return new DeferredIterator(
      this.newest().then(source => source.matchBindings(bindingsFactory, subject, predicate, object, graph, options)),
      order,
    );
  }

  /**
   * Count the quads matching the given pattern, as a cardinality that is exact or an estimate.
   */
  public async countQuadsCardinality(
    subject?: RDF.Term | null,
    predicate?: RDF.Term | null,
    object?: RDF.Term | null,
    graph?: RDF.Term | null,
  ): Promise<RDF.QueryResultCardinality> {
    return (await this.newest()).countQuadsCardinality(subject, predicate, object, graph);
  }

  /**
   * Count the quads matching the given pattern, which is an estimate for some patterns.
   */
  public async countQuads(
    subject?: RDF.Term,
    predicate?: RDF.Term,
    object?: RDF.Term,
    graph?: RDF.Term,
  ): Promise<number> {
    return (await this.newest()).countQuads(subject, predicate, object, graph);
  }

  /**
   * The newest generation, which is loaded first if the directory changed.
   */
  protected async newest(): Promise<HdtUnion> {
    if (this.dataset.isStale()) {
      await this.dataset.refresh();
    }
    return this.dataset.source;
  }

  /**
   * The loaded generation, while a newer one is loaded in the background if the directory changed.
   */
  protected loaded(): HdtUnion {
    if (this.dataset.isStale()) {
      // Errors surface in the next asynchronous search
      this.dataset.refresh().catch(() => {});
    }
    return this.dataset.source;
  }
}

/**
 * An iterator over the items of an iterator that is created asynchronously,
 * which can already be in the given order and skip ahead before that.
 */
export class DeferredIterator<T> extends AsyncIterator<T> {
  public readonly resultOrder?: QuadTermName[];
  public readonly seekTo?: (component: QuadTermName, term: RDF.Term) => void;
  private inner: AsyncIterator<T> | undefined;
  private seeks: [ QuadTermName, RDF.Term ][] = [];
  private unordered = false;

  /**
   * @param iterator The iterator, once it is created.
   * @param order The component in whose term order the iterator produces its items, if any.
   */
  public constructor(iterator: Promise<AsyncIterator<T>>, order?: QuadTermName) {
    super();
    if (order) {
      this.resultOrder = [ order ];
      this.seekTo = (component, term) => {
        if (this.inner) {
          (<{ seekTo?: DeferredIterator<T>['seekTo'] }> <unknown> this.inner).seekTo?.(component, term);
        } else {
          this.seeks.push([ component, term ]);
        }
      };
    }
    iterator.then((inner) => {
      if (this.done) {
        inner.destroy();
        return;
      }
      this.inner = inner;
      const ordered = <{ resultOrder?: QuadTermName[]; seekTo?: DeferredIterator<T>['seekTo'] }> <unknown> inner;
      this.unordered = order !== undefined && ordered.resultOrder?.[0] !== order;
      for (const [ component, term ] of this.seeks) {
        ordered.seekTo?.(component, term);
      }
      this.seeks = [];
      inner.on('readable', () => {
        this.readable = true;
      });
      inner.on('end', () => this.close());
      inner.on('error', (error: Error) => {
        // The inner iterator is destroyed already
        this.inner = undefined;
        this.destroy(error);
      });
      this.readable = true;
    }, (error: Error) => this.destroy(error));
  }

  public override read(): T | null {
    if (!this.inner) {
      return null;
    }
    const item = this.inner.read();
    // Once the inner iterator ends, its end event closes this one
    if (item === null) {
      this.readable = false;
    } else if (this.unordered) {
      this.destroy(new Error('Items are not in the order of the iterator'));
      return null;
    }
    return item;
  }

  // eslint-disable-next-line ts/naming-convention
  protected override _destroy(cause: Error | undefined, callback: (error?: Error) => void): void {
    const { inner } = this;
    this.inner = undefined;
    inner?.destroy(cause);
    callback();
  }
}
