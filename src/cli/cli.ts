import { createTask, listTasks, readTask } from '../core/store';

function print(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function main(): void {
  const [, , command, ...args] = process.argv;

  switch (command) {
    case 'create': {
      const request = args.join(' ').trim();
      if (!request) {
        throw new Error('create requires a request');
      }
      const workspacePath = process.env.CODING_RUNNER_WORKSPACE_PATH || process.cwd();
      print(
        createTask({
          title: request,
          request,
          workspacePath,
          plannerModel: 'claude-sonnet-4-6',
          builderModel: 'gpt-5.4',
          reviewerModel: 'claude-sonnet-4-6',
        }),
      );
      return;
    }
    case 'list': {
      print(listTasks());
      return;
    }
    case 'show': {
      const taskId = args[0];
      if (!taskId) {
        throw new Error('show requires a task id');
      }
      print(readTask(taskId));
      return;
    }
    default:
      throw new Error('Usage: node --import tsx src/cli/cli.ts <create|list|show> [args...]');
  }
}

main();
