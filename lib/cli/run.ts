import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeOptions, HELP_OPTION, parseCommandArgs } from './args';
import type { ICommand, ICommandContext } from './command';
import { datasetClear, datasetCompact, datasetCreate, datasetImport, datasetUpdate } from './dataset';
import { CliError, UsageError } from './errors';
import { Output } from './Output';
import { counts, dump, index, info, ranks, search } from './read';
import { cat, create } from './write';

/**
 * All commands, in the order of the help.
 */
export const COMMANDS: ICommand[] = [
  info,
  search,
  dump,
  index,
  counts,
  ranks,
  create,
  cat,
  datasetCreate,
  datasetImport,
  datasetUpdate,
  datasetCompact,
  datasetClear,
];

/**
 * The streams of the command line interface.
 */
export interface ICliStreams {
  stdin: NodeJS.ReadableStream;
  stdout: NodeJS.WritableStream;
  stderr: NodeJS.WritableStream;
}

/**
 * The help of all commands.
 */
export function help(): string {
  const width = Math.max(...COMMANDS.map(command => command.name.length)) + 2;
  return `Usage: hdt-js <command> [options]

Read and write HDT files, and manage updatable datasets of them.

Commands:
${COMMANDS.map(command => `  ${command.name.padEnd(width)}${command.summary}`).join('\n')}

Sources are HDT files, http(s) URLs of HDT files, or dataset directories.
Run hdt-js <command> --help for the arguments and options of a command.
`;
}

/**
 * The help of a command.
 */
export function commandHelp(command: ICommand): string {
  const options = describeOptions({ ...command.options, help: HELP_OPTION });
  const width = Math.max(...options.map(([ option ]) => option.length)) + 2;
  return `Usage: hdt-js ${command.name} ${command.arguments}

${command.description}

Options:
${options.map(([ option, explanation ]) => `  ${option.padEnd(width)}${explanation}`).join('\n')}
`;
}

/**
 * The version of this package.
 */
export function version(): string {
  return (<{ version: string }> JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')))
    .version;
}

/**
 * Find the command of the arguments, which may consist of two words, such as `dataset create`.
 * @return The command and the remaining arguments.
 */
function findCommand(args: string[]): [ ICommand, string[] ] {
  for (const words of [ 2, 1 ]) {
    const name = args.slice(0, words).join(' ');
    const command = COMMANDS.find(candidate => candidate.name === name);
    if (command) {
      return [ command, args.slice(words) ];
    }
  }
  if (args[0] === 'dataset') {
    throw new UsageError(args[1] === undefined ?
      'Expected a dataset command' :
      `Unknown command dataset ${args[1]}`);
  }
  throw new UsageError(`Unknown command ${args[0]}`);
}

/**
 * Run the command line interface.
 * @param args The arguments, without those of Node.js and the script.
 * @param streams The streams.
 * @return The exit code.
 */
export async function run(args: string[], streams: ICliStreams): Promise<number> {
  const context: ICommandContext = {
    stdin: streams.stdin,
    stdout: new Output(streams.stdout),
    stderr: new Output(streams.stderr),
  };
  try {
    if (args.length === 0 || (args[0] === 'help' && args.length === 1)) {
      await (args.length === 0 ? context.stderr : context.stdout).write(help());
      return args.length === 0 ? 2 : 0;
    }
    if (args.length === 1 && args[0] === 'dataset') {
      await context.stderr.write(help());
      return 2;
    }
    if (args[0] === '--help' || args[0] === '-h') {
      await context.stdout.write(help());
      return 0;
    }
    if (args[0] === '--version' || args[0] === '-v') {
      await context.stdout.write(`${version()}\n`);
      return 0;
    }
    if (args[0] === 'help') {
      await context.stdout.write(commandHelp(findCommand(args.slice(1))[0]));
      return 0;
    }
    const [ command, rest ] = findCommand(args);
    // Every command needs arguments, so without any its help is shown
    if (rest.length === 0) {
      await context.stderr.write(commandHelp(command));
      return 2;
    }
    const { values, positionals } = parseCommandArgs(command.name, rest, command.options);
    if (values.help) {
      await context.stdout.write(commandHelp(command));
      return 0;
    }
    await command.run(context, values, positionals);
    // Warnings are only added to the buffer
    await context.stderr.flush();
    return 0;
  } catch (error: unknown) {
    if (error instanceof UsageError) {
      await context.stderr.write(`hdt-js: ${error.message}\nRun hdt-js ${
        error.command ? `${error.command} --help` : '--help'} for help.\n`);
      return error.exitCode;
    }
    if (error instanceof CliError) {
      await context.stderr.write(`hdt-js: ${error.message}\n`);
      return error.exitCode;
    }
    await context.stderr.write(`hdt-js: ${(<Error>error).message}\n`);
    return 1;
  }
}

/**
 * Run the command line interface with the arguments and streams of the process, and set its exit code.
 */
export async function runProcess(): Promise<void> {
  process.exitCode = await run(process.argv.slice(2), process);
}
