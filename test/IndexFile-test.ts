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

const WITH_COUNTS = [ 'synthetic.hdt', 'synthetic.hdt.counts', 'synthetic.hdt.index.v1-1' ];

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
    expect(readFileSync(`${path}.counts`)).toEqual(Buffer.from(await document.serializeCounts()));
    await document.close();
    expect(readdirSync(directory).sort()).toEqual(WITH_COUNTS);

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
    // The counts file is still written
    expect(readdirSync(directory).sort()).toEqual(WITH_COUNTS);
  });

  it('does not write a counts file if that is disabled', async() => {
    const document = await HdtDocument.fromFile(path, { writeCounts: false });
    await document.getIndex();
    await expect(document.indexStored()).resolves.toBe(true);
    await document.close();
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
  });

  it('uses the generated index if its counts file can not be written', async() => {
    mkdirSync(`${path}.counts`);
    writeFileSync(join(`${path}.counts`, 'other'), '');
    const document = await HdtDocument.fromFile(path);
    await document.getIndex();
    await expect(document.indexStored()).resolves.toBe(true);
    await document.close();
    expect(readdirSync(`${path}.counts`)).toEqual([ 'other' ]);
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
    expect(readdirSync(directory).sort()).toEqual(WITH_COUNTS);
    const reference = await HdtDocument.fromBuffer(readFileSync(path), { index: false });
    expect(readFileSync(`${path}.index.v1-1`)).toEqual(await serializedIndex(reference));
    expect(readFileSync(`${path}.counts`)).toEqual(Buffer.from(await reference.serializeCounts()));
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
      expect(readdirSync(directory).sort()).toEqual(WITH_COUNTS);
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
    expect(readdirSync(directory).sort()).toEqual(WITH_COUNTS);
  });

  it('generates indexes on disk when opening without counts file if it can not be written', async() => {
    mkdirSync(`${path}.counts`);
    writeFileSync(join(`${path}.counts`, 'other'), '');
    const document = await HdtDocument.fromFile(path, { indexMemoryLimit: 0, indexMemoryBudget: 100 });
    await expect(document.indexStored()).resolves.toBe(false);
    await document.close();
    expect(readdirSync(`${path}.counts`)).toEqual([ 'other' ]);
  });

  it('generates indexes on disk when opening without counts file if that is disabled', async() => {
    const document = await HdtDocument.fromFile(path, { indexMemoryLimit: 0, writeCounts: false });
    await document.close();
    expect(readdirSync(directory).sort()).toEqual([ 'synthetic.hdt', 'synthetic.hdt.index.v1-1' ]);
  });

  it('generates index files of documents, counting the distinct terms of predicates', async() => {
    const document = await HdtDocument.fromFile(path, { writeIndex: false, generateIndex: false });
    // Views count for their document
    const view = document.withDeletions(undefined);
    await view.generateIndexFile(join(directory, 'index'));
    const reference = await HdtDocument.fromFile(path, { writeIndex: false });
    expect(readFileSync(join(directory, 'index'))).toEqual(await serializedIndex(reference));
    // Without index, the counts are those of writing the index
    await expect(document.getIndex()).resolves.toBeUndefined();
    const expected = await reference.serializeCounts();
    await expect(document.serializeCounts()).resolves.toEqual(expected);
    await expect(view.serializeCounts()).resolves.toEqual(expected);
    await document.close();
    await reference.close();
  });

  it('removes files of which writing fails', async() => {
    await expect(writeAtomicallyAt(join(directory, 'failing'), async(write) => {
      write(new Uint8Array([ 1 ]), 0);
      throw new Error('failure');
    })).rejects.toThrow('failure');
    expect(readdirSync(directory)).toEqual([ 'synthetic.hdt' ]);
  });
});
