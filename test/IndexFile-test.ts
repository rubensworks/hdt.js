import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeAtomicallyAt } from '../lib/dataset/files';
import { HdtDocument } from '../lib/HdtDocument';
import { TripleDeletions } from '../lib/triples/TripleDeletions';
import { runStepsSynchronously } from '../lib/util/Steps';
import { ASSETS } from './util';

async function serializedIndex(document: HdtDocument): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of document.serializeIndex()) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

describe('Index files of local HDT files', () => {
  let directory: string;
  let path: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'hdt-index-file-'));
    path = join(directory, 'synthetic.hdt');
    copyFileSync(join(ASSETS, 'synthetic.hdt'), path);
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it.each([
    [ 'when it is requested', (document: HdtDocument) => document.getIndex() ],
    [ 'synchronously when it is searched', (document: HdtDocument) => runStepsSynchronously(document.indexSteps()) ],
  ])('writes an index that is generated %s, and uses it when opened again', async(_, generate) => {
    const document = await HdtDocument.fromFile(path);
    await expect(document.indexStored()).resolves.toBe(false);
    await generate(document);
    await expect(document.indexStored()).resolves.toBe(true);
    expect(readFileSync(`${path}.index.v1-1`)).toEqual(await serializedIndex(document));
    await document.close();
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);

    const reopened = await HdtDocument.fromFile(path);
    await reopened.getIndex();
    await expect(reopened.indexStored()).resolves.toBe(false);
    await reopened.close();
  });

  it('writes an index that is generated asynchronously', async() => {
    const document = await HdtDocument.fromFile(path, { syncReads: false });
    await document.getIndex();
    await expect(document.indexStored()).resolves.toBe(true);
    expect(readFileSync(`${path}.index.v1-1`)).toEqual(await serializedIndex(document));
    await document.close();
  });

  it('tells views with deletions when the index of their document is stored', async() => {
    const document = await HdtDocument.fromFile(path);
    const view = document.withDeletions(await TripleDeletions.create(document.triples, [ 0 ]));
    await view.getIndex();
    await expect(view.indexStored()).resolves.toBe(true);
    await document.close();
  });

  it.each([
    [ 'writing is disabled', { writeIndex: false }],
    [ 'reading an index is disabled', { index: <const> false }],
  ])('does not write an index if %s', async(_, options) => {
    const document = await HdtDocument.fromFile(path, options);
    await document.getIndex();
    await expect(document.indexStored()).resolves.toBe(false);
    await document.close();
    expect(readdirSync(directory)).toEqual([ 'synthetic.hdt' ]);
  });

  it('uses the generated index if it can not be written, without leaving files', async() => {
    // A directory can not be replaced by the index file
    mkdirSync(`${path}.index.v1-1`);
    writeFileSync(join(`${path}.index.v1-1`, 'other'), '');
    const document = await HdtDocument.fromFile(path);
    await expect(document.getIndex()).resolves.toBeDefined();
    await expect(document.indexStored()).resolves.toBe(false);
    await document.close();
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
  });

  it('stores generated indexes in the given way', async() => {
    const stored: Uint8Array[] = [];
    const document = await HdtDocument.fromFile(path, {
      async storeIndex(chunks) {
        for await (const chunk of chunks) {
          stored.push(chunk);
        }
      },
    });
    await document.getIndex();
    await expect(document.indexStored()).resolves.toBe(true);
    expect(Buffer.concat(stored)).toEqual(await serializedIndex(document));
    expect(readdirSync(directory)).toEqual([ 'synthetic.hdt' ]);
  });

  it('generates indexes on disk when opening, if generating them in memory would take too much', async() => {
    const document = await HdtDocument.fromFile(path, { indexMemoryLimit: 0, indexMemoryBudget: 100 });
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
    const reference = await HdtDocument.fromBuffer(readFileSync(path), { index: false });
    expect(readFileSync(`${path}.index.v1-1`)).toEqual(await serializedIndex(reference));
    await document.getIndex();
    // The index was read, not generated
    await expect(document.indexStored()).resolves.toBe(false);
    await document.close();
  });

  it('generates indexes on disk when opening, if they would not fit in the memory limit of the process', async() => {
    // As in a container with a memory limit
    const constrainedMemory = jest.spyOn(process, 'constrainedMemory').mockReturnValue(1);
    try {
      const document = await HdtDocument.fromFile(path, { indexMemoryBudget: 100 });
      expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
      await document.close();
    } finally {
      constrainedMemory.mockRestore();
    }
  });

  it('does not generate indexes on disk if they fit in memory, or may not be written', async() => {
    const optionsList = [{}, { writeIndex: false, indexMemoryLimit: 0 }, { generateIndex: false, indexMemoryLimit: 0 }];
    for (const options of optionsList) {
      const document = await HdtDocument.fromFile(path, options);
      expect(readdirSync(directory)).toEqual([ 'synthetic.hdt' ]);
      await document.close();
    }
  });

  it('generates indexes in memory if they can not be written on disk', async() => {
    mkdirSync(`${path}.index.v1-1`);
    writeFileSync(join(`${path}.index.v1-1`, 'other'), '');
    const document = await HdtDocument.fromFile(path, { indexMemoryLimit: 0 });
    await expect(document.getIndex()).resolves.toBeDefined();
    await document.close();
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
  });

  it('generates index files of documents', async() => {
    const document = await HdtDocument.fromFile(path, { writeIndex: false });
    await document.generateIndexFile(join(directory, 'index'));
    expect(readFileSync(join(directory, 'index'))).toEqual(await serializedIndex(document));
    await document.close();
  });

  it('removes files of which writing fails', async() => {
    await expect(writeAtomicallyAt(join(directory, 'failing'), async(write) => {
      write(new Uint8Array([ 1 ]), 0);
      throw new Error('failure');
    })).rejects.toThrow('failure');
    expect(readdirSync(directory)).toEqual([ 'synthetic.hdt' ]);
  });
});
