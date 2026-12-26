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

/**
 * The tables of CRC-32C for slicing by 8, of which table k is the CRC of a byte followed by k zero bytes.
 */
function makeCrc32cTables(): Uint32Array {
  // Reflected Castagnoli polynomial 0x1EDC6F41
  const tables = new Uint32Array(8 * 256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0x82F63B78 : crc >>> 1;
    }
    tables[i] = crc;
  }
  for (let i = 256; i < tables.length; i++) {
    const previous = tables[i - 256];
    tables[i] = (previous >>> 8) ^ tables[previous & 0xFF];
  }
  return tables;
}

const CRC8_TABLE = makeCrc8Table();
const CRC16_TABLE = makeCrc16Table();
const CRC32C_TABLES = makeCrc32cTables();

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
 * Continue a CRC-32C, before its final inversion, with data, 8 bytes at once.
 */
function updateCrc32c(value: number, data: Uint8Array, start: number, end: number): number {
  const tables = CRC32C_TABLES;
  let crc = value;
  let i = start;
  for (const last = end - 8; i <= last; i += 8) {
    const word = crc ^ (data[i] | (data[i + 1] << 8) | (data[i + 2] << 16) | (data[i + 3] << 24));
    crc = tables[1792 + (word & 0xFF)] ^ tables[1536 + ((word >>> 8) & 0xFF)] ^
      tables[1280 + ((word >>> 16) & 0xFF)] ^ tables[1024 + (word >>> 24)] ^
      tables[768 + data[i + 4]] ^ tables[512 + data[i + 5]] ^ tables[256 + data[i + 6]] ^ tables[data[i + 7]];
  }
  for (; i < end; i++) {
    crc = tables[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return crc;
}

/**
 * CRC-32C, as used by HDT for data of sections.
 */
export function crc32c(data: Uint8Array, start: number, end: number): number {
  return (updateCrc32c(0xFFFFFFFF, data, start, end) ^ 0xFFFFFFFF) >>> 0;
}

/**
 * A CRC-32C of data that is given in parts.
 */
export class Crc32c {
  private crc = 0xFFFFFFFF;

  public update(data: Uint8Array): void {
    this.crc = updateCrc32c(this.crc, data, 0, data.length);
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
