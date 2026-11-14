function makeCrc8Table(): Uint8Array {
  const table = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x80) ? ((crc << 1) ^ 0x07) & 0xFF : (crc << 1) & 0xFF;
    }
    table[i] = crc;
  }
  return table;
}

function makeCrc16Table(): Uint16Array {
  // Reflected polynomial 0x8005
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xA001 : crc >>> 1;
    }
    table[i] = crc;
  }
  return table;
}

function makeCrc32cTable(): Uint32Array {
  // Reflected Castagnoli polynomial 0x1EDC6F41
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0x82F63B78 : crc >>> 1;
    }
    table[i] = crc;
  }
  return table;
}

const CRC8_TABLE = makeCrc8Table();
const CRC16_TABLE = makeCrc16Table();
const CRC32C_TABLE = makeCrc32cTable();

/**
 * CRC-8-CCITT, as used by HDT for headers of sections.
 */
export function crc8(data: Uint8Array, start: number, end: number): number {
  let crc = 0;
  for (let i = start; i < end; i++) {
    crc = CRC8_TABLE[(crc ^ data[i]) & 0xFF];
  }
  return crc;
}

/**
 * CRC-16-ANSI, as used by HDT for control information.
 */
export function crc16(data: Uint8Array, start: number, end: number): number {
  let crc = 0;
  for (let i = start; i < end; i++) {
    crc = CRC16_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return crc;
}

/**
 * CRC-32C, as used by HDT for data of sections.
 */
export function crc32c(data: Uint8Array, start: number, end: number): number {
  let crc = 0xFFFFFFFF;
  for (let i = start; i < end; i++) {
    crc = CRC32C_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * A CRC-32C of data that is given in parts.
 */
export class Crc32c {
  private crc = 0xFFFFFFFF;

  public update(data: Uint8Array): void {
    let crc = this.crc;
    for (const byte of data) {
      crc = CRC32C_TABLE[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
    }
    this.crc = crc;
  }

  /**
   * The CRC of all parts, in little-endian order.
   */
  public bytes(): Uint8Array {
    const crc = (this.crc ^ 0xFFFFFFFF) >>> 0;
    return new Uint8Array([ crc & 0xFF, (crc >>> 8) & 0xFF, (crc >>> 16) & 0xFF, crc >>> 24 ]);
  }
}

/**
 * Serialize a CRC-32C of the given data in little-endian order.
 */
export function crc32cBytes(data: Uint8Array): Uint8Array {
  const crc = crc32c(data, 0, data.length);
  return new Uint8Array([ crc & 0xFF, (crc >>> 8) & 0xFF, (crc >>> 16) & 0xFF, crc >>> 24 ]);
}
