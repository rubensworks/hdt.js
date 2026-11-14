// Maximum size of chunks of serialized data, as Node.js writes at most 2 GiB at once
const MAX_CHUNK_SIZE = 1_073_741_824;

/**
 * Split bytes into views of at most the given size, so that each can be written at once.
 */
export function splitBytes(bytes: Uint8Array, size = MAX_CHUNK_SIZE): Uint8Array[] {
  if (bytes.length <= size) {
    return [ bytes ];
  }
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.length; offset += size) {
    chunks.push(bytes.subarray(offset, offset + size));
  }
  return chunks;
}
