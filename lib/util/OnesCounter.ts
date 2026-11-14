/**
 * A counter of ones in memory of WebAssembly, of which the popcount instruction makes scanning bitmaps several times
 * faster than in JavaScript. It is only worth it for large amounts of data per call.
 */
export interface IOnesCounter {
  /**
   * The memory of the counter, of at least 1 MiB and 8 bytes.
   */
  readonly bytes: Uint8Array;
  /**
   * Count the ones in the given number of 64-bit words from the given byte offset in the memory.
   */
  readonly count: (offset: number, words: number) => number;
}

/**
 * The WebAssembly module of the counter, in base64, of which this is the text format:
 * (module
 *   (memory (export "memory") 17)
 *   (func (export "count") (param $offset i32) (param $words i32) (result i32)
 *     (local $total i64)
 *     (block (loop
 *       (br_if 1 (i32.eqz (local.get $words)))
 *       (local.set $total (i64.add (local.get $total) (i64.popcnt (i64.load (local.get $offset)))))
 *       (local.set $offset (i32.add (local.get $offset) (i32.const 8)))
 *       (local.set $words (i32.sub (local.get $words) (i32.const 1)))
 *       (br 0)))
 *     (i32.wrap_i64 (local.get $total))))
 */
const MODULE = Uint8Array.from(
  atob('AGFzbQEAAAABBwFgAn9/AX8DAgEABQMBABEHEgIFY291bnQAAAZtZW1vcnkCAAov' +
    'AS0BAX4CQANAIAFFDQEgAiAAKQMAe3whAiAAQQhqIQAgAUEBayEBDAALCyACpws='),
  char => char.codePointAt(0)!,
);

let counter: IOnesCounter | null | undefined;

/**
 * The counter of ones, created on first use,
 * or undefined if WebAssembly can not be used, such as under some content security policies.
 */
export function onesCounter(): IOnesCounter | undefined {
  if (counter === undefined) {
    try {
      const exports = <{ memory: WebAssembly.Memory; count: IOnesCounter['count'] }>
        new WebAssembly.Instance(new WebAssembly.Module(MODULE)).exports;
      counter = { bytes: new Uint8Array(exports.memory.buffer), count: exports.count };
    } catch {
      counter = null;
    }
  }
  return counter ?? undefined;
}
