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

/**
 * CRC-32C computed bit by bit.
 */
function referenceCrc32c(data: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0x82F63B78 : crc >>> 1;
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

const RANDOM = new Uint8Array(1_000).map((value, i) => ((i * 2_654_435_761) >>> 13) & 0xFF);

describe('crc32c', () => {
  it('computes CRC-32C', () => {
    expect(crc32c(CHECK, 0, CHECK.length)).toBe(0xE3069283);
    expect(crc32cBytes(CHECK)).toEqual(new Uint8Array([ 0x83, 0x92, 0x06, 0xE3 ]));
  });

  it('computes over ranges of any length', () => {
    for (const [ start, end ] of [[ 0, 0 ], [ 0, 7 ], [ 0, 8 ], [ 3, 20 ], [ 1, 1_000 ], [ 0, 1_000 ]]) {
      expect(crc32c(RANDOM, start, end)).toBe(referenceCrc32c(RANDOM.subarray(start, end)));
    }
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

  it('computes CRC-32C of parts of any length', () => {
    const crc = new Crc32c();
    for (let start = 0, length = 1; start < RANDOM.length; start += length, length++) {
      crc.update(RANDOM.subarray(start, start + length));
    }
    expect(crc.bytes()).toEqual(crc32cBytes(RANDOM));
  });
});
