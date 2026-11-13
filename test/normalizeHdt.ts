import { parsePfcHeader } from '../lib/dictionary/PfcSection';
import { parseControlInformation } from '../lib/format/ControlInformation';
import { parseBitmapHeader } from '../lib/structure/Bitmap';
import { parseLogArrayHeader } from '../lib/structure/LogArray';
import { crc32c } from '../lib/util/Crc';

/**
 * Get the bytes of the dictionary and triples of an HDT file, in which unused bits after the values of
 * sequences and bitmaps are cleared, as hdt-cpp can leave them set.
 */
export function normalizedSections(hdt: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(hdt);
  let position = parseControlInformation(bytes).byteLength;
  const header = parseControlInformation(bytes.subarray(position));
  position += header.byteLength + Number(header.properties.length);
  const start = position;
  const clear = (dataStart: number, dataLength: number, bits: number): void => {
    const unused = (dataLength * 8) - bits;
    if (dataLength > 0 && unused > 0) {
      bytes[dataStart + dataLength - 1] &= 0xFF >>> unused;
    }
    const crc = crc32c(bytes, dataStart, dataStart + dataLength);
    new DataView(bytes.buffer).setUint32(dataStart + dataLength, crc, true);
  };
  const logArray = (): void => {
    const array = parseLogArrayHeader(bytes.subarray(position));
    clear(position + array.headerLength, array.dataLength, array.bits * array.length);
    position += array.headerLength + array.dataLength + 4;
  };
  position += parseControlInformation(bytes.subarray(position)).byteLength;
  for (let section = 0; section < 4; section++) {
    const pfc = parsePfcHeader(bytes.subarray(position));
    position += pfc.headerLength;
    logArray();
    position += pfc.textLength + 4;
  }
  position += parseControlInformation(bytes.subarray(position)).byteLength;
  for (let bitmap = 0; bitmap < 2; bitmap++) {
    const parsed = parseBitmapHeader(bytes.subarray(position));
    clear(position + parsed.headerLength, parsed.dataLength, parsed.bits);
    position += parsed.headerLength + parsed.dataLength + 4;
  }
  logArray();
  logArray();
  return bytes.subarray(start, position);
}
