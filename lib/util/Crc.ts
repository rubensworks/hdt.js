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

const CRC8_TABLE = makeCrc8Table();
const CRC16_TABLE = makeCrc16Table();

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
