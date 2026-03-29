import fs from 'node:fs';
import { createTask, listTasks, readTask } from '../core/store';
import type { CreateCodingTaskInput } from '../core/types';

function print(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function defaultDelivery() {
  return {
    channel: process.env.CODING_RUNNER_DELIVERY_CHANNEL,
    target: process.env.CODING_RUNNER_DELIVERY_TARGET,
    threadId: process.env.CODING_RUNNER_DELIVERY_THREAD,
  };
}

function createFromJson(specPath: string) {
  const raw = fs.readFileSync(specPath, 'utf8');
  const spec = JSON.parse(raw) as CreateCodingTaskInput;
  const task = createTask({
    ...spec,
    workspacePath: spec.workspacePath || process.env.CODING_RUNNER_WORKSPACE_PATH || process.cwd(),
    delivery: spec.delivery || defaultDelivery(),
    plannerModel: spec.plannerModel || 'claude-sonnet-4-6',
    builderModel: spec.builderModel || 'gpt-5.4',
    reviewerModel: spec.reviewerModel || 'claude-sonnet-4-6',
  });
  print(task);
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
          delivery: defaultDelivery(),
          plannerModel: 'claude-sonnet-4-6',
          builderModel: 'gpt-5.4',
          reviewerModel: 'claude-sonnet-4-6',
        }),
      );
      return;
    }
    case 'create-json': {
      const specPath = args[0];
      if (!specPath) {
        throw new Error('create-json requires a spec path');
      }
      createFromJson(specPath);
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
      throw new Error('Usage: node --import tsx src/cli/cli.ts <create|create-json|list|show> [args...]');
  }
}

main();
