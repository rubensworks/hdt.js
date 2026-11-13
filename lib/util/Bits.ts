/**
 * Number of set bits in a 32-bit integer.
 */
export function popcount32(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24;
}

/**
 * Index (0-31) of the lowest set bit in a non-zero 32-bit integer.
 */
export function lowestBit32(x: number): number {
  return 31 - Math.clz32(x & -x);
}

/**
 * Index (0-31) of the k-th (1-based) set bit in a 32-bit integer that has at least k set bits.
 */
export function selectInWord32(x: number, k: number): number {
  for (let i = 1; i < k; i++) {
    x &= x - 1;
  }
  return lowestBit32(x);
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
