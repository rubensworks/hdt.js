// Writes HDT files in a worker thread for hdt-js create, of pieces of inputs or of triples in shared memory,
// or collects pieces into shared memory
import { parentPort, workerData } from 'node:worker_threads';
import type { IPartTask, IPiece } from './parts';
import { serializeError, writePieces } from './parts';
import type { ISharedChunkTask, ISharedPartTask } from './sharedParts';
import { collectPieces, writeSharedChunk } from './sharedParts';

const port = parentPort!;

function next(): Promise<IPiece | undefined> {
  return new Promise<IPiece | undefined>((resolve) => {
    port.once('message', resolve);
    port.postMessage({ next: true });
  });
}

function fail(error: Error): void {
  port.postMessage({ error: serializeError(error) });
}

if ('chunks' in workerData) {
  // Writes the chunks that it is sent, one at a time
  port.on('message', (task: ISharedChunkTask) => {
    writeSharedChunk(task).then(() => port.postMessage({ written: true }), fail);
  });
} else if ('generations' in workerData) {
  collectPieces(<ISharedPartTask> workerData, next, message => port.postMessage(message)).then(
    collected => port.postMessage({ collected, written: collected !== undefined }),
    fail,
  );
} else {
  writePieces(<IPartTask> workerData, next).then(written => port.postMessage({ written }), fail);
}
