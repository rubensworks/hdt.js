import { popcount32 } from '../../lib/util/Bits';
import { onesCounter } from '../../lib/util/OnesCounter';

describe('onesCounter', () => {
  it('counts the ones of 64-bit words in its memory', () => {
    const counter = onesCounter()!;
    expect(onesCounter()).toBe(counter);
    expect(counter.bytes.length).toBeGreaterThanOrEqual(1_048_584);
    const words = new Uint32Array(counter.bytes.buffer, 0, 64);
    let expected = 0;
    for (let i = 0; i < words.length; i++) {
      words[i] = Math.imul(i + 1, 0x9E3779B1) >>> 0;
      expected += popcount32(words[i]);
    }
    words[63] = 0xFFFFFFFF;
    expected += 32 - popcount32(Math.imul(64, 0x9E3779B1) >>> 0);
    expect(counter.count(0, 32)).toBe(expected);
    expect(counter.count(8, 0)).toBe(0);
  });

  it('is undefined if WebAssembly can not be used', () => {
    const webAssembly = globalThis.WebAssembly;
    try {
      (<{ WebAssembly: unknown }> <unknown> globalThis).WebAssembly = undefined;
      jest.isolateModules(() => {
        const isolated = <typeof import('../../lib/util/OnesCounter')> require('../../lib/util/OnesCounter');
        expect(isolated.onesCounter()).toBeUndefined();
        expect(isolated.onesCounter()).toBeUndefined();
      });
    } finally {
      globalThis.WebAssembly = webAssembly;
    }
  });
});
