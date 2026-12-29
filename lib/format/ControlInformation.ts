import { crc16 } from '../util/Crc';
import { EndOfWindowError } from '../util/EndOfWindowError';
import { HdtFormatError } from '../util/HdtFormatError';

/**
 * Types of HDT control information.
 */
export enum ControlInformationType {
  unknown = 0,
  global = 1,
  header = 2,
  dictionary = 3,
  triples = 4,
  index = 5,
}

/**
 * The control information that precedes each HDT section.
 */
export interface IControlInformation {
  type: ControlInformationType;
  format: string;
  properties: Record<string, string>;
  /**
   * Number of bytes of the serialized control information.
   */
  byteLength: number;
}

const decoder = new TextDecoder();

function readNullTerminated(data: Uint8Array, position: number): number {
  const end = data.indexOf(0, position);
  if (end < 0) {
    throw new EndOfWindowError();
  }
  return end;
}

/**
 * Parse control information at the start of the given data.
 */
export function parseControlInformation(data: Uint8Array): IControlInformation {
  if (data.length < 5) {
    throw new EndOfWindowError();
  }
  if (data[0] !== 0x24 || data[1] !== 0x48 || data[2] !== 0x44 || data[3] !== 0x54) {
    throw new HdtFormatError('Invalid HDT control information: missing $HDT cookie');
  }
  const type: ControlInformationType = data[4];
  const formatEnd = readNullTerminated(data, 5);
  const format = decoder.decode(data.subarray(5, formatEnd));
  const propertiesEnd = readNullTerminated(data, formatEnd + 1);
  const properties: Record<string, string> = {};
  for (const entry of decoder.decode(data.subarray(formatEnd + 1, propertiesEnd)).split(';')) {
    const separator = entry.indexOf('=');
    if (separator >= 0) {
      properties[entry.slice(0, separator)] = entry.slice(separator + 1);
    }
  }
  const crcPosition = propertiesEnd + 1;
  if (data.length < crcPosition + 2) {
    throw new EndOfWindowError();
  }
  if (crc16(data, 0, crcPosition) !== (data[crcPosition] | (data[crcPosition + 1] << 8))) {
    throw new HdtFormatError('Invalid HDT control information: CRC mismatch');
  }
  return { type, format, properties, byteLength: crcPosition + 2 };
}

/**
 * Serialize control information.
 * @param type The type of section.
 * @param format The format of the section.
 * @param properties Properties, in the order in which they are serialized.
 */
export function serializeControlInformation(
  type: ControlInformationType,
  format: string,
  properties: Record<string, string>,
): Uint8Array {
  const encoder = new TextEncoder();
  const formatBytes = encoder.encode(format);
  const propertyBytes = encoder.encode(Object.entries(properties).map(([ key, value ]) => `${key}=${value};`).join(''));
  const data = new Uint8Array(4 + 1 + formatBytes.length + 1 + propertyBytes.length + 1 + 2);
  data.set([ 0x24, 0x48, 0x44, 0x54, type ]);
  data.set(formatBytes, 5);
  data.set(propertyBytes, 6 + formatBytes.length);
  const crcPosition = data.length - 2;
  const crc = crc16(data, 0, crcPosition);
  data[crcPosition] = crc & 0xFF;
  data[crcPosition + 1] = crc >>> 8;
  return data;
}
