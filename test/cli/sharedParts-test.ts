import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { IPiece } from '../../lib/cli/parts';
import type { ISharedMessage, ISharedPartTask } from '../../lib/cli/sharedParts';
import { BLOCKED, collectPieces, GENERATION, writeSharedChunk } from '../../lib/cli/sharedParts';
import { buildSharedHdt, OBJECT, PREDICATE, SUBJECT } from '../../lib/write/buildSharedHdt';
import { SharedTermTable } from '../../lib/write/SharedTermTable';
import { SharedTriples } from '../../lib/write/SharedTriples';
import { temporaryDirectory } from './util';

function lines(count: number): string {
  let text = '';
  for (let i = 0; i < count; i++) {
    text += `<http://ex.org/s${Math.floor(i / 3)}> <http://ex.org/p${i % 4}> "${i % 10}" .\n`;
  }
  return text;
}

async function collect(chunks: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const chunk of chunks) {
    parts.push(Buffer.from(chunk));
  }
  return Buffer.concat(parts);
}

describe('sharedParts', () => {
  let directory: string;
  let remove: () => Promise<void>;
  let pieces: IPiece[];

  beforeEach(async() => {
    [ directory, remove ] = await temporaryDirectory();
    const data = join(directory, 'data.nt');
    // More than a batch of triples
    const text = lines(30_000);
    await writeFile(data, text);
    pieces = [{ input: data, start: 0, end: Buffer.byteLength(text) }];
  });

  afterEach(async() => {
    jest.useRealTimers();
    await remove();
  });

  function task(memoryBudget: number): ISharedPartTask {
    return {
      generations: [ 0, 1 ].map(() => ({ table: SharedTermTable.allocate(), triples: SharedTriples.allocate() })),
      state: new SharedArrayBuffer(8),
      memoryBudget,
      inputOptions: { command: 'create' },
    };
  }

  function count(shared: ISharedPartTask, generation: number, last: Parameters<SharedTriples['count']>[0]): number {
    return new SharedTriples(shared.generations[generation % 2].triples).count(last);
  }

  it('collects nothing without pieces', async() => {
    const send = jest.fn();
    await expect(collectPieces(task(1_000_000_000), async() => undefined, send)).resolves.toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it('collects the triples of pieces into the first generation', async() => {
    const shared = task(1_000_000_000);
    const send = jest.fn();
    const { generation, last } = (await collectPieces(shared, async() => pieces.shift(), send))!;
    expect(send).not.toHaveBeenCalled();
    expect(generation).toBe(0);
    // Subjects, predicates, and objects
    expect(new SharedTermTable(shared.generations[0].table).size).toBe(10_000 + 4 + 10);
    expect(count(shared, 0, [ last ])).toBe(30_000);
  });

  it('reports full generations, and moves on to the next one once the main thread starts it', async() => {
    const shared = task(1);
    const state = new Int32Array(shared.state);
    let counted = 0;
    const messages: ISharedMessage[] = [];
    const send = (message: ISharedMessage): void => {
      messages.push(message);
      // As the main thread does
      if (message.full === undefined) {
        const { generation, last } = message.switched!;
        counted += count(shared, generation, [ last ]);
        new SharedTermTable(shared.generations[generation % 2].table).clear();
        new SharedTriples(shared.generations[generation % 2].triples).clear();
      } else {
        Atomics.store(state, GENERATION, message.full + 1);
      }
    };
    const { generation, last } = (await collectPieces(shared, async() => pieces.shift(), send))!;
    expect(generation).toBeGreaterThan(2);
    expect(messages.slice(0, 3)).toEqual([
      { full: 0 },
      { switched: { generation: 0, last: expect.anything() }},
      { full: 1 },
    ]);
    expect(counted + count(shared, generation, [ last ])).toBe(30_000);
  });

  it('reports to have left the first generation if it starts in a later one', async() => {
    const shared = task(1_000_000_000);
    const state = new Int32Array(shared.state);
    state[GENERATION] = 1;
    const send = jest.fn();
    const { generation, last } = (await collectPieces(shared, async() => pieces.shift(), send))!;
    expect(send.mock.calls).toEqual([[{ switched: { generation: 0, last: { block: -1, used: 4_096 }}}]]);
    expect(generation).toBe(1);
    expect(new SharedTriples(shared.generations[0].triples).capacity).toBe(0);
    expect(count(shared, 1, [ last ])).toBe(30_000);
  });

  it('waits while the current generation is full', async() => {
    const shared = task(1_000_000_000);
    const state = new Int32Array(shared.state);
    state[BLOCKED] = 1;
    // Another thread starts the next generation a while later
    const worker = new Worker(`
      const { parentPort, workerData } = require('node:worker_threads');
      const state = new Int32Array(workerData);
      parentPort.postMessage('started');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
      Atomics.store(state, ${BLOCKED}, 0);
      Atomics.store(state, ${GENERATION}, 1);
      Atomics.notify(state, ${GENERATION});
    `, { eval: true, workerData: shared.state });
    await new Promise(resolve => worker.once('message', resolve));
    const send = jest.fn();
    const { generation, last } = (await collectPieces(shared, async() => pieces.shift(), send))!;
    await worker.terminate();
    expect(send.mock.calls).toEqual([[{ switched: { generation: 0, last: { block: -1, used: 4_096 }}}]]);
    expect(generation).toBe(1);
    expect(count(shared, 1, [ last ])).toBe(30_000);
  });

  it('writes chunks of generations', async() => {
    // Both files get the current time in their header, so only Date is faked
    jest.useFakeTimers({
      now: new Date('2026-01-01T00:00:00Z'),
      doNotFake: [
        'hrtime',
        'nextTick',
        'performance',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'setImmediate',
        'clearImmediate',
        'setInterval',
        'clearInterval',
        'setTimeout',
        'clearTimeout',
      ],
    });
    const generation = { table: SharedTermTable.allocate(), triples: SharedTriples.allocate() };
    const table = new SharedTermTable(generation.table);
    const triples = new SharedTriples(generation.triples);
    for (let i = 0; i < 100; i++) {
      const subject = table.add(`http://ex.org/s${i % 7}`);
      table.setRole(subject, SUBJECT);
      const predicate = table.add(`http://ex.org/p${i % 3}`);
      table.setRole(predicate, PREDICATE);
      const object = table.add(`"${i}"`);
      table.setRole(object, OBJECT);
      triples.add(subject, predicate, object);
    }
    const output = join(directory, 'chunk.hdt');
    await writeSharedChunk({ generation, last: [ triples.last ], output });
    await expect(readFile(output)).resolves
      .toEqual(await collect(buildSharedHdt({ table }, triples, [ triples.last ], {}, true)));
  });
});
