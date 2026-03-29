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
  | 'implementation_question'
  | 'implementation_blocked'
  | 'implementation_scope_conflict'
  | 'planner_step_review_started'
  | 'planner_step_approved'
  | 'planner_step_rejected'
  | 'planner_reassigned_work'
  | 'review_started'
  | 'review_concern'
  | 'review_changes_requested'
  | 'review_contract_conflict'
  | 'review_approved'
  | 'planner_revised_contract'
  | 'planner_confirmed_completion'
  | 'human_escalation_required'
  | 'task_completed'
  | 'task_blocked'
  | 'task_failed';

export type CodingArtifactKind =
  | 'plan-doc'
  | 'architecture-doc'
  | 'acceptance-criteria'
  | 'risk-notes'
  | 'step-plan'
  | 'step-review'
  | 'implementation-summary'
  | 'changed-files'
  | 'execution-evidence'
  | 'validation-evidence'
  | 'review-report'
  | 'rework-instructions'
  | 'failed-criteria'
  | 'approval-summary'
  | 'planner-decision'
  | 'final-summary'
  | 'command-output';

export type CodingActor = 'planner' | 'builder' | 'reviewer' | 'system';
export type CodingStepStatus = 'pending' | 'in_progress' | 'needs_rework' | 'approved';

export interface CodingTaskStep {
  id: string;
  title: string;
  goal: string;
  acceptance: string[];
  status: CodingStepStatus;
}

export interface CodingDeliveryContext {
  channel?: string;
  target?: string;
  threadId?: string;
}

export interface StructuredCommand {
  kind: 'exec' | 'write-file';
  command?: string;
  argv?: string[];
  filePath?: string;
  content?: string;
}

export type CodingCommand = string | StructuredCommand;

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
  builderCommands: CodingCommand[];
  reviewerCommands: CodingCommand[];
  delivery?: CodingDeliveryContext;
  status: CodingTaskStatus;
  plannerModel?: string;
  builderModel?: string;
  reviewerModel?: string;
  progress: string;
  reviewRounds: number;
  reworkRounds: number;
  currentStepIndex: number;
  steps: CodingTaskStep[];
  artifacts: CodingTaskArtifact[];
  events: CodingTaskEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCodingTaskInput {
  title: string;
  request: string;
  workspacePath?: string;
  builderCommands?: CodingCommand[];
  reviewerCommands?: CodingCommand[];
  delivery?: CodingDeliveryContext;
  plannerModel?: string;
  builderModel?: string;
  reviewerModel?: string;
}
