import type { ParseArgsConfig } from 'node:util';
import { parseArgs } from 'node:util';
import { UsageError } from './errors';

/**
 * An option of a command, with its explanation in the help.
 * String options name their value in the help, such as `file` in `--output <file>`.
 */
export type IOption = { description: string; short?: string } &
  ({ type: 'boolean' } | { type: 'string'; value: string; multiple?: boolean });

/**
 * Options by their names in camel case, which are written in kebab case on the command line.
 */
export type IOptionsConfig = Record<string, IOption>;
export type IOptionValues = Record<string, string | boolean | string[] | undefined>;

/**
 * The option of all commands that shows their help.
 */
export const HELP_OPTION: IOption = { type: 'boolean', short: 'h', description: 'Show this help' };

const SIZE = /^(\d+(?:\.\d+)?)([KMGT]?)i?B?$/iu;
const SIZE_UNITS = new Map([[ '', 1 ], [ 'K', 2 ** 10 ], [ 'M', 2 ** 20 ], [ 'G', 2 ** 30 ], [ 'T', 2 ** 40 ]]);

/**
 * Convert a name from camel case to kebab case.
 */
function kebabCase(name: string): string {
  return name.replaceAll(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`);
}

/**
 * Convert a name from kebab case to camel case.
 */
function camelCase(name: string): string {
  return name.replaceAll(/-([a-z])/gu, (dash, letter: string) => letter.toUpperCase());
}

/**
 * Parse the arguments of a command.
 * @param command The name of the command, for errors.
 * @param args The arguments.
 * @param options The options of the command.
 */
export function parseCommandArgs(
  command: string,
  args: string[],
  options: IOptionsConfig,
): { values: IOptionValues; positionals: string[] } {
  // The parser ignores the properties of options that are only for the help
  const config = Object.fromEntries(Object.entries({ ...options, help: HELP_OPTION })
    .map(([ name, option ]) => [ kebabCase(name), option ]));
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({ args, options: <NonNullable<ParseArgsConfig['options']>>config, allowPositionals: true });
  } catch (error: unknown) {
    throw new UsageError((<Error>error).message, command);
  }
  return {
    values: <IOptionValues>Object.fromEntries(Object.entries(parsed.values)
      .map(([ name, value ]) => [ camelCase(name), value ])),
    positionals: parsed.positionals,
  };
}

/**
 * The options in the help of a command, with their explanation.
 */
export function describeOptions(options: IOptionsConfig): [ string, string ][] {
  return Object.entries(options).map(([ name, option ]) => [
    `${option.short ? `-${option.short}, ` : ''}--${kebabCase(name)}${option.type === 'string' ? ` <${option.value}>` : ''}`,
    option.description,
  ]);
}

/**
 * Parse a non-negative integer option.
 */
export function parseCount(command: string, name: string, value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!/^\d+$/u.test(value)) {
    throw new UsageError(`--${name} must be a non-negative integer, not ${value}`, command);
  }
  return Number(value);
}

/**
 * Parse a number of bytes, such as 512M or 2G.
 */
export function parseSize(command: string, name: string, value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const match = SIZE.exec(value);
  if (!match) {
    throw new UsageError(`--${name} must be a number of bytes, such as 512M or 2G, not ${value}`, command);
  }
  return Math.round(Number(match[1]) * SIZE_UNITS.get(match[2].toUpperCase())!);
}
