import { ByteSourceBuffer } from '../../lib/io/ByteSourceBuffer';
import { PageCache } from '../../lib/io/PageCache';
import { PagedRegion } from '../../lib/io/PagedRegion';
import { WindowReader } from '../../lib/io/WindowReader';
import { Bitmap, parseBitmapHeader } from '../../lib/structure/Bitmap';
import { crc8 } from '../../lib/util/Crc';
import { EndOfWindowError } from '../../lib/util/EndOfWindowError';

function header(type: number, bits: number[]): Uint8Array {
  const data = [ type, ...bits ];
  return new Uint8Array([ ...data, crc8(new Uint8Array(data), 0, data.length) ]);
}

let seed = 5;
function random(): number {
  seed = ((seed * 1_103_515_245) + 12_345) % 2_147_483_648;
  return seed / 2_147_483_648;
}

describe('parseBitmapHeader', () => {
  it('parses a header', () => {
    expect(parseBitmapHeader(header(1, [ 0x8A ]))).toEqual({ bits: 10, headerLength: 3, dataLength: 2 });
    expect(parseBitmapHeader(header(1, [ 0x80 ]))).toEqual({ bits: 0, headerLength: 3, dataLength: 1 });
  });

  it('throws on unsupported types', () => {
    expect(() => parseBitmapHeader(header(2, [ 0x8A ]))).toThrow('Unsupported HDT bitmap type 2');
  });

  it('throws on CRC mismatches', () => {
    const data = header(1, [ 0x8A ]);
    data[2]++;
    expect(() => parseBitmapHeader(data)).toThrow('header CRC mismatch');
  });

  it('throws on truncated data', () => {
    const data = header(1, [ 0x01, 0x8A ]);
    for (let length = 0; length < data.length; length++) {
      expect(() => parseBitmapHeader(data.subarray(0, length))).toThrow(EndOfWindowError);
    }
  });
});

describe('Bitmap', () => {
  it.each([
    [ 0, 0.5 ],
    [ 1, 1 ],
    [ 100, 0.5 ],
    [ 5_000, 0.01 ],
    [ 70_000, 0.3 ],
    [ 140_000, 0.9 ],
  ])('supports rank and select on %d bits with density %d', (bits, density) => {
    const ones: number[] = [];
    for (let i = 0; i < bits; i++) {
      if (random() < density) {
        ones.push(i);
      }
    }
    const bitmap = Bitmap.fromOnes(bits, ones);
    expect(bitmap.bits).toBe(bits);
    expect(bitmap.ones).toBe(ones.length);
    const expectedAccess: boolean[] = [];
    const expectedRank: number[] = [];
    const expectedNext: number[] = [];
    let rank = 0;
    for (let i = 0; i < bits; i++) {
      const isOne = ones[rank] === i;
      if (isOne) {
        rank++;
      }
      expectedAccess.push(isOne);
      expectedRank.push(rank);
      expectedNext.push(isOne ? i : (rank < ones.length ? ones[rank] : bits));
    }
    const positions = expectedRank.map((_, i) => i);
    expect(positions.map(i => bitmap.access(i))).toEqual(expectedAccess);
    expect(positions.map(i => bitmap.rank1(i))).toEqual(expectedRank);
    expect(positions.map(i => bitmap.nextOne(i))).toEqual(expectedNext);
    expect(ones.map((_, k) => bitmap.select1(k + 1))).toEqual(ones);
    expect(bitmap.rank1(bits)).toBe(ones.length);
    expect(bitmap.select1(ones.length + 1)).toBe(bits);
    expect(bitmap.nextOne(bits)).toBe(bits);
  });

  it('finds no next one in an empty bitmap', () => {
    expect(Bitmap.fromOnes(100, []).nextOne(3)).toBe(100);
  });

  it('rejects if the bitmap data can not be loaded', async() => {
    const data = new Uint8Array([ ...header(1, [ 0x8A ]), 0b10100101, 0b11, 0, 0, 0, 0 ]);
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), new PageCache(100), 0, data.length, 8));
    const source = reader.region.source;
    jest.spyOn(source, 'read').mockRejectedValue(new Error('failure'));
    const result = await Bitmap.read(
      new WindowReader(<any> {
        ...reader.region,
        source,
        ensure: () => undefined,
        bytes: () => data,
        length: data.length,
      }),
      0,
      new PageCache(Number.POSITIVE_INFINITY),
    );
    await expect(result.bitmap).rejects.toThrow('failure');
  });

  it('reads a serialized bitmap', async() => {
    const data = new Uint8Array([ ...header(1, [ 0x8A ]), 0b10100101, 0b11, 0, 0, 0, 0 ]);
    const reader = new WindowReader(new PagedRegion(new ByteSourceBuffer(data), new PageCache(100), 0, data.length, 8));
    const result = await Bitmap.read(reader, 0, new PageCache(Number.POSITIVE_INFINITY));
    const bitmap = await result.bitmap;
    const byteLength = result.byteLength;
    expect(byteLength).toBe(data.length);
    expect(bitmap.ones).toBe(6);
    expect(bitmap.select1(4)).toBe(7);
    expect(bitmap.select1(6)).toBe(9);
  });

  it('serializes an empty bitmap', () => {
    const [ header, data, crc ] = Bitmap.fromOnes(0, []).serialize();
    expect(parseBitmapHeader(header)).toEqual({ bits: 0, headerLength: 3, dataLength: 1 });
    expect(data).toEqual(new Uint8Array([ 0 ]));
    expect(crc).toHaveLength(4);
  });
});
