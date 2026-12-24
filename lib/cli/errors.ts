/**
 * An error of which the message is shown to the user without a stack trace.
 */
export class CliError extends Error {
  public readonly exitCode: number;

  public constructor(message: string, exitCode = 1) {
    super(message);
    this.name = 'CliError';
    this.exitCode = exitCode;
  }
}

/**
 * An error in the arguments of a command, which is shown together with how to get help.
 */
export class UsageError extends CliError {
  public readonly command: string | undefined;

  public constructor(message: string, command?: string) {
    super(message, 2);
    this.name = 'UsageError';
    this.command = command;
  }
}
