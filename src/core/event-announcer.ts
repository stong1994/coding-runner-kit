import fs from 'node:fs';
import path from 'node:path';
import type { CodingTaskEvent, CodingTaskRecord } from './types';

const dataRoot = path.join(process.cwd(), '.coding-runner-data');
const announcementsPath = path.join(dataRoot, 'announcements.log');
const outboxPath = path.join(dataRoot, 'announcements.outbox.jsonl');

const ANNOUNCED_EVENT_TYPES = new Set([
  'plan_ready',
  'planner_step_review_started',
  'planner_step_rejected',
  'planner_step_approved',
  'planner_reassigned_work',
  'review_started',
  'review_changes_requested',
  'review_approved',
  'planner_confirmed_completion',
  'human_escalation_required',
  'task_completed',
]);

export function announceEvent(task: CodingTaskRecord, event: CodingTaskEvent): void {
  if (!ANNOUNCED_EVENT_TYPES.has(event.type)) {
    return;
  }

  if (!shouldAnnounce(task, event)) {
    return;
  }

  const step = task.steps[task.currentStepIndex];
  const lines = [
    `[coding-runner] ${task.id}`,
    `event=${event.type}`,
    `actor=${event.actor}`,
    event.model ? `model=${event.model}` : undefined,
    step ? `step=${task.currentStepIndex + 1}/${task.steps.length} ${step.id} ${step.title}` : undefined,
    `message=${event.message}`,
    task.delivery?.channel ? `channel=${task.delivery.channel}` : undefined,
    task.delivery?.target ? `target=${task.delivery.target}` : undefined,
    task.delivery?.threadId ? `thread=${task.delivery.threadId}` : undefined,
  ]
    .filter(Boolean)
    .join(' | ');

  fs.mkdirSync(dataRoot, { recursive: true });
  fs.appendFileSync(announcementsPath, `${lines}\n`);

  if (!process.env.CODING_RUNNER_ENABLE_OUTBOX) {
    return;
  }

  const message = renderAnnouncement(task, event);
  const envelope = {
    taskId: task.id,
    eventId: event.id,
    channel: task.delivery?.channel,
    target: task.delivery?.target,
    threadId: task.delivery?.threadId,
    message,
    createdAt: new Date().toISOString(),
  };
  fs.appendFileSync(outboxPath, `${JSON.stringify(envelope)}\n`);
}

function shouldAnnounce(task: CodingTaskRecord, event: CodingTaskEvent): boolean {
  if (event.type === 'plan_ready') {
    return task.currentStepIndex === 0;
  }

  if (event.type === 'review_started' && event.actor === 'reviewer') {
    return false;
  }

  return true;
}

function renderAnnouncement(task: CodingTaskRecord, event: CodingTaskEvent): string {
  const step = task.steps[task.currentStepIndex];
  const stepLabel = step ? `Step ${task.currentStepIndex + 1}/${task.steps.length} · ${step.title}` : 'Step unknown';

  switch (event.type) {
    case 'plan_ready':
      return `${stepLabel}\nPlanner 已生成阶段合同，准备进入执行。`;
    case 'planner_step_review_started':
      return `${stepLabel}\nPlanner 正在审核当前阶段。`;
    case 'planner_step_rejected':
      return `${stepLabel}\nPlanner 未通过，当前阶段需要返工。`;
    case 'planner_step_approved':
      return `${stepLabel}\nPlanner 已通过当前阶段。`;
    case 'planner_reassigned_work':
      return `${stepLabel}\nPlanner 已放行下一阶段，builder 继续执行。`;
    case 'review_started':
      return `${stepLabel}\n进入 reviewer 终验。`;
    case 'review_changes_requested':
      return `${stepLabel}\n当前阶段需要继续修正。`;
    case 'review_approved':
      return `${stepLabel}\nReviewer 已通过最终验收。`;
    case 'planner_confirmed_completion':
      return `${stepLabel}\nPlanner 已确认任务达到完成条件。`;
    case 'human_escalation_required':
      return `${stepLabel}\n需要人工介入决策。`;
    case 'task_completed':
      return `${stepLabel}\n任务完成。`;
    default:
      return `${stepLabel}\n${event.message}`;
  }
}
