import {
  addArtifact,
  addEvent,
  incrementReviewRounds,
  incrementReworkRounds,
  readTask,
  updateTaskStatus,
} from './store';
import { runCommands } from './command-runner';

export function runPlanner(taskId: string): void {
  const task = readTask(taskId);
  updateTaskStatus(taskId, 'planning', 'planner', 'Planner 正在把需求整理成实施合同');
  const planDoc = addArtifact(taskId, 'plan-doc', 'plan-doc', `开发计划：${task.request}`, 'planner');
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
    '1. 实现目标行为\n2. 保持改动范围可控\n3. 提供验证证据',
    'planner',
  );
  updateTaskStatus(
    taskId,
    'planned',
    'planner',
    'Planner 已完成开发计划、架构说明和验收标准',
    [planDoc.id, architectureDoc.id, acceptance.id],
  );
}

export function runBuilder(taskId: string): void {
  const task = readTask(taskId);
  const isRework = task.status === 'changes_requested';
  if (isRework) {
    incrementReworkRounds(taskId);
    updateTaskStatus(taskId, 'reworking', 'builder', 'Builder 正在根据 reviewer 意见进行返工');
  } else {
    updateTaskStatus(taskId, 'implementing', 'builder', 'Builder 正在依据 planner 产物进行开发');
  }

  const commandResults = runCommands(task.builderCommands, task.workspacePath);
  const commandSummary = commandResults
    .map((result) => `${result.ok ? 'OK' : 'FAIL'} | ${result.command}\n${result.output || '(no output)'}`)
    .join('\n\n');

  const implementationSummary = addArtifact(
    taskId,
    'implementation-summary',
    'implementation-summary',
    'Builder 已根据 planner 合同完成本轮实现。',
    'builder',
  );
  const changedFiles = addArtifact(
    taskId,
    'changed-files',
    'changed-files',
    '当前受控写入文件：coding-runner-artifact.txt',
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
    'Builder 已完成实现，并发出 implementation_ready 事件',
    [implementationSummary.id, changedFiles.id, executionEvidence.id],
  );
}

export function runReviewer(taskId: string): void {
  const task = readTask(taskId);
  updateTaskStatus(taskId, 'reviewing', 'reviewer', 'Reviewer 正在对照 planner 合同验证实现结果');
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

  const existingRework = task.reworkRounds;
  if (existingRework < 1) {
    const reviewReport = addArtifact(
      taskId,
      'review-report',
      'review-report',
      'Reviewer 发现当前实现与合同之间还有缺口，因此在 MVP 流程中要求进行一轮返工。',
      'reviewer',
    );
    const reworkInstructions = addArtifact(
      taskId,
      'rework-instructions',
      'rework-instructions',
      '进一步收紧实现与验收标准的对齐，并补充更清晰的验证证据。',
      'reviewer',
    );
    const failedCriteria = addArtifact(
      taskId,
      'failed-criteria',
      'failed-criteria',
      '当前实现尚未充分证明其满足全部验收标准。',
      'reviewer',
    );
    updateTaskStatus(
      taskId,
      'changes_requested',
      'reviewer',
      'Reviewer 已向 builder 提出修改要求',
      [validationEvidence.id, reviewReport.id, reworkInstructions.id, failedCriteria.id],
    );
    return;
  }

  const reviewReport = addArtifact(
    taskId,
    'review-report',
    'review-report',
    'Reviewer 在检查 planner 合同、实现摘要和验证证据后，认可当前实现。',
    'reviewer',
  );
  const approvalSummary = addArtifact(
    taskId,
    'approval-summary',
    'approval-summary',
    'Reviewer 判断当前实现已经满足本轮 bridge MVP 的交付要求。',
    'reviewer',
  );
  updateTaskStatus(
    taskId,
    'approved',
    'reviewer',
    'Reviewer 已批准实现结果',
    [validationEvidence.id, reviewReport.id, approvalSummary.id],
  );
  addEvent(taskId, 'task_completed', 'planner', 'Planner 在 reviewer 批准后确认任务完成', [approvalSummary.id]);
  const finalSummary = addArtifact(
    taskId,
    'final-summary',
    'final-summary',
    'Coding runner bridge MVP 已成功跑通 planner -> builder -> reviewer 主链。',
    'planner',
  );
  updateTaskStatus(taskId, 'completed', 'planner', '任务完成', [finalSummary.id]);
}

export function runCodingPipeline(taskId: string): void {
  const task = readTask(taskId);
  if (task.status === 'created') {
    runPlanner(taskId);
    runBuilder(taskId);
    runReviewer(taskId);
    return;
  }

  if (task.status === 'changes_requested') {
    runBuilder(taskId);
    runReviewer(taskId);
  }
}
