import { Crc32c, crc16, crc32c, crc32cBytes, crc8 } from '../../lib/util/Crc';

const CHECK = new TextEncoder().encode('123456789');

describe('crc8', () => {
  it('computes CRC-8-CCITT', () => {
    expect(crc8(CHECK, 0, CHECK.length)).toBe(0xF4);
  });

  it('computes over a range', () => {
    expect(crc8(new Uint8Array([ 9, ...CHECK, 9 ]), 1, CHECK.length + 1)).toBe(0xF4);
  });
});

describe('crc16', () => {
  it('computes CRC-16-ANSI', () => {
    expect(crc16(CHECK, 0, CHECK.length)).toBe(0xBB3D);
  });
});

describe('crc32c', () => {
  it('computes CRC-32C', () => {
    expect(crc32c(CHECK, 0, CHECK.length)).toBe(0xE3069283);
    expect(crc32cBytes(CHECK)).toEqual(new Uint8Array([ 0x83, 0x92, 0x06, 0xE3 ]));
  });
});

describe('Crc32c', () => {
  it('computes CRC-32C of data in parts', () => {
    const crc = new Crc32c();
    crc.update(CHECK.subarray(0, 4));
    crc.update(CHECK.subarray(4));
    expect(crc.bytes()).toEqual(crc32cBytes(CHECK));
    expect(new Crc32c().bytes()).toEqual(crc32cBytes(new Uint8Array(0)));
  });
});
