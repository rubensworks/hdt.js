import { DataFactory } from 'rdf-data-factory';
import type { IKeyedBatch, ISubjectRun, KeyedSteps } from '../lib/SubjectOrderedSearch';
import { SubjectIdOrderedSearch } from '../lib/SubjectOrderedSearch';

const DF = new DataFactory();

function batch(...ids: number[]): IKeyedBatch {
  return {
    items: ids.map(id => <any> { id }),
    keys: ids.map(id => DF.namedNode(`s${id}`)),
    ids,
  };
}

describe('SubjectIdOrderedSearch', () => {
  it('produces the merged bindings so far before runs load data', async() => {
    const loaded = Promise.resolve();
    const runs: (IKeyedBatch | Promise<void>)[][] = [
      [ batch(1, 3), loaded, batch(5) ],
      [ batch(2), batch(), batch(4, 6) ],
      [ batch(7) ],
    ];
    const search = new SubjectIdOrderedSearch(
      // eslint-disable-next-line require-yield
      function* () {
        return runs.map((_, index) => <ISubjectRun> <unknown> { index, sizer: { size: 8 }});
      },
      function* (run): KeyedSteps {
        yield* runs[(<any> run).index];
      },
      () => undefined,
      8,
      8,
    );
    const produced: (number[] | 'load')[] = [];
    for (const step of search.steps()) {
      if (step instanceof Promise) {
        produced.push('load');
        await step;
      } else {
        produced.push(step.ids);
      }
    }
    expect(produced).toEqual([[ 1, 2, 3 ], 'load', [ 4, 5, 6, 7 ]]);
  });

  it('ignores seeks to terms without ids', () => {
    const search = new SubjectIdOrderedSearch(
      // eslint-disable-next-line require-yield
      function* () {
        return [ <ISubjectRun> <unknown> { sizer: { size: 2 }} ];
      },
      function* (): KeyedSteps {
        yield batch(1, 2, 3, 4, 5, 6, 7, 8);
      },
      term => term.termType === 'NamedNode' ? Number(term.value.slice(1)) : undefined,
      2,
      2,
    );
    const steps = search.steps();
    expect((<IKeyedBatch> steps.next().value).ids).toEqual([ 1, 2 ]);
    search.seek(DF.blankNode('b'));
    expect((<IKeyedBatch> steps.next().value).ids).toEqual([ 3, 4 ]);
    search.seek(DF.blankNode('b'));
    search.seek(DF.namedNode('s7'));
    expect((<IKeyedBatch> steps.next().value).ids).toEqual([ 7, 8 ]);
  });
});
