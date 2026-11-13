/**
 * Compare strings in the order of their UTF-8 bytes, which is the order of their code points.
 * This differs from the UTF-16 order of JavaScript string comparison for code points above U+FFFF,
 * of which the surrogates sort before U+E000 to U+FFFF in UTF-16.
 */
export function compareUtf8(left: string, right: string): number {
  const length = Math.min(left.length, right.length);
  for (let i = 0; i < length; i++) {
    // At the first difference, this is the code point of a surrogate pair, or a code unit within the same pair
    const a = left.codePointAt(i)!;
    const b = right.codePointAt(i)!;
    if (a !== b) {
      return a - b;
    }
  }
  return left.length - right.length;
}

/**
 * Sort strings in the order of their UTF-8 bytes, in place.
 */
export function sortUtf8(strings: string[]): string[] {
  // The native order is the same, unless strings contain both code points above U+FFFF and of U+E000 to U+FFFF
  const supplementary = strings.some(value => /[\u{10000}-\u{10FFFF}]/u.test(value));
  const high = supplementary && strings.some(value => /[\uE000-\uFFFF]/u.test(value));
  return high ? strings.sort(compareUtf8) : strings.sort();
}
