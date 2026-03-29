import { execSync } from 'node:child_process';

export interface CommandRunResult {
  command: string;
  ok: boolean;
  output: string;
}

export function runCommands(commands: string[], cwd: string): CommandRunResult[] {
  return commands.map((command) => {
    try {
      const output = execSync(command, {
        cwd,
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
  });
}
