import { join } from 'node:path';
import { FourSectionDictionary, TripleComponentRole } from '../../lib/dictionary/FourSectionDictionary';
import { HdtDocument } from '../../lib/HdtDocument';
import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import { PageCache, PinSet } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { WindowReader } from '../../lib/io/WindowReader';
import { crc16 } from '../../lib/util/Crc';
import { ASSETS, readAsset } from '../util';

describe('FourSectionDictionary', () => {
  it('throws on unsupported formats', async() => {
    const body = new TextEncoder().encode('$HDT\u0003<other>\0\0');
    const crc = crc16(body, 0, body.length);
    const data = new Uint8Array([ ...body, crc & 0xFF, crc >>> 8 ]);
    const region = new PagedRegion(new ByteSourceBuffer(data), new PageCache(1_000), 0, data.length, 64);
    const reader = new WindowReader(region);
    await expect(FourSectionDictionary.read(reader, 0, new PageCache(1_000), new PageCache(1_000), 64))
      .rejects.toThrow('Unsupported HDT dictionary format <other>');
  });

  it('has section sizes', async() => {
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    expect(dictionary.numShared).toBe(3);
    expect(dictionary.numSubjects).toBe(4);
    expect(dictionary.numPredicates).toBe(3);
    expect(dictionary.numObjects).toBe(10);
  });

  it('caches lookups', async() => {
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    const locate = jest.spyOn(dictionary.predicates, 'locateSteps');
    await expect(dictionary.stringToId('http://ex.org/p2', TripleComponentRole.predicate)).resolves.toBe(2);
    await expect(dictionary.stringToId('http://ex.org/p2', TripleComponentRole.predicate)).resolves.toBe(2);
    expect(locate).toHaveBeenCalledTimes(1);
    await expect(dictionary.stringToId('http://ex.org/p2', TripleComponentRole.object)).resolves.toBe(0);
    const pins = new PinSet();
    await expect(dictionary.stringToId('http://ex.org/s2', TripleComponentRole.subject, pins)).resolves.toBe(4);
    pins.release();
  });

  it('clears the lookup cache when full', async() => {
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('single.hdt'));
    for (let i = 0; i <= 65_536; i++) {
      await dictionary.stringToId(`x${i}`, TripleComponentRole.subject);
    }
    expect((<any> dictionary).idCaches[TripleComponentRole.subject].size).toBe(1);
  });

  it('loads ids lazily', async() => {
    const document = await HdtDocument.fromFile(join(ASSETS, 'edge.hdt'), { pageSize: 64 });
    const { dictionary } = document;
    expect(dictionary.isResident(TripleComponentRole.subject)).toBe(false);
    await dictionary.ensureIds([ 1, 4, 2 ], 3, TripleComponentRole.subject);
    expect(dictionary.idToString(4, TripleComponentRole.subject)).toBe('http://ex.org/s2');
    expect(dictionary.ensureIds([ 1, 4 ], 2, TripleComponentRole.subject)).toBeUndefined();
    await dictionary.ensureIds([ 3 ], 1, TripleComponentRole.predicate);
    expect(dictionary.idToString(3, TripleComponentRole.predicate)).toBe('http://ex.org/p3');
    await document.close();
  });

  it('looks up strings in parallel if data must be loaded', async() => {
    const document = await HdtDocument.fromBlob(new Blob([ readAsset('synthetic.hdt') ]), { pageSize: 64 });
    const reference = await HdtDocument.fromBuffer(readAsset('synthetic.hdt'));
    for (const role of [ TripleComponentRole.subject, TripleComponentRole.object ]) {
      const { numShared, numSubjects, numObjects } = reference.dictionary;
      const last = role === TripleComponentRole.subject ? numSubjects : numObjects;
      for (const id of [ 1, numShared, numShared + 1, last ]) {
        const value = reference.dictionary.idToString(id, role);
        await expect(document.dictionary.stringToId(value, role)).resolves.toBe(id);
      }
      await expect(document.dictionary.stringToId('http://ex.org/missing', role)).resolves.toBe(0);
    }
  });

  it('throws on invalid ids', async() => {
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    expect(() => dictionary.idToString(5, TripleComponentRole.subject))
      .toThrow('Invalid dictionary id 2, expected a value between 1 and 1');
    expect(() => dictionary.idToString(0, TripleComponentRole.predicate))
      .toThrow('Invalid dictionary id 0, expected a value between 1 and 3');
  });

  it('knows if strings load synchronously', async() => {
    const file = await HdtDocument.fromFile(join(ASSETS, 'edge.hdt'), { pageSize: 64 });
    expect(file.dictionary.isResident(TripleComponentRole.subject)).toBe(false);
    expect(file.dictionary.loadsSynchronously(TripleComponentRole.subject)).toBe(true);
    await file.close();
    const blob = await HdtDocument.fromBlob(new Blob([ readAsset('synthetic.hdt') ]), { pageSize: 64 });
    expect(blob.dictionary.loadsSynchronously(TripleComponentRole.object)).toBe(false);
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    expect(dictionary.loadsSynchronously(TripleComponentRole.object)).toBe(true);
  });

  it('does not load ids if resident', async() => {
    const { dictionary } = await HdtDocument.fromBuffer(readAsset('edge.hdt'));
    expect(dictionary.isResident(TripleComponentRole.predicate)).toBe(true);
    expect(dictionary.ensureIds([ 1 ], 1, TripleComponentRole.object)).toBeUndefined();
  });
});
