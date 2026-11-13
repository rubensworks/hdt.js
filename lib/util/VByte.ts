import { EndOfWindowError } from './EndOfWindowError';

/**
 * Result holder for VByte decoding, to avoid allocations.
 */
export interface IVByteResult {
  value: number;
  position: number;
}

/**
 * Decode an HDT VByte at the given position.
 * HDT stores 7 bits per byte, least significant first, and marks the last byte with the high bit.
 * Throws an EndOfWindowError if the buffer ends before the terminating byte.
 */
export function decodeVByte(data: Uint8Array, position: number, result: IVByteResult): IVByteResult {
  let value = 0;
  let multiplier = 1;
  for (;;) {
    if (position >= data.length) {
      throw new EndOfWindowError();
    }
    const byte = data[position++];
    value += (byte & 0x7F) * multiplier;
    if (byte & 0x80) {
      break;
    }
    multiplier *= 128;
  }
  result.value = value;
  result.position = position;
  return result;
}

/**
 * Append an HDT VByte of the given value to the given bytes.
 */
export function encodeVByte(value: number, bytes: number[]): void {
  while (value >= 128) {
    bytes.push(value % 128);
    value = Math.floor(value / 128);
  }
  bytes.push(value | 0x80);
}
