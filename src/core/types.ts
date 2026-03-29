export type CodingTaskStatus =
  | 'created'
  | 'planning'
  | 'planned'
  | 'implementing'
  | 'implemented'
  | 'reviewing'
  | 'changes_requested'
  | 'reworking'
  | 'approved'
  | 'completed'
  | 'blocked'
  | 'failed';

export type CodingEventType =
  | 'task_created'
  | 'planning_started'
  | 'plan_ready'
  | 'implementation_started'
  | 'implementation_ready'
  | 'review_started'
  | 'review_changes_requested'
  | 'review_approved'
  | 'task_completed'
  | 'task_blocked'
  | 'task_failed';

export type CodingArtifactKind =
  | 'plan-doc'
  | 'architecture-doc'
  | 'acceptance-criteria'
  | 'risk-notes'
  | 'implementation-summary'
  | 'changed-files'
  | 'execution-evidence'
  | 'validation-evidence'
  | 'review-report'
  | 'rework-instructions'
  | 'failed-criteria'
  | 'approval-summary'
  | 'final-summary'
  | 'command-output';

export type CodingActor = 'planner' | 'builder' | 'reviewer' | 'system';

export interface CodingTaskEvent {
  id: string;
  type: CodingEventType;
  actor: CodingActor;
  model?: string;
  message: string;
  artifactRefs?: string[];
  createdAt: string;
  payload?: Record<string, unknown>;
}

export interface CodingTaskArtifact {
  id: string;
  kind: CodingArtifactKind;
  label: string;
  value: string;
  actor?: CodingActor;
  model?: string;
  createdAt: string;
}

export interface CodingTaskRecord {
  id: string;
  title: string;
  request: string;
  workspacePath: string;
  builderCommands: string[];
  reviewerCommands: string[];
  status: CodingTaskStatus;
  plannerModel?: string;
  builderModel?: string;
  reviewerModel?: string;
  progress: string;
  reviewRounds: number;
  reworkRounds: number;
  artifacts: CodingTaskArtifact[];
  events: CodingTaskEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCodingTaskInput {
  title: string;
  request: string;
  workspacePath?: string;
  builderCommands?: string[];
  reviewerCommands?: string[];
  plannerModel?: string;
  builderModel?: string;
  reviewerModel?: string;
}
