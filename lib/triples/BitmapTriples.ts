import { parseControlInformation } from '../format/ControlInformation';
import type { PageCache, PinSet } from '../io/PageCache';
import { speculate } from '../io/speculate';
import type { WindowReader } from '../io/WindowReader';
import type { IBitmap } from '../structure/Bitmap';
import { Bitmap } from '../structure/Bitmap';
import { LogArray } from '../structure/LogArray';
import type { IReadBitmapOptions } from '../structure/PagedBitmap';
import { PagedBitmap, readBitmap } from '../structure/PagedBitmap';

export const TRIPLES_BITMAP = '<http://purl.org/HDT/hdt#triplesBitmap>';

/**
 * Triples stored as adjacency lists in SPO order:
 * predicates per subject in sequence Y (lists delimited by bitmap Y),
 * and objects per subject-predicate pair in sequence Z (lists delimited by bitmap Z).
 */
export class BitmapTriples {
  // 1 marks the last predicate of each subject in arrayY
  public bitmapY: IBitmap;
  // 1 marks the last object of each subject-predicate pair in arrayZ
  public bitmapZ: IBitmap;
  // Predicate ids, grouped by subject
  public readonly arrayY: LogArray;
  // Object ids, grouped by subject-predicate pair, in the order of arrayY
  public readonly arrayZ: LogArray;
  /**
   * If a bitmap is loaded in pages, of which the data must be loaded via `ensure` methods before it is used.
   */
  public readonly paged: boolean;

  public constructor(bitmapY: IBitmap, bitmapZ: IBitmap, arrayY: LogArray, arrayZ: LogArray) {
    this.bitmapY = bitmapY;
    this.bitmapZ = bitmapZ;
    this.arrayY = arrayY;
    this.arrayZ = arrayZ;
    this.paged = !(bitmapY instanceof Bitmap && bitmapZ instanceof Bitmap);
  }

  /**
   * Read triples at the given offset.
   * @param reader Reader for the whole source.
   * @param offset Offset of the triples' control information.
   * @param bitmapOptions Options for reading the bitmaps.
   * @param cache The page cache, for sequences.
   * @param pageSize Page size, for sequences.
   */
  public static async read(
    reader: WindowReader,
    offset: number,
    bitmapOptions: IReadBitmapOptions,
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
    const bitmapY = await readBitmap(reader, position, bitmapOptions);
    position += bitmapY.byteLength;
    const bitmapZ = await readBitmap(reader, position, bitmapOptions);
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

  /**
   * Make sure that the Z ranges of the given Y positions can be computed via `zStart` and `zEnd`.
   */
  public ensureZRanges(ys: ArrayLike<number>, from: number, to: number, pins: PinSet): Promise<void> | undefined {
    return both(this.bitmapZ.ensureSelects(ys, from, to, 0, pins), this.bitmapZ.ensureSelects(ys, from, to, 1, pins));
  }

  /**
   * Make sure that the subjects of the given Y positions can be computed via `subjectOfY`.
   */
  public ensureSubjects(ys: ArrayLike<number>, from: number, to: number, pins: PinSet): Promise<void> | undefined {
    return this.paged ? this.bitmapY.ensurePositions(ys, from, to, -1, pins) : undefined;
  }

  /**
   * Replace paged bitmaps of which all pages are loaded by resident copies, which are faster to use.
   * Searches that use the paged bitmaps already can continue to do so, so `paged` does not change.
   */
  public useLoadedBitmaps(): void {
    if (this.bitmapY instanceof PagedBitmap) {
      this.bitmapY = this.bitmapY.residentIfLoaded() ?? this.bitmapY;
    }
    if (this.bitmapZ instanceof PagedBitmap) {
      this.bitmapZ = this.bitmapZ.residentIfLoaded() ?? this.bitmapZ;
    }
  }

  /**
   * Start loading the subjects of the given Y positions, if the speculative reads of the turn allow it.
   */
  public speculateSubjectsOf(ys: Float64Array, pins: PinSet): Promise<void> | undefined {
    const { bitmapY } = this;
    if (!this.arrayY.region.source.readCost || !(bitmapY instanceof PagedBitmap)) {
      return undefined;
    }
    const { region } = bitmapY;
    const pages = new Set<number>();
    for (const y of ys) {
      const page = Math.floor(Math.max(0, y - 1) / 8 / region.pageSize);
      if (!region.pages[page]) {
        pages.add(page);
      }
    }
    return speculate(region.source, pages.size * region.pageSize) ?
      this.ensureSubjects(ys, 0, ys.length, pins) :
      undefined;
  }

  /**
   * Make sure that the Y range of a range of subjects can be computed via `yStart` and `yRangeEnd`.
   * @param fromSubject First subject (inclusive).
   * @param toSubject Last subject (exclusive), at most one more than the number of subjects.
   * @param pins Pins, which are only needed for paged bitmaps.
   */
  public ensureYRange(fromSubject: number, toSubject: number, pins?: PinSet): Promise<void> | undefined {
    if (!this.paged) {
      return undefined;
    }
    const { bitmapY } = this;
    const loading = both(bitmapY.ensureSelect(fromSubject - 1, pins), bitmapY.ensureSelect(toSubject - 1, pins));
    return loading && both(loading, this.speculateSubjects(fromSubject, toSubject, pins));
  }

  /**
   * Start loading the Y values and the part of the Z bitmap that a range of subjects can span,
   * while its Y range is loaded, if the speculative reads of the turn allow it.
   * Searches of subjects usually need them next.
   */
  protected speculateSubjects(fromSubject: number, toSubject: number, pins?: PinSet): Promise<void> | undefined {
    const { bitmapY, bitmapZ, arrayY } = this;
    if (!arrayY.region.source.readCost || !(bitmapY instanceof PagedBitmap)) {
      return undefined;
    }
    const yFrom = bitmapY.selectBounds(fromSubject - 1)[0] + 1;
    const yTo = Math.min(arrayY.length, bitmapY.selectBounds(toSubject - 1)[1] + 1);
    let bytes = ((yTo - yFrom) * arrayY.bits) / 8;
    const speculateZ = bitmapZ instanceof PagedBitmap && yTo > yFrom;
    if (speculateZ) {
      bytes += bitmapZ.selectRangeBytes(yFrom, yTo);
    }
    if (!speculate(arrayY.region.source, bytes)) {
      return undefined;
    }
    return both(arrayY.ensure(yFrom, yTo, pins), speculateZ ? bitmapZ.ensureSelectRange(yFrom, yTo, pins) : undefined);
  }

  /**
   * End (exclusive) of the Y range of a range of subjects, which starts at the given Y position.
   */
  public yRangeEnd(fromSubject: number, toSubject: number, yFrom: number): number {
    // Scanning for the end of a single subject is faster than selecting it, but needs the data in between
    return !this.paged && toSubject === fromSubject + 1 ? this.yEndFrom(yFrom) : this.yStart(toSubject);
  }

  /**
   * Make sure that the Z range of a range of Y positions can be computed via `zStart` and `zRangeEnd`.
   * @param yFrom First Y position (inclusive).
   * @param yTo Last Y position (exclusive).
   * @param pins Pins, which are only needed for paged bitmaps.
   */
  public ensureZRange(yFrom: number, yTo: number, pins?: PinSet): Promise<void> | undefined {
    if (!this.paged) {
      return undefined;
    }
    return both(this.bitmapZ.ensureSelect(yFrom, pins), this.bitmapZ.ensureSelect(yTo, pins));
  }

  /**
   * End (exclusive) of the Z range of a range of Y positions, which starts at the given Z position.
   */
  public zRangeEnd(yFrom: number, yTo: number, zFrom: number): number {
    // Scanning for the end of a single list is faster than selecting it, but needs the data in between
    return !this.paged && yTo === yFrom + 1 ? this.zEndFrom(zFrom) : this.zStart(yTo);
  }

  /**
   * These triples with bitmaps that are loaded completely, for operations that read all triples.
   */
  public async toResident(): Promise<BitmapTriples> {
    const [ bitmapY, bitmapZ ] = await Promise.all([ this.bitmapY, this.bitmapZ ]
      .map(bitmap => bitmap instanceof PagedBitmap ? bitmap.toResident() : bitmap));
    return new BitmapTriples(bitmapY, bitmapZ, this.arrayY, this.arrayZ);
  }
}

/**
 * A promise of two loads, if any.
 */
function both(first: Promise<void> | undefined, second: Promise<void> | undefined): Promise<void> | undefined {
  return first ?? second ? Promise.all([ first, second ]).then(() => {}) : undefined;
}
