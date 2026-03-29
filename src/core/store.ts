import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type {
  CodingActor,
  CodingArtifactKind,
  CodingTaskArtifact,
  CodingTaskEvent,
  CodingTaskRecord,
  CodingTaskStatus,
  CodingTaskStep,
  CreateCodingTaskInput,
} from './types';
import { defaultBuilderCommands, defaultReviewerCommands } from './repo-commands';
import { announceEvent } from './event-announcer';

const projectRoot = process.cwd();
const dataRoot = path.join(projectRoot, '.coding-runner-data');
const tasksDir = path.join(dataRoot, 'tasks');

function ensureDirs(): void {
  for (const dir of [dataRoot, tasksDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function taskPath(taskId: string): string {
  return path.join(tasksDir, `${taskId}.json`);
}

function nextTaskId(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const stamp = `${yyyy}${mm}${dd}`;
  const files = fs.existsSync(tasksDir) ? fs.readdirSync(tasksDir) : [];
  const todays = files.filter((name) => name.startsWith(`coding-task-${stamp}-`) && name.endsWith('.json'));
  const seq = String(todays.length + 1).padStart(3, '0');
  return `coding-task-${stamp}-${seq}`;
}

function modelForActor(record: CodingTaskRecord, actor: CodingActor): string | undefined {
  switch (actor) {
    case 'planner':
      return record.plannerModel;
    case 'builder':
      return record.builderModel;
    case 'reviewer':
      return record.reviewerModel;
    default:
      return undefined;
  }
}

function event(
  record: CodingTaskRecord,
  type: CodingTaskEvent['type'],
  actor: CodingActor,
  message: string,
  artifactRefs?: string[],
  payload?: Record<string, unknown>,
): CodingTaskEvent {
  return {
    id: randomUUID(),
    type,
    actor,
    model: modelForActor(record, actor),
    message,
    artifactRefs,
    createdAt: nowIso(),
    payload,
  };
}

export function createTask(input: CreateCodingTaskInput): CodingTaskRecord {
  ensureDirs();
  const timestamp = nowIso();
  const workspacePath = input.workspacePath ?? process.cwd();
  const record: CodingTaskRecord = {
    id: nextTaskId(),
    title: input.title,
    request: input.request,
    workspacePath,
    builderCommands: input.builderCommands ?? defaultBuilderCommands(workspacePath),
    reviewerCommands: input.reviewerCommands ?? defaultReviewerCommands(workspacePath),
    delivery: input.delivery,
    status: 'created',
    plannerModel: input.plannerModel,
    builderModel: input.builderModel,
    reviewerModel: input.reviewerModel,
    progress: 'Task created',
    reviewRounds: 0,
    reworkRounds: 0,
    currentStepIndex: 0,
    steps: [],
    artifacts: [],
    events: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const createdEvent = event(record, 'task_created', 'system', 'Coding task created');
  record.events.push(createdEvent);
  saveTask(record);
  announceEvent(record, createdEvent);
  return record;
}

export function saveTask(record: CodingTaskRecord): void {
  ensureDirs();
  fs.writeFileSync(taskPath(record.id), JSON.stringify(record, null, 2));
}

export function readTask(taskId: string): CodingTaskRecord {
  return JSON.parse(fs.readFileSync(taskPath(taskId), 'utf8')) as CodingTaskRecord;
}

export function listTasks(): CodingTaskRecord[] {
  ensureDirs();
  return fs
    .readdirSync(tasksDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => JSON.parse(fs.readFileSync(path.join(tasksDir, name), 'utf8')) as CodingTaskRecord);
}

export function updateTaskStatus(
  taskId: string,
  status: CodingTaskStatus,
  actor: CodingActor,
  message: string,
  artifactRefs?: string[],
): CodingTaskRecord {
  const record = readTask(taskId);
  record.status = status;
  record.progress = message;
  record.updatedAt = nowIso();
  const statusEvent = event(record, mapStatusToEvent(status), actor, message, artifactRefs);
  record.events.push(statusEvent);
  saveTask(record);
  announceEvent(record, statusEvent);
  return record;
}

export function addArtifact(
  taskId: string,
  kind: CodingArtifactKind,
  label: string,
  value: string,
  actor?: CodingActor,
): CodingTaskArtifact {
  const record = readTask(taskId);
  const artifact: CodingTaskArtifact = {
    id: randomUUID(),
    kind,
    label,
    value,
    actor,
    model: actor ? modelForActor(record, actor) : undefined,
    createdAt: nowIso(),
  };
  record.artifacts.push(artifact);
  record.updatedAt = nowIso();
  saveTask(record);
  return artifact;
}

export function addEvent(
  taskId: string,
  type: CodingTaskEvent['type'],
  actor: CodingActor,
  message: string,
  artifactRefs?: string[],
  payload?: Record<string, unknown>,
): CodingTaskRecord {
  const record = readTask(taskId);
  const newEvent = event(record, type, actor, message, artifactRefs, payload);
  record.events.push(newEvent);
  record.updatedAt = nowIso();
  saveTask(record);
  announceEvent(record, newEvent);
  return record;
}

export function incrementReviewRounds(taskId: string): CodingTaskRecord {
  const record = readTask(taskId);
  record.reviewRounds += 1;
  record.updatedAt = nowIso();
  saveTask(record);
  return record;
}

export function incrementReworkRounds(taskId: string): CodingTaskRecord {
  const record = readTask(taskId);
  record.reworkRounds += 1;
  record.updatedAt = nowIso();
  saveTask(record);
  return record;
}

export function markCurrentStep(taskId: string, status: CodingTaskStep['status']): CodingTaskRecord {
  const record = readTask(taskId);
  const step = record.steps[record.currentStepIndex];
  if (step) {
    step.status = status;
    record.updatedAt = nowIso();
    saveTask(record);
  }
  return record;
}

export function advanceStep(taskId: string): CodingTaskRecord {
  const record = readTask(taskId);
  if (record.currentStepIndex < record.steps.length - 1) {
    record.currentStepIndex += 1;
  }
  record.updatedAt = nowIso();
  saveTask(record);
  return record;
}

function mapStatusToEvent(status: CodingTaskStatus): CodingTaskEvent['type'] {
  switch (status) {
    case 'planning':
      return 'planning_started';
    case 'planned':
      return 'plan_ready';
    case 'implementing':
    case 'reworking':
      return 'implementation_started';
    case 'implemented':
      return 'implementation_ready';
    case 'reviewing':
      return 'review_started';
    case 'changes_requested':
      return 'review_changes_requested';
    case 'approved':
      return 'review_approved';
    case 'completed':
      return 'task_completed';
    case 'blocked':
      return 'task_blocked';
    case 'failed':
      return 'task_failed';
    default:
      return 'task_created';
  }
}
