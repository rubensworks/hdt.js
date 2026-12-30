import { parsePfcHeader } from '../lib/dictionary/PfcSection';
import { parseControlInformation } from '../lib/format/ControlInformation';
import { PageCache } from '../lib/io/PageCache';
import { PagedRegion } from '../lib/io/PagedRegion';
import { parseBitmapHeader } from '../lib/structure/Bitmap';
import { LogArray, parseLogArrayHeader } from '../lib/structure/LogArray';
import { bitsFor } from '../lib/util/Bits';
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
  zStart = position;
  logArray();
  return bytes.subarray(start, position);
}

let zStart = 0;

/**
 * Get an HDT file of which the objects of triples have the bits of the largest object id,
 * instead of the bits of the number of triples as in files of hdt-cpp.
 * @param hdt The bytes of the file.
 * @param numObjects The number of objects, including shared subjects and objects.
 */
export async function withNarrowObjects(hdt: Uint8Array, numObjects: number): Promise<Uint8Array> {
  normalizedSections(hdt);
  const start = zStart;
  const header = parseLogArrayHeader(hdt.subarray(start));
  const array = new LogArray(header.bits, header.length, PagedRegion.fromBytes(
    hdt.slice(start + header.headerLength, start + header.headerLength + header.dataLength),
    new PageCache(Number.POSITIVE_INFINITY),
  ));
  const values = Array.from({ length: header.length }, (value, i) => array.get(i));
  const narrow = await LogArray.fromValues(values, bitsFor(numObjects), new PageCache(Number.POSITIVE_INFINITY))
    .serialize();
  return new Uint8Array(Buffer.concat([ hdt.subarray(0, start), ...narrow ]));
}
