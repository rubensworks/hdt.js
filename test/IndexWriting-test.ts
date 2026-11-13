import { join } from 'node:path';
import { DataFactory } from 'rdf-data-factory';
import { HdtDocument } from '../lib/HdtDocument';
import { ByteSourceBuffer } from '../lib/io/ByteSourceBuffer';
import { ASSETS, readAsset } from './util';

const DF = new DataFactory();
const NAMES = [ 'edge', 'single', 'synthetic', 'lists' ];

async function concat(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const chunk of chunks) {
    parts.push(chunk);
  }
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

describe('Writing indexes', () => {
  it.each(NAMES)('writes a loaded index of %s identical to hdt-cpp', async(name) => {
    const document = await HdtDocument.fromFile(join(ASSETS, `${name}.hdt`), { pageSize: 64 });
    await expect(concat(document.serializeIndex())).resolves.toEqual(readAsset(`${name}.hdt.index.v1-1`));
    await document.close();
  });

  it.each([ 'single', 'synthetic', 'lists' ])('writes a generated index of %s identical to hdt-cpp', async(name) => {
    const document = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`), { index: false });
    await expect(concat(document.serializeIndex())).resolves.toEqual(readAsset(`${name}.hdt.index.v1-1`));
  });

  it.each(NAMES)('writes a generated index of %s that produces the same results as hdt-cpp', async(name) => {
    // Bytes can differ, since hdt-cpp can leave unused bits set after the last value
    const generated = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`), { index: false });
    const written = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`), {
      index: new ByteSourceBuffer(await concat(generated.serializeIndex())),
      generateIndex: false,
    });
    const reference = await HdtDocument.fromBuffer(readAsset(`${name}.hdt`), {
      index: new ByteSourceBuffer(readAsset(`${name}.hdt.index.v1-1`)),
      generateIndex: false,
    });
    const quads = await reference.match().toArray();
    for (const { predicate, object } of quads.slice(0, 50)) {
      for (const [ p, o ] of [[ predicate, null ], [ null, object ], [ predicate, object ]]) {
        const actual = await written.match(null, p, o).toArray();
        const expected = await reference.match(null, p, o).toArray();
        expect(actual).toEqual(expected);
      }
    }
    await expect(written.countQuads(undefined, quads[0].predicate)).resolves
      .toBe(await reference.countQuads(undefined, quads[0].predicate));
  });

  it('throws if no index is available', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index: false, generateIndex: false });
    await expect(concat(document.serializeIndex())).rejects.toThrow('No index is available');
  });

  it('writes an index that can be used over a source', async() => {
    const document = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index: false });
    const index = await concat(document.serializeIndex());
    const reopened = await HdtDocument.fromBuffer(readAsset('edge.hdt'), { index: new ByteSourceBuffer(index) });
    await expect(reopened.match(null, DF.namedNode('http://ex.org/p1')).toArray()).resolves.toHaveLength(4);
  });
});
