import { HdtDocument } from '../../lib/HdtDocument';
import { PageCache } from '../../lib/io/PageCache';
import type { Bitmap, IBitmap } from '../../lib/structure/Bitmap';
import { TriplesIndex } from '../../lib/triples/TriplesIndex';
import { runSteps } from '../../lib/util/Steps';
import { createControlInformation, createReader, readAsset } from '../util';

describe('TriplesIndex', () => {
  const cache = new PageCache(Number.POSITIVE_INFINITY);
  const bitmapOptions = { residentCache: cache, cache, pageSize: 64, residentSize: Number.POSITIVE_INFINITY };

  it('generates the same index as hdt-cpp', async() => {
    for (const name of [ 'edge', 'single', 'synthetic' ]) {
      const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`));
      const loaded = await TriplesIndex.read(
        createReader(readAsset(`${name}.hdt.index.v1-1`)),
        document.triples.numTriples,
        bitmapOptions,
        cache,
        64,
      );
      const generated = await runSteps(TriplesIndex.generateSteps(document.triples, cache));
      for (const key of <const> [ 'objectBitmap', 'predicateBitmap' ]) {
        expect(generated[key].bits).toBe(loaded[key].bits);
        // Both are loaded completely
        const words = (bitmap: IBitmap): number[] =>
          [ ...(<Bitmap> bitmap).words.subarray(0, Math.ceil(bitmap.bits / 32)) ];
        expect(words(generated[key])).toEqual(words(loaded[key]));
      }
      for (const key of <const> [ 'objectArray', 'predicateArray', 'predicateCount' ]) {
        await loaded[key].ensure(0, loaded[key].length);
        expect(generated[key]).toHaveLength(loaded[key].length);
        const values = (array: typeof loaded.objectArray): number[] =>
          Array.from({ length: array.length }, (_, i) => array.get(i));
        expect(values(generated[key])).toEqual(values(loaded[key]));
      }
    }
  });

  it('generates the same index when sorting few objects at once, and when data must be loaded', async() => {
    const serialize = async(index: TriplesIndex, numTriples: number): Promise<number[]> => {
      const bytes: number[] = [];
      for await (const chunk of index.serialize(numTriples)) {
        bytes.push(...chunk);
      }
      return bytes;
    };
    for (const name of [ 'edge', 'single', 'synthetic', 'lists' ]) {
      const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`));
      const { triples } = document;
      const expected = await serialize(await runSteps(TriplesIndex.generateSteps(triples, cache)), triples.numTriples);
      const ensure = triples.arrayZ.ensure.bind(triples.arrayZ);
      jest.spyOn(triples.arrayZ, 'ensure').mockImplementation((from, to, pins) =>
        ensure(from, to, pins) ?? Promise.resolve());
      for (const staging of [ 1, 3 ]) {
        const generated = await runSteps(TriplesIndex.generateSteps(triples, cache, staging));
        await expect(serialize(generated, triples.numTriples)).resolves.toEqual(expected);
      }
    }
  });

  it('marks the ends of lists, skipping leading empty lists', () => {
    const bitmap: Bitmap = (<any> TriplesIndex).endsToBitmap(new Uint32Array([ 0, 0, 2, 2, 3 ]), 3);
    expect([ 0, 1, 2 ].map(i => bitmap.access(i))).toEqual([ false, true, true ]);
  });

  it('throws on control information of another type', async() => {
    const reader = createReader(createControlInformation(4, 'f', 'numTriples=1;'));
    await expect(TriplesIndex.read(reader, 1, bitmapOptions, cache, 64))
      .rejects.toThrow('Invalid HDT index: control information is not of type index');
  });

  it('throws on a different number of triples', async() => {
    const reader = createReader(createControlInformation(5, 'f', 'numTriples=2;'));
    await expect(TriplesIndex.read(reader, 1, bitmapOptions, cache, 64))
      .rejects.toThrow('Invalid HDT index: has 2 triples instead of 1');
  });

  it('uses id arrays that fit the maximum value', () => {
    expect((<any> TriplesIndex).createIdArray(2, 10)).toBeInstanceOf(Uint32Array);
    expect((<any> TriplesIndex).createIdArray(2, 2 ** 33)).toBeInstanceOf(Float64Array);
  });
});
