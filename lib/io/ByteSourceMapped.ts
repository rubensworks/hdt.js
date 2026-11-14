// This file is excluded from browser builds
/* eslint-disable import/no-nodejs-modules */
import { openSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ByteSourceFile, closeDescriptor } from './ByteSourceFile';

/* eslint-enable import/no-nodejs-modules */

/**
 * Native functions to memory-map files, such as those of the optional package `hdt-js-mmap`.
 */
export interface IMmapAddon {
  /**
   * Map a file read-only, followed by the given number of zero bytes. Throws if it can not be mapped.
   * @param descriptor An open file descriptor.
   * @param padding The number of zero bytes.
   */
  map: (descriptor: number, padding: number) => ArrayBuffer;
  /**
   * Advise how a range of a mapping will be read: 'random' if it is read at random, or 'load' to read it now.
   */
  advise: (mapping: ArrayBuffer, offset: number, length: number, advice: 'random' | 'load') => void;
}

// Views of regions extend at most this far beyond the end of a file, due to the padding and overlap of pages
const PADDING = 16;

/**
 * Load the given optional package of memory-mapping functions, or return undefined if it is not installed.
 * It is not required directly, so that bundlers do not try to include it.
 */
export function loadMmapAddon(name: string): IMmapAddon | undefined {
  try {
    return <IMmapAddon> createRequire(__filename)(name);
  } catch {
    return undefined;
  }
}

let defaultAddon: { addon: IMmapAddon | undefined } | undefined;

/**
 * The functions of the optional package `hdt-js-mmap`, if it is installed.
 */
export function getMmapAddon(): IMmapAddon | undefined {
  defaultAddon ??= { addon: loadMmapAddon('hdt-js-mmap') };
  return defaultAddon.addon;
}

/**
 * A byte source over a memory-mapped local file in Node.js, of which ranges are viewed without copying,
 * while the operating system keeps the data in memory as needed.
 * Other ranges, such as of bitmaps, are copied via positional reads, as by `ByteSourceFile`.
 */
export class ByteSourceMapped extends ByteSourceFile {
  public readonly view: (offset: number, length: number) => Uint8Array;
  public readonly advise: (offset: number, length: number, advice: 'random' | 'load') => void;

  /**
   * @param path The file path.
   * @param descriptor An open descriptor of the file, which is closed along with the source.
   * @param mapping The file as mapped by the addon, followed by zero bytes.
   * @param addon The memory-mapping functions.
   */
  public constructor(path: string, descriptor: number, mapping: ArrayBuffer, addon: IMmapAddon) {
    super(path, { sync: true, descriptor });
    // The mapping is released once it is garbage collected, so views remain valid after closing
    this.view = (offset, length) => new Uint8Array(mapping, offset, length);
    this.advise = (offset, length, advice) => addon.advise(mapping, offset, length, advice);
  }

  /**
   * Map the given file, or return undefined if it can not be mapped,
   * such as if no memory-mapping functions are available.
   * @param path The file path.
   * @param addon The memory-mapping functions, which default to those of `hdt-js-mmap`, if it is installed.
   */
  public static open(path: string, addon = getMmapAddon()): ByteSourceMapped | undefined {
    if (addon) {
      const descriptor = openSync(path, 'r');
      try {
        return new ByteSourceMapped(path, descriptor, addon.map(descriptor, PADDING), addon);
      } catch {
        closeDescriptor(descriptor);
      }
    }
  }
}
