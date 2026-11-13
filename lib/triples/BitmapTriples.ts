import { parseControlInformation } from '../format/ControlInformation';
import type { PageCache } from '../io/PageCache';
import type { WindowReader } from '../io/WindowReader';
import { Bitmap } from '../structure/Bitmap';
import { LogArray } from '../structure/LogArray';

export const TRIPLES_BITMAP = '<http://purl.org/HDT/hdt#triplesBitmap>';

/**
 * Triples stored as adjacency lists in SPO order:
 * predicates per subject in sequence Y (lists delimited by bitmap Y),
 * and objects per subject-predicate pair in sequence Z (lists delimited by bitmap Z).
 */
export class BitmapTriples {
  public readonly bitmapY: Bitmap;
  public readonly bitmapZ: Bitmap;
  public readonly arrayY: LogArray;
  public readonly arrayZ: LogArray;

  public constructor(bitmapY: Bitmap, bitmapZ: Bitmap, arrayY: LogArray, arrayZ: LogArray) {
    this.bitmapY = bitmapY;
    this.bitmapZ = bitmapZ;
    this.arrayY = arrayY;
    this.arrayZ = arrayZ;
  }

  /**
   * Read triples at the given offset.
   * @param reader Reader for the whole source.
   * @param offset Offset of the triples' control information.
   * @param residentCache A non-evicting page cache, for bitmaps.
   * @param cache The page cache, for sequences.
   * @param pageSize Page size.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    residentCache: PageCache,
    cache: PageCache,
    pageSize: number,
  ): Promise<BitmapTriples> {
    const ci = await reader.parse(offset, parseControlInformation);
    if (ci.format !== TRIPLES_BITMAP) {
      throw new Error(`Unsupported HDT triples format ${ci.format}`);
    }
    if (ci.properties.order !== '1') {
      throw new Error(`Unsupported HDT triples order ${ci.properties.order}, only SPO (1) is supported`);
    }
    let position = offset + ci.byteLength;
    const bitmapY = await Bitmap.read(reader, position, residentCache);
    position += bitmapY.byteLength;
    const bitmapZ = await Bitmap.read(reader, position, residentCache);
    position += bitmapZ.byteLength;
    const arrayY = await LogArray.read(reader, position, cache, pageSize);
    position += arrayY.byteLength;
    const arrayZ = await LogArray.read(reader, position, cache, pageSize);
    return new BitmapTriples(await bitmapY.bitmap, await bitmapZ.bitmap, arrayY.array, arrayZ.array);
  }

  public get numTriples(): number {
    return this.arrayZ.length;
  }

  /**
   * Number of subjects that have triples.
   */
  public get numSubjects(): number {
    return this.bitmapY.ones;
  }

  /**
   * First Y position (inclusive) of the given 1-based subject.
   */
  public yStart(subject: number): number {
    return subject === 1 ? 0 : this.bitmapY.select1(subject - 1) + 1;
  }

  /**
   * First Z position (inclusive) of the given Y position.
   */
  public zStart(y: number): number {
    return y === 0 ? 0 : this.bitmapZ.select1(y) + 1;
  }

  /**
   * Last Z position (exclusive) of the given Y position.
   */
  public zEnd(y: number): number {
    return this.bitmapZ.select1(y + 1) + 1;
  }

  /**
   * Last Y position (exclusive) of the list that starts at the given Y position.
   */
  public yEndFrom(yStart: number): number {
    return this.bitmapY.nextOne(yStart) + 1;
  }

  /**
   * Last Z position (exclusive) of the list that starts at the given Z position.
   * This is faster than `zEnd` if the start is known, since lists are short.
   */
  public zEndFrom(zStart: number): number {
    return this.bitmapZ.nextOne(zStart) + 1;
  }

  /**
   * The 1-based subject of the given Y position.
   */
  public subjectOfY(y: number): number {
    return y === 0 ? 1 : this.bitmapY.rank1(y - 1) + 1;
  }

  /**
   * The Y position of the given Z position.
   */
  public yOfZ(z: number): number {
    return z === 0 ? 0 : this.bitmapZ.rank1(z - 1);
  }
}
