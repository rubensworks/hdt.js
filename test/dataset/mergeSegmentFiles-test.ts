import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DataFactory } from 'rdf-data-factory';
import { HdtDataset } from '../../lib/dataset/HdtDataset';
import { mergeSegmentFiles } from '../../lib/dataset/mergeSegmentFiles';
import { HdtDocument } from '../../lib/HdtDocument';

const DF = new DataFactory();

function quad(i: number): any {
  return DF.quad(DF.namedNode(`http://ex.org/s${i}`), DF.namedNode('http://ex.org/p'), DF.literal(`o${i}`));
}

describe('mergeSegmentFiles', () => {
  it.each([
    [ 'without index', 100, Number.POSITIVE_INFINITY ],
    [ 'with an index', 2, Number.POSITIVE_INFINITY ],
    [ 'with an index that is generated on disk', 2, 0 ],
  ])('merges segments without their deleted triples, %s', async(_name, indexThreshold, memoryLimit) => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-merge-'));
    const temporaryDirectory = mkdtempSync(join(tmpdir(), 'hdt-merge-temporary-'));
    const dataset = await HdtDataset.create(directory, [ quad(1), quad(2) ], { compactionRatio: 100 });
    await dataset.update({ insert: [ quad(3) ]});
    const segment = await mergeSegmentFiles({
      directory,
      inputs: dataset.segments.map((input, i) => ({
        file: input.file,
        deletions: new Float64Array(i === 0 ? [ 0 ] : []),
      })),
      output: 'merged.hdt',
      triples: 2,
      indexThreshold,
      memoryLimit,
      temporaryDirectory,
    });
    expect(segment).toEqual({
      file: 'merged.hdt',
      triples: 2,
      deletions: [],
      deleted: 0,
      ...indexThreshold === 2 ? { index: 'merged.hdt.index.v1-1' } : {},
    });
    expect(readdirSync(directory).includes('merged.hdt.index.v1-1')).toBe(indexThreshold === 2);
    const merged = await HdtDocument.fromFile(join(directory, 'merged.hdt'), { index: false });
    await expect(merged.match().toArray()).resolves.toEqual([ quad(2), quad(3) ]);
    const index: Uint8Array[] = [];
    for await (const chunk of merged.serializeIndex()) {
      index.push(chunk);
    }
    // Written indexes are the same as generated ones
    const written = indexThreshold === 2 ?
      readFileSync(join(directory, 'merged.hdt.index.v1-1')) :
      Buffer.concat(index);
    expect(written).toEqual(Buffer.concat(index));
    await merged.close();
    // Temporary files of merges are removed
    expect(readdirSync(temporaryDirectory)).toEqual([]);
  });

  it('closes its files if merging fails', async() => {
    const directory = mkdtempSync(join(tmpdir(), 'hdt-merge-'));
    const dataset = await HdtDataset.create(directory, [ quad(1) ]);
    const close = jest.spyOn(HdtDocument.prototype, 'close');
    await expect(mergeSegmentFiles({
      directory,
      inputs: [ ...dataset.segments, { file: 'missing.hdt' }]
        .map(input => ({ file: input.file, deletions: new Float64Array() })),
      output: 'merged.hdt',
      triples: 1,
      indexThreshold: 100,
      memoryLimit: 0,
      temporaryDirectory: directory,
    })).rejects.toThrow('ENOENT');
    expect(close).toHaveBeenCalledTimes(1);
    close.mockRestore();
  });
});
