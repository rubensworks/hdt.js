import type { IByteSource } from './IByteSource';

// Bytes read speculatively from each source in the current turn
const spent = new WeakMap<IByteSource, number>();

/**
 * The read costs of a source that the speculative reads of a turn may read together.
 * On WatDiv and BSBM over 50 ms and 100 Mbit/s, 1 and 4 made some queries slower than separate budgets per lookup,
 * and 8 made none slower.
 */
export const SPECULATIVE_READ_COSTS = 8;

/**
 * If the given number of bytes may be read speculatively from a source, in which case they are counted.
 * Reads that start in the same turn are parallel, so they save round trips together rather than each,
 * and share one budget per source.
 */
export function speculate(source: IByteSource, bytes: number): boolean {
  if (!source.readCost) {
    return false;
  }
  const cost = source.readCost * SPECULATIVE_READ_COSTS;
  let total = spent.get(source);
  if (total === undefined) {
    total = 0;
    queueMicrotask(() => spent.delete(source));
  }
  if (total + bytes > cost) {
    spent.set(source, total);
    return false;
  }
  spent.set(source, total + bytes);
  return true;
}
