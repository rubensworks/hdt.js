import { splitBytes } from '../../lib/util/Chunks';

describe('splitBytes', () => {
  it('keeps bytes of at most the given size', () => {
    const bytes = new Uint8Array([ 1, 2, 3 ]);
    expect(splitBytes(bytes, 3)).toEqual([ bytes ]);
    expect(splitBytes(bytes)[0]).toBe(bytes);
  });

  it('splits larger bytes into views', () => {
    const bytes = new Uint8Array([ 1, 2, 3, 4, 5, 6, 7 ]);
    const chunks = splitBytes(bytes, 3);
    expect(chunks.map(chunk => [ ...chunk ])).toEqual([[ 1, 2, 3 ], [ 4, 5, 6 ], [ 7 ]]);
    expect(chunks.every(chunk => chunk.buffer === bytes.buffer)).toBe(true);
  });
});
