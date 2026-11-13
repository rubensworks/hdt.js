/**
 * Signals that a parser needs more bytes than were available.
 */
export class EndOfWindowError extends Error {
  public constructor() {
    super('Unexpected end of data');
  }
}
