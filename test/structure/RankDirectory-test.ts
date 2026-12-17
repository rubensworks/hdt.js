import {
  parseRankDirectory,
  parseRanksFile,
  serializeRankDirectory,
  serializeRanksFile,
} from '../../lib/structure/RankDirectory';
import type { IRanksFile } from '../../lib/structure/RankDirectory';
import { crc32c } from '../../lib/util/Crc';

const ENTRY = { offset: 10, bits: 100, crc: 7, superRanks: new Float64Array([ 0, 3, 5 ]) };

function withCrc(bytes: Uint8Array): Uint8Array {
  new DataView(bytes.buffer, bytes.byteOffset).setUint32(bytes.length - 4, crc32c(bytes, 0, bytes.length - 4), true);
  return bytes;
}

describe('Ranks files', () => {
  it('serializes and parses all sections of version 2', () => {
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

  it('parses version 1', () => {
    const bytes = serializeRankDirectory([ ENTRY ]);
    expect(parseRanksFile(bytes)).toEqual({ directories: new Map([[ 10, ENTRY ]]), samples: []});
    expect(parseRankDirectory(bytes)).toEqual(new Map([[ 10, ENTRY ]]));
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
    bytes[12]++;
    expect(() => parseRanksFile(bytes)).toThrow('Corrupt rank directory');
  });
});
