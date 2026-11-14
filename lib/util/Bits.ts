/**
 * Number of set bits in a 32-bit integer.
 */
export function popcount32(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24;
}

/**
 * Index of the 32-bit word that contains the given bit, which is exact for all safe integers,
 * unlike `position >>> 5`, which wraps at 2^32.
 */
export function wordOf(position: number): number {
  return (position - (position & 31)) / 32;
}

/**
 * Index (0-31) of the lowest set bit in a non-zero 32-bit integer.
 */
export function lowestBit32(x: number): number {
  return 31 - Math.clz32(x & -x);
}

// Number of set bits per byte, and the index of the k-th set bit per byte at (k - 1) * 256 + byte
const POPCOUNT_8 = new Uint8Array(256);
const SELECT_8 = new Uint8Array(8 * 256);
for (let byte = 0; byte < 256; byte++) {
  let count = 0;
  for (let bit = 0; bit < 8; bit++) {
    if (byte & (1 << bit)) {
      SELECT_8[(count * 256) + byte] = bit;
      count++;
    }
  }
  POPCOUNT_8[byte] = count;
}

/**
 * Index (0-31) of the k-th (1-based) set bit in a 32-bit integer that has at least k set bits.
 */
export function selectInWord32(x: number, k: number): number {
  let position = 0;
  let count = POPCOUNT_8[x & 0xFF];
  while (count < k) {
    k -= count;
    x >>>= 8;
    position += 8;
    count = POPCOUNT_8[x & 0xFF];
  }
  return position + SELECT_8[((k - 1) * 256) + (x & 0xFF)];
}

/**
 * Number of bits needed to represent the given non-negative number.
 */
export function bitsFor(value: number): number {
  let bits = 0;
  while (value >= 1) {
    value = Math.floor(value / 2);
    bits++;
  }
  return bits;
}
