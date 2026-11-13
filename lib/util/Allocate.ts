// Typed arrays that do not fit in the JavaScript heap (more than 64 bytes in V8) are slow to allocate,
// so small ones are created as views on larger shared buffers, which are never reused.
const SLAB_SIZE = 1_048_576;
const MAX_SLAB_ALLOCATION = SLAB_SIZE / 16;
let slab = new ArrayBuffer(SLAB_SIZE);
let slabOffset = 0;

function allocateBytes(byteLength: number): [ ArrayBuffer, number ] {
  if (slabOffset + byteLength > SLAB_SIZE) {
    slab = new ArrayBuffer(SLAB_SIZE);
    slabOffset = 0;
  }
  const offset = slabOffset;
  // Keep offsets aligned to 8 bytes
  slabOffset += Math.ceil(byteLength / 8) * 8;
  return [ slab, offset ];
}

/**
 * Allocate a zero-filled Float64Array.
 */
export function allocateFloat64Array(length: number): Float64Array {
  if (length * 8 > MAX_SLAB_ALLOCATION) {
    return new Float64Array(length);
  }
  const [ buffer, offset ] = allocateBytes(length * 8);
  return new Float64Array(buffer, offset, length);
}

/**
 * Allocate a zero-filled Uint8Array.
 */
export function allocateUint8Array(length: number): Uint8Array {
  if (length > MAX_SLAB_ALLOCATION) {
    return new Uint8Array(length);
  }
  const [ buffer, offset ] = allocateBytes(length);
  return new Uint8Array(buffer, offset, length);
}
