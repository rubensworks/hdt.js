/**
 * A SharedArrayBuffer that can grow, which ES2024 added.
 */
interface IGrowableBuffer extends SharedArrayBuffer {
  readonly maxByteLength: number;
  grow: (bytes: number) => void;
}

/**
 * A shared buffer that can grow in place up to the given number of bytes, of which only the address space is reserved.
 */
export function growable(bytes: number, maxBytes: number): SharedArrayBuffer {
  return new (<new(bytes: number, options: { maxByteLength: number }) => SharedArrayBuffer> SharedArrayBuffer)(
    bytes,
    { maxByteLength: maxBytes },
  );
}

/**
 * Grow a buffer of `growable` to at least the given number of bytes, which other threads may do at the same time.
 * @param shared The buffer.
 * @param bytes The number of bytes.
 * @param message The message of the error if the buffer can not hold that many bytes.
 */
export function ensure(shared: SharedArrayBuffer, bytes: number, message: string): void {
  const buffer = <IGrowableBuffer> shared;
  if (bytes > buffer.maxByteLength) {
    throw new Error(message);
  }
  // The length is read once per attempt, as other threads may grow the buffer in between two reads
  for (let before = buffer.byteLength; before < bytes; before = buffer.byteLength) {
    try {
      buffer.grow(bytes);
    } catch (error: unknown) {
      // Unless another thread grew it meanwhile
      if (buffer.byteLength === before) {
        throw error;
      }
    }
  }
}
