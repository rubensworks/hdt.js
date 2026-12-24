import { parseRanksFile, serializeRanksFile } from '../../lib/structure/RankDirectory';
import type { IRanksFile } from '../../lib/structure/RankDirectory';
import { crc32c } from '../../lib/util/Crc';

const ENTRY = { offset: 10, bits: 100, crc: 7, superRanks: new Float64Array([ 0, 3, 5 ]) };

function withCrc(bytes: Uint8Array): Uint8Array {
  new DataView(bytes.buffer, bytes.byteOffset).setUint32(bytes.length - 4, crc32c(bytes, 0, bytes.length - 4), true);
  return bytes;
}

describe('Ranks files', () => {
  it('serializes and parses all sections', () => {
    const file = {
      target: { size: 1_000, headerLength: 50, headerCrc: 123 },
      directories: [ ENTRY ],
      openRanges: [{ start: 0, end: 16 }, { start: 20, end: 40, bitmap: 10 }],
      samples: [
        { textOffset: 5, numStrings: 30, textLength: 300, blocksPerSample: 2, separators: [ 'ab', 'c' ]
          .map(value => new TextEncoder().encode(value)) },
        { textOffset: 400, numStrings: 1, textLength: 2, blocksPerSample: 1, separators: []},
      ],
    };
    const parsed = parseRanksFile(serializeRanksFile(file));
    expect(parsed).toEqual(<IRanksFile> { ...file, directories: new Map([[ 10, ENTRY ]]) });
  });

  it('serializes and parses files without optional sections', () => {
    expect(parseRanksFile(serializeRanksFile({ directories: [], samples: []})))
      .toEqual({ directories: new Map(), samples: []});
  });

  it('rejects files of earlier versions, which have no sections', () => {
    // Magic and version 1, the number of bitmaps, one directory with 2 superblocks, and a CRC
    const bytes = new Uint8Array(9 + 8 + 28 + 8 + 4);
    const view = new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode('HDTRANKS\u0001'));
    view.setFloat64(9, 1, true);
    view.setFloat64(17, ENTRY.offset, true);
    view.setFloat64(25, ENTRY.bits, true);
    view.setUint32(33, ENTRY.crc, true);
    view.setFloat64(37, 2, true);
    view.setUint32(45, 3, true);
    view.setUint32(49, 2, true);
    expect(() => parseRanksFile(withCrc(bytes))).toThrow('Invalid rank directory');
  });

  it('rejects sections that extend past the CRC', () => {
    const bytes = serializeRanksFile({ directories: [ ENTRY ], samples: []});
    new DataView(bytes.buffer).setUint32(10, 1_000, true);
    expect(() => parseRanksFile(withCrc(bytes))).toThrow('Invalid rank directory');
  });

  it('skips sections it does not know', () => {
    const known = serializeRanksFile({ directories: [ ENTRY ], samples: []});
    // An unknown section of 3 bytes before the CRC
    const bytes = new Uint8Array(known.length + 8);
    bytes.set(known.subarray(0, -4));
    bytes.set([ 99, 3, 0, 0, 0, 1, 2, 3 ], known.length - 4);
    expect(parseRanksFile(withCrc(bytes))).toEqual({ directories: new Map([[ 10, ENTRY ]]), samples: []});
  });

  it('rejects invalid and corrupt files', () => {
    expect(() => parseRanksFile(new TextEncoder().encode('corrupt'))).toThrow('Invalid rank directory');
    const bytes = serializeRanksFile({ directories: [ ENTRY ], samples: []});
    expect(() => parseRanksFile(new Uint8Array([ 0, ...bytes.subarray(1) ]))).toThrow('Invalid rank directory');
    const otherVersion = Uint8Array.from(bytes);
    otherVersion[8] = 2;
    expect(() => parseRanksFile(withCrc(otherVersion))).toThrow('Invalid rank directory');
    bytes[12]++;
    expect(() => parseRanksFile(bytes)).toThrow('Corrupt rank directory');
  });
});
