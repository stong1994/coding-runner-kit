import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import type { CodingCommand, StructuredCommand } from './types';

export interface CommandRunResult {
  command: string;
  ok: boolean;
  output: string;
}

function resolveShell(): string | undefined {
  for (const candidate of [process.env.SHELL, '/bin/zsh', '/bin/bash', '/bin/sh']) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function runCommands(commands: CodingCommand[], cwd: string): CommandRunResult[] {
  return commands.map((command) => runOne(command, cwd));
}

function runOne(command: CodingCommand, cwd: string): CommandRunResult {
  if (typeof command === 'string') {
    return runShellCommand(command, cwd);
  }
  return runStructuredCommand(command, cwd);
}

function runShellCommand(command: string, cwd: string): CommandRunResult {
  const shell = resolveShell();
  if (!shell) {
    return {
      command,
      ok: false,
      output: 'No usable shell found for string command execution',
    };
  }

  try {
    const output = execSync(command, {
      cwd,
      shell,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    });
    return {
      command,
      ok: true,
      output: output.trim(),
    };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return {
      command,
      ok: false,
      output: [err.stdout, err.stderr, err.message].filter(Boolean).join('\n').trim(),
    };
  }
}

function runStructuredCommand(command: StructuredCommand, cwd: string): CommandRunResult {
  if (command.kind === 'write-file') {
    if (!command.filePath) {
      return { command: 'write-file', ok: false, output: 'filePath is required' };
    }
    const fullPath = path.isAbsolute(command.filePath) ? command.filePath : path.join(cwd, command.filePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, command.content ?? '');
    return {
      command: `write-file ${fullPath}`,
      ok: true,
      output: `Wrote ${fullPath}`,
    };
  }

  const argv = command.argv ?? [];
  const bin = command.command;
  if (!bin) {
    return { command: 'exec', ok: false, output: 'command is required' };
  }

  const result = spawnSync(bin, argv, {
    cwd,
    encoding: 'utf8',
  });

  if (result.error) {
    return {
      command: [bin, ...argv].join(' '),
      ok: false,
      output: result.error.message,
    };
  }

  return {
    command: [bin, ...argv].join(' '),
    ok: result.status === 0,
    output: [result.stdout, result.stderr].filter(Boolean).join('\n').trim(),
  };
}
