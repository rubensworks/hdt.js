import { ensure, growable } from '../../lib/write/growable';

describe('growable', () => {
  it('grows buffers up to their maximum', () => {
    const buffer = growable(4, 16);
    ensure(buffer, 2, 'too many');
    expect(buffer.byteLength).toBe(4);
    ensure(buffer, 10, 'too many');
    expect(buffer.byteLength).toBe(10);
    ensure(buffer, 16, 'too many');
    expect(buffer.byteLength).toBe(16);
    expect(() => ensure(buffer, 17, 'too many')).toThrow('too many');
  });

  it('grows buffers that other threads grew meanwhile', () => {
    const buffer = growable(4, 64);
    const { grow } = <any> SharedArrayBuffer.prototype;
    // Another thread grows it past the requested length while this one tries
    Object.defineProperty(buffer, 'grow', { value(bytes: number) {
      grow.call(buffer, 32);
      grow.call(buffer, bytes);
    } });
    ensure(buffer, 8, 'too many');
    expect(buffer.byteLength).toBe(32);
  });

  it('reports errors of growing that are not caused by other threads', () => {
    const buffer = growable(4, 64);
    Object.defineProperty(buffer, 'grow', { value() {
      throw new RangeError('out of memory');
    } });
    expect(() => ensure(buffer, 8, 'too many')).toThrow('out of memory');
  });
});
