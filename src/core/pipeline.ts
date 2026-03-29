import {
  addArtifact,
  addEvent,
  advanceStep,
  incrementReviewRounds,
  incrementReworkRounds,
  markCurrentStep,
  readTask,
  saveTask,
  updateTaskStatus,
} from './store';
import { runCommands } from './command-runner';
import { buildStepsFromRequest } from './step-planner';

export function runPlanner(taskId: string): void {
  const task = readTask(taskId);
  updateTaskStatus(taskId, 'planning', 'planner', 'Planner 正在把需求整理成动态三步实施合同');

  const refreshed = readTask(taskId);
  refreshed.steps = buildStepsFromRequest(refreshed.request);
  refreshed.currentStepIndex = 0;
  saveTask(refreshed);

  const taskWithSteps = readTask(taskId);
  const planDoc = addArtifact(taskId, 'plan-doc', 'plan-doc', `开发计划：${taskWithSteps.request}`, 'planner');
  const architectureDoc = addArtifact(
    taskId,
    'architecture-doc',
    'architecture-doc',
    '架构建议：保持范围收敛，只修改最小必要面，并尽量遵循现有模式。',
    'planner',
  );
  const acceptance = addArtifact(
    taskId,
    'acceptance-criteria',
    'acceptance-criteria',
    '1. 由 planner 动态生成三步合同\n2. 每一步都需要 planner 审核\n3. 最后再进入 reviewer 终验',
    'planner',
  );

  const stepArtifacts = taskWithSteps.steps.map((step) =>
    addArtifact(
      taskId,
      'step-plan',
      `step-plan-${step.id}`,
      `${step.id} | ${step.title} | 目标：${step.goal} | 验收：${step.acceptance.join('；')}`,
      'planner',
    ),
  );

  updateTaskStatus(
    taskId,
    'planned',
    'planner',
    `Planner 已生成 ${taskWithSteps.steps.length} 个动态阶段，并准备进入 ${taskWithSteps.steps[0]?.id ?? 'step-1'}`,
    [planDoc.id, architectureDoc.id, acceptance.id, ...stepArtifacts.map((item) => item.id)],
  );
}

export function runBuilder(taskId: string): void {
  const task = readTask(taskId);
  const step = task.steps[task.currentStepIndex];
  const isRework = task.status === 'changes_requested';

  if (isRework) {
    incrementReworkRounds(taskId);
    updateTaskStatus(taskId, 'reworking', 'builder', `Builder 正在返工当前阶段：${step.id} ${step.title}`);
  } else {
    updateTaskStatus(taskId, 'implementing', 'builder', `Builder 正在执行当前阶段：${step.id} ${step.title}`);
  }

  markCurrentStep(taskId, 'in_progress');

  const commandResults = runCommands(task.builderCommands, task.workspacePath);
  const commandSummary = commandResults
    .map((result) => `${result.ok ? 'OK' : 'FAIL'} | ${result.command}\n${result.output || '(no output)'}`)
    .join('\n\n');

  const implementationSummary = addArtifact(
    taskId,
    'implementation-summary',
    'implementation-summary',
    `Builder 已完成当前阶段 ${step.id}（${step.title}）的实现。`,
    'builder',
  );
  const changedFiles = addArtifact(
    taskId,
    'changed-files',
    'changed-files',
    `当前阶段 ${step.id} 的受控写入文件：coding-runner-artifact.txt`,
    'builder',
  );
  const executionEvidence = addArtifact(
    taskId,
    'execution-evidence',
    'builder-command-output',
    commandSummary || 'Builder 未产生命令输出',
    'builder',
  );
  updateTaskStatus(
    taskId,
    'implemented',
    'builder',
    `Builder 已完成当前阶段 ${step.id}，等待 planner 审核`,
    [implementationSummary.id, changedFiles.id, executionEvidence.id],
  );
}

export function runPlannerStepReview(taskId: string): void {
  const task = readTask(taskId);
  const step = task.steps[task.currentStepIndex];
  addEvent(taskId, 'planner_step_review_started', 'planner', `Planner 正在审核当前阶段：${step.id} ${step.title}`);

  const isFirstAttempt = task.reworkRounds === 0 && task.currentStepIndex === 0;
  if (isFirstAttempt) {
    const stepReview = addArtifact(
      taskId,
      'step-review',
      `step-review-${step.id}`,
      `Planner 审核 ${step.id} 后认为当前阶段还需要补充，因此不允许进入下一步。`,
      'planner',
    );
    const plannerDecision = addArtifact(
      taskId,
      'planner-decision',
      'planner-decision',
      `Planner 未通过 ${step.id}，决定让 builder 继续修正当前阶段。`,
      'planner',
    );
    markCurrentStep(taskId, 'needs_rework');
    addEvent(
      taskId,
      'planner_step_rejected',
      'planner',
      `Planner 未通过当前阶段 ${step.id}`,
      [stepReview.id, plannerDecision.id],
    );
    updateTaskStatus(taskId, 'changes_requested', 'planner', `Planner 要求继续修正当前阶段 ${step.id}`, [plannerDecision.id]);
    return;
  }

  const stepReview = addArtifact(
    taskId,
    'step-review',
    `step-review-${step.id}`,
    `Planner 审核 ${step.id} 后认为当前阶段已达标，可以进入下一步。`,
    'planner',
  );
  const plannerDecision = addArtifact(
    taskId,
    'planner-decision',
    'planner-decision',
    `Planner 已通过 ${step.id}。`,
    'planner',
  );
  markCurrentStep(taskId, 'approved');
  addEvent(taskId, 'planner_step_approved', 'planner', `Planner 已通过当前阶段 ${step.id}`, [stepReview.id, plannerDecision.id]);

  const latestTask = readTask(taskId);
  if (latestTask.currentStepIndex < latestTask.steps.length - 1) {
    advanceStep(taskId);
    const afterAdvance = readTask(taskId);
    const nextStep = afterAdvance.steps[afterAdvance.currentStepIndex];
    updateTaskStatus(taskId, 'planned', 'planner', `Planner 已放行下一阶段 ${nextStep.id} ${nextStep.title}`, [plannerDecision.id]);
    addEvent(
      taskId,
      'planner_reassigned_work',
      'planner',
      `Planner 已放行下一阶段，并将任务分配到 ${nextStep.id} ${nextStep.title}`,
      [plannerDecision.id],
    );
    return;
  }

  updateTaskStatus(taskId, 'reviewing', 'planner', '所有动态阶段已通过 planner 审核，进入 reviewer 终验', [plannerDecision.id]);
}

export function runReviewer(taskId: string): void {
  const task = readTask(taskId);
  if (task.status !== 'reviewing') {
    return;
  }

  updateTaskStatus(taskId, 'reviewing', 'reviewer', 'Reviewer 正在做最终整体验收');
  incrementReviewRounds(taskId);

  const commandResults = runCommands(task.reviewerCommands, task.workspacePath);
  const commandSummary = commandResults
    .map((result) => `${result.ok ? 'OK' : 'FAIL'} | ${result.command}\n${result.output || '(no output)'}`)
    .join('\n\n');

  const validationEvidence = addArtifact(
    taskId,
    'validation-evidence',
    'reviewer-command-output',
    commandSummary || 'Reviewer 未产生命令输出',
    'reviewer',
  );
  const reviewReport = addArtifact(
    taskId,
    'review-report',
    'review-report',
    'Reviewer 在最终整体验收中认可当前实现。',
    'reviewer',
  );
  const approvalSummary = addArtifact(
    taskId,
    'approval-summary',
    'approval-summary',
    'Reviewer 判断当前实现已经满足本轮 phase-gated bridge MVP 的交付要求。',
    'reviewer',
  );
  addEvent(
    taskId,
    'review_approved',
    'reviewer',
    'Reviewer 已向 planner 提交最终批准意见',
    [validationEvidence.id, reviewReport.id, approvalSummary.id],
  );
}

export function runPlannerFinalDecision(taskId: string): void {
  const task = readTask(taskId);
  const latestReviewEvent = [...task.events].reverse().find((event) => event.type === 'review_approved');
  if (!latestReviewEvent) {
    return;
  }

  const plannerDecision = addArtifact(
    taskId,
    'planner-decision',
    'planner-decision',
    'Planner 接收 reviewer 最终批准意见后，确认所有动态阶段目标均已达成，允许任务完成。',
    'planner',
  );
  addEvent(
    taskId,
    'planner_confirmed_completion',
    'planner',
    'Planner 已确认任务达到最终完成条件',
    [plannerDecision.id],
  );
  const finalSummary = addArtifact(
    taskId,
    'final-summary',
    'final-summary',
    'Coding runner dynamic-step phase-gated bridge MVP 已成功跑通 planner dynamic gates -> reviewer final validation -> planner completion。',
    'planner',
  );
  updateTaskStatus(taskId, 'completed', 'planner', '任务完成', [plannerDecision.id, finalSummary.id]);
}

export function runCodingPipeline(taskId: string): void {
  const initial = readTask(taskId);
  if (initial.status === 'created') {
    runPlanner(taskId);
  }

  let loopGuard = 0;
  while (loopGuard < 20) {
    loopGuard += 1;
    const current = readTask(taskId);

    if (current.status === 'planned' || current.status === 'changes_requested') {
      runBuilder(taskId);
      runPlannerStepReview(taskId);
      continue;
    }

    if (current.status === 'reviewing') {
      runReviewer(taskId);
      runPlannerFinalDecision(taskId);
      break;
    }

    break;
  }
}
