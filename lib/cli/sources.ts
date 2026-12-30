import { HdtDataset } from '../dataset/HdtDataset';
import type { IHdtDocumentOptions } from '../HdtDocument';
import { DEFAULT_CACHE_SIZE, HdtDocument } from '../HdtDocument';
import type { HdtUnion } from '../HdtUnion';
import { ByteSourceFile, fileExists } from '../io/ByteSourceFile';
import { appendToUrlPath, ByteSourceHttp } from '../io/ByteSourceHttp';
import type { IByteSource } from '../io/IByteSource';
import type { IOptionsConfig } from './args';
import { CliError } from './errors';

/**
 * Options of commands that open sources.
 */
export interface IOpenOptions {
  /**
   * The index file, instead of the one next to the HDT file.
   */
  index?: string;
  /**
   * The rank directory of the HDT file, instead of the one next to it.
   */
  ranks?: string;
  /**
   * The rank directory of the index, instead of the one next to it.
   */
  indexRanks?: string;
  /**
   * The counts file, instead of the one next to the HDT file.
   */
  counts?: string;
  /**
   * If no counts file is read.
   */
  noCounts?: boolean;
  /**
   * If no index is generated in memory when one is needed but not available.
   */
  noIndexGeneration?: boolean;
  /**
   * If no index is read, for commands that read all triples in order.
   */
  noIndex?: boolean;
  /**
   * If the document is read once from start to end, which needs no more than the default page cache.
   */
  scan?: boolean;
  /**
   * Called with a message when an index, ranks file, or counts file is invalid, instead of failing.
   */
  onWarning?: (message: string) => void;
}

/**
 * An HDT file, a URL of one, or a dataset directory, that is opened.
 */
export interface IOpenedSource {
  location: string;
  /**
   * The documents, which is one for HDT files, and the segments without their deleted triples for datasets.
   */
  documents: HdtDocument[];
  /**
   * The source to query.
   */
  source: HdtDocument | HdtUnion;
  dataset?: HdtDataset;
  close: () => Promise<void>;
}

/**
 * The options of open sources that are passed as files.
 */
export const OPEN_OPTIONS: IOptionsConfig = {
  index: {
    type: 'string',
    value: 'file',
    description: 'The index file, instead of the one next to the HDT file or URL',
  },
  ranks: {
    type: 'string',
    value: 'file',
    description: 'The rank directory of the HDT file, instead of the one next to it',
  },
  indexRanks: {
    type: 'string',
    value: 'file',
    description: 'The rank directory of the index, instead of the one next to it',
  },
  counts: {
    type: 'string',
    value: 'file',
    description: 'The counts file, instead of the one next to the HDT file',
  },
};

/**
 * If a location is an HTTP(S) URL.
 */
export function isUrl(location: string): boolean {
  return /^https?:\/\//iu.test(location);
}

/**
 * The location of a file next to a file or URL, as `fromFile` and `fromUrl` look for it.
 * @param location A path or URL.
 * @param suffix The suffix, such as `.ranks`.
 */
export function locationNextTo(location: string, suffix: string): string {
  return isUrl(location) ? appendToUrlPath(location, suffix) : `${location}${suffix}`;
}

/**
 * Find the index file next to an HDT file, in the order of `HdtDocument.fromFile`.
 */
export async function findIndexFile(path: string): Promise<string | undefined> {
  for (const index of [ `${path}.index.v1-1`, `${path}.index` ]) {
    if (await fileExists(index)) {
      return index;
    }
  }
}

/**
 * Open an HDT file, a URL of one, or a dataset directory, without writing any files.
 */
export async function openSource(location: string, options: IOpenOptions): Promise<IOpenedSource> {
  if (!isUrl(location) && await HdtDataset.exists(location)) {
    const dataset = await HdtDataset.open(location);
    const source = dataset.source;
    return { location, documents: source.documents, source, dataset, close: () => dataset.close() };
  }
  const document = await openDocument(location, options);
  return { location, documents: [ document ], source: document, close: () => document.close() };
}

/**
 * Open an HDT file or a URL of one, without writing any files.
 */
export async function openDocument(location: string, options: IOpenOptions): Promise<HdtDocument> {
  const files: IByteSource[] = [];
  const file = async(path: string | undefined): Promise<IByteSource | undefined> => {
    if (path !== undefined) {
      // Files that are given must exist, even if they are only read when needed
      if (!await fileExists(path)) {
        throw new CliError(`${path} does not exist`);
      }
      const source = new ByteSourceFile(path, { sync: true });
      files.push(source);
      return source;
    }
  };
  try {
    const documentOptions: IHdtDocumentOptions = {
      index: options.noIndex ? false : await file(options.index),
      ranks: await file(options.ranks),
      indexRanks: await file(options.indexRanks),
      counts: options.noCounts ? false : await file(options.counts),
      generateIndex: !options.noIndexGeneration && !options.noIndex,
      onWarning: options.onWarning,
      ...options.scan ? { cacheSize: DEFAULT_CACHE_SIZE } : {},
    };
    return isUrl(location) ?
      await HdtDocument.fromUrl(location, documentOptions) :
      await HdtDocument.fromFile(location, { ...documentOptions, writeIndex: false });
  } catch (error: unknown) {
    await Promise.all(files.map(source => source.close()));
    throw error;
  }
}

/**
 * If a file or URL exists.
 */
export async function locationExists(location: string): Promise<boolean> {
  if (!isUrl(location)) {
    return fileExists(location);
  }
  try {
    await new ByteSourceHttp(location).getSize();
    return true;
  } catch {
    return false;
  }
}
