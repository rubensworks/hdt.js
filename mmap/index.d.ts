/**
 * Map a file read-only, followed by the given number of zero bytes, which can be read without faults.
 * The ArrayBuffer can not be detached or transferred, and does not count as memory that V8 allocated.
 * The mapping stays valid until the returned ArrayBuffer is garbage collected,
 * so the file must not be truncated or overwritten in place meanwhile, which would crash the process when read.
 * Throws if the file can not be mapped.
 * @param descriptor An open file descriptor, which can be closed afterwards.
 * @param padding The number of zero bytes after the file.
 */
export function map(descriptor: number, padding: number): ArrayBuffer;

/**
 * Advise how a range of a mapping will be read: 'random' if it is read at random, which disables read-ahead,
 * or 'load' to read it into memory now.
 * @param mapping A mapping returned by `map`.
 * @param offset Start of the range.
 * @param length Length of the range.
 * @param advice The advice.
 */
export function advise(mapping: ArrayBuffer, offset: number, length: number, advice: 'random' | 'load'): void;
