import { runCodingPipeline } from '../core/pipeline';

const [, , taskId] = process.argv;
if (!taskId) {
  throw new Error('Usage: node --import tsx src/cli/pipeline-cli.ts <taskId>');
}

runCodingPipeline(taskId);
process.stdout.write(`${JSON.stringify({ ok: true, taskId }, null, 2)}\n`);
