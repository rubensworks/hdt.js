import type { IOptionsConfig, IOptionValues } from './args';
import { UsageError } from './errors';
import type { Output } from './Output';

/**
 * The streams of a command.
 */
export interface ICommandContext {
  stdin: NodeJS.ReadableStream;
  stdout: Output;
  stderr: Output;
}

/**
 * A command of the command line interface.
 */
export interface ICommand {
  /**
   * The name, such as `info` or `dataset create`.
   */
  name: string;
  /**
   * The arguments after the name, such as `<source> [options]`.
   */
  arguments: string;
  /**
   * One line for the list of commands.
   */
  summary: string;
  /**
   * The explanation in its help.
   */
  description: string;
  options: IOptionsConfig;
  /**
   * The options in its help, with their explanation.
   */
  optionHelp: [ string, string ][];
  run: (context: ICommandContext, values: IOptionValues, positionals: string[]) => Promise<void>;
}

/**
 * Check the number of positional arguments of a command.
 */
export function expectArguments(command: ICommand, positionals: string[], minimum: number, maximum = minimum): void {
  if (positionals.length < minimum) {
    throw new UsageError(`Expected ${command.arguments.split(' [options]')[0]}`, command.name);
  }
  if (positionals.length > maximum) {
    throw new UsageError(`Unexpected argument ${positionals[maximum]}`, command.name);
  }
}

/**
 * Throw an error for a missing required option.
 */
export function requireOption(command: ICommand, values: IOptionValues, name: string): string {
  const value = values[name];
  if (typeof value !== 'string') {
    throw new UsageError(`--${name} is required`, command.name);
  }
  return value;
}
