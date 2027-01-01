import type * as RDF from '@rdfjs/types';
import { HdtDocument } from '../../lib/HdtDocument';
import { defaultMemoryBudget, idMapBytes, serializeHdt } from '../../lib/write/serializeHdt';
import { readAsset } from '../util';

// Like in browsers, where temporary files are not available
// eslint-disable-next-line jest/no-untyped-mock-factory
jest.mock('../../lib/write/ChunkStorageFile', () => ({}));
// eslint-disable-next-line jest/no-untyped-mock-factory
jest.mock('../../lib/dataset/files', () => ({}));

describe('serializeHdt without Node.js', () => {
  afterEach(() => {
    delete (<{ memory?: unknown }> globalThis.performance).memory;
  });

  it('defaults to a budget from the heap limit of the browser, or 1 GiB', () => {
    expect(defaultMemoryBudget()).toBe(1_073_741_824);
    (<{ memory?: unknown }> globalThis.performance).memory = { jsHeapSizeLimit: 1_000 };
    expect(defaultMemoryBudget()).toBe(500);
  });

  it('merges with maps of ids within half of the memory budget, since the memory of the system is unknown', () => {
    expect(idMapBytes(500)).toBe(250);
  });

  it('stores chunks in memory', async() => {
    const quads: RDF.Quad[] = await (await HdtDocument.fromBuffer(readAsset('lists.hdt'))).match().toArray();
    const parts: Uint8Array[] = [];
    for await (const part of serializeHdt(quads, { memoryBudget: 5_000 })) {
      parts.push(part);
    }
    const document = await HdtDocument.fromBuffer(new Uint8Array(Buffer.concat(parts)));
    expect(document.triples.numTriples).toBe(quads.length);
  });
});
