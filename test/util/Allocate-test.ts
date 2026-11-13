import { allocateFloat64Array, allocateUint8Array } from '../../lib/util/Allocate';

describe('Allocate', () => {
  it('allocates small arrays as views on shared buffers', () => {
    const a = allocateFloat64Array(10);
    const b = allocateFloat64Array(10);
    expect(a.buffer).toBe(b.buffer);
    expect(b.byteOffset - a.byteOffset).toBe(80);
    expect([ ...a ]).toEqual(Array.from({ length: 10 }, () => 0));
    const c = allocateUint8Array(3);
    const d = allocateUint8Array(3);
    expect(d.byteOffset - c.byteOffset).toBe(8);
  });

  it('allocates large arrays separately', () => {
    expect(allocateFloat64Array(100_000).byteOffset).toBe(0);
    expect(allocateUint8Array(100_000).byteOffset).toBe(0);
  });

  it('allocates new shared buffers when full', () => {
    const first = allocateUint8Array(8);
    for (let i = 0; i < 20; i++) {
      allocateUint8Array(65_536);
    }
    expect(allocateUint8Array(8).buffer).not.toBe(first.buffer);
  });
});
