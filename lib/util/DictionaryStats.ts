/**
 * Counters of dictionary accesses, for measurements.
 */
export interface IDictionaryStats {
  /**
   * Ids converted to terms, including cached terms.
   */
  termRequests: number;
  /**
   * Encoded terms produced.
   */
  encodedTerms: number;
  /**
   * Strings extracted from the dictionary.
   */
  decodes: number;
  /**
   * Strings looked up in the dictionary, which the id cache did not have.
   */
  encodes: number;
  /**
   * Bytes of dictionary data read.
   */
  bytes: number;
}

export const dictionaryStats: IDictionaryStats = { termRequests: 0, encodedTerms: 0, decodes: 0, encodes: 0, bytes: 0 };

/**
 * Count a decode of a dictionary string.
 */
export function countDecode(): void {
  dictionaryStats.decodes++;
}
