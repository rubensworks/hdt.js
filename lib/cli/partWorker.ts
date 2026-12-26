// Writes an HDT file of pieces of inputs in a worker thread, for hdt-js create
import { parentPort, workerData } from 'node:worker_threads';
import type { IPartTask, IPiece } from './parts';
import { serializeError, writePieces } from './parts';

const port = parentPort!;
writePieces(<IPartTask> workerData, () => new Promise<IPiece | undefined>((resolve) => {
  port.once('message', resolve);
  port.postMessage({ next: true });
})).then(
  written => port.postMessage({ written }),
  (error: Error) => port.postMessage({ error: serializeError(error) }),
);
