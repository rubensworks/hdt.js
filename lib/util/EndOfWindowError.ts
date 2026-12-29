import { HdtFormatError } from './HdtFormatError';

/**
 * Signals that a parser needs more bytes than were available.
 */
export class EndOfWindowError extends HdtFormatError {
  public constructor() {
    super('Unexpected end of data');
  }
}
