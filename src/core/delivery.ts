import { readTask } from './store';

export function buildDeliveredTaskSummary(taskId: string): string {
  const task = readTask(taskId);
  const latestByLabel = (label: string): string | undefined => {
    const items = task.artifacts.filter((item) => item.label === label);
    return items.length ? items[items.length - 1]?.value : undefined;
  };

  const allByLabel = (label: string): string[] => task.artifacts.filter((item) => item.label === label).map((item) => item.value);
  const allByKind = (kind: string): string[] => task.artifacts.filter((item) => item.kind === kind).map((item) => item.value);

  const planDoc = latestByLabel('plan-doc');
  const architectureDoc = latestByLabel('architecture-doc');
  const acceptanceCriteria = latestByLabel('acceptance-criteria');
  const implementationSummary = latestByLabel('implementation-summary');
  const changedFiles = latestByLabel('changed-files');
  const builderEvidence = latestByLabel('builder-command-output');
  const reviewerEvidence = latestByLabel('reviewer-command-output');
  const reviewReport = latestByLabel('review-report');
  const approvalSummary = latestByLabel('approval-summary');
  const plannerDecision = latestByLabel('planner-decision');
  const finalSummary = latestByLabel('final-summary');

  const stepReviews = allByKind('step-review');
  const reviewHistory = allByLabel('review-report');

  const stepProgress = task.steps.map((step) => `- ${step.id} | ${step.title} | 状态: ${step.status}`).join('\n');

  return [
    `**Coding Runner 完整交付**`,
    `- 任务: ${task.id}`,
    `- 标题: ${task.title}`,
    `- 状态: ${task.status}`,
    `- 当前阶段索引: ${task.currentStepIndex + 1}/${task.steps.length}`,
    '',
    `**Summary**`,
    finalSummary ? `- ${flatten(finalSummary)}` : `- 当前任务状态：${task.status}`,
    '',
    `**Role Models**`,
    `- Planner: ${task.plannerModel ?? '未设置'}`,
    `- Builder: ${task.builderModel ?? '未设置'}`,
    `- Reviewer: ${task.reviewerModel ?? '未设置'}`,
    '',
    `**Step Progress**`,
    stepProgress,
    '',
    `**Plan Contract**`,
    planDoc ? `- 开发计划: ${flatten(planDoc)}` : '- 开发计划: 暂无',
    architectureDoc ? `- 架构说明: ${flatten(architectureDoc)}` : '- 架构说明: 暂无',
    acceptanceCriteria ? `- 验收标准: ${flatten(acceptanceCriteria)}` : '- 验收标准: 暂无',
    '',
    `**Implementation Result**`,
    implementationSummary ? `- 实现摘要: ${flatten(implementationSummary)}` : '- 实现摘要: 暂无',
    changedFiles ? `- 改动文件: ${flatten(changedFiles)}` : '- 改动文件: 暂无',
    builderEvidence ? `- 执行证据: ${flatten(builderEvidence)}` : '- 执行证据: 暂无',
    '',
    `**Planner Gate Decisions**`,
    stepReviews.length ? stepReviews.map((item) => `- ${flatten(item)}`).join('\n') : '- 暂无阶段审核记录',
    plannerDecision ? `- 最终决策: ${flatten(plannerDecision)}` : undefined,
    '',
    `**Validation Result**`,
    reviewReport ? `- 审查结论: ${flatten(reviewReport)}` : '- 审查结论: 暂无',
    reviewerEvidence ? `- 验证证据: ${flatten(reviewerEvidence)}` : '- 验证证据: 暂无',
    approvalSummary ? `- 批准摘要: ${flatten(approvalSummary)}` : undefined,
    '',
    reviewHistory.length > 1 ? `**Review History**` : undefined,
    reviewHistory.length > 1 ? `- 共经历 ${reviewHistory.length} 轮 reviewer 结论，当前主结论展示的是最后一轮有效结果。` : undefined,
    '',
    `**Open Risks**`,
    `- 当前仍属于 phase-gated bridge MVP：已经具备阶段 gate 和最终终验，但 builder/reviewer 仍未进入完整业务代码实现与深度验证。`,
    '',
    `**Final Decision**`,
    task.status === 'completed'
      ? '- 结论：当前任务已完成 phase-gated bridge MVP 定义下的完整实现交付闭环。'
      : '- 结论：当前任务尚未完成 phase-gated bridge MVP 定义下的完整实现交付闭环。',
  ]
    .filter((value) => value !== undefined && value !== '')
    .join('\n');
}

function flatten(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}
