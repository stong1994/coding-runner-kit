import fs from 'node:fs';
import path from 'node:path';

export function defaultBuilderCommands(workspacePath: string): string[] {
  return [
    'git rev-parse --show-toplevel || pwd',
    'printf "coding-runner builder artifact\n" > coding-runner-artifact.txt',
    'find . -maxdepth 2 -type f | sort | head -25',
    'git diff --stat || true',
  ];
}

export function defaultReviewerCommands(workspacePath: string): string[] {
  const packageJsonPath = path.join(workspacePath, 'package.json');
  const commands = [
    'git rev-parse --show-toplevel || pwd',
    'test -f coding-runner-artifact.txt && echo "artifact exists" || echo "artifact missing"',
  ];

  if (fs.existsSync(packageJsonPath)) {
    commands.push('node -e "const p=require(\'./package.json\'); console.log(JSON.stringify(p.scripts || {}, null, 2))"');
    commands.push('npm run --silent test -- --help || true');
  }

  commands.push('git diff --stat || true');
  commands.push('git status --short -- . || true');
  return commands;
}
