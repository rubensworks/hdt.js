#!/usr/bin/env node
import { runProcess } from '../lib/cli/run';

runProcess().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exitCode = 1;
});
