import { readTask } from './store';

export function buildDeliveredTaskSummary(taskId: string): string {
  const task = readTask(taskId);
  const latestByLabel = (label: string): string | undefined => {
    const items = task.artifacts.filter((item) => item.label === label);
    return items.length ? items[items.length - 1]?.value : undefined;
  };

  const allByLabel = (label: string): string[] => task.artifacts.filter((item) => item.label === label).map((item) => item.value);

  const planDoc = latestByLabel('plan-doc');
  const architectureDoc = latestByLabel('architecture-doc');
  const acceptanceCriteria = latestByLabel('acceptance-criteria');
  const implementationSummary = latestByLabel('implementation-summary');
  const changedFiles = latestByLabel('changed-files');
  const builderEvidence = latestByLabel('builder-command-output');
  const reviewerEvidence = latestByLabel('reviewer-command-output');
  const reviewReport = latestByLabel('review-report');
  const failedCriteria = latestByLabel('failed-criteria');
  const reworkInstructions = latestByLabel('rework-instructions');
  const approvalSummary = latestByLabel('approval-summary');
  const finalSummary = latestByLabel('final-summary');

  const reviewHistory = allByLabel('review-report');
  const showOnlyApprovedConclusion = task.status === 'completed' || task.status === 'approved';

  const openRisks = showOnlyApprovedConclusion
    ? '当前仍属于 bridge MVP：builder/reviewer 虽然已有真实命令执行与证据回写，但还不是完整的业务代码生成与深度验证链。'
    : '当前任务尚未完成闭环，仍需继续返工或人工介入。';

  return [
    `**Coding Runner 完整交付**`,
    `- 任务: ${task.id}`,
    `- 标题: ${task.title}`,
    `- 状态: ${task.status}`,
    '',
    `**Summary**`,
    finalSummary ? `- ${flatten(finalSummary)}` : `- 当前任务状态：${task.status}`,
    '',
    `**Role Models**`,
    `- Planner: ${task.plannerModel ?? '未设置'}`,
    `- Builder: ${task.builderModel ?? '未设置'}`,
    `- Reviewer: ${task.reviewerModel ?? '未设置'}`,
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
    `**Validation Result**`,
    reviewReport ? `- 审查结论: ${flatten(reviewReport)}` : '- 审查结论: 暂无',
    reviewerEvidence ? `- 验证证据: ${flatten(reviewerEvidence)}` : '- 验证证据: 暂无',
    approvalSummary ? `- 批准摘要: ${flatten(approvalSummary)}` : undefined,
    !showOnlyApprovedConclusion && failedCriteria ? `- 失败标准: ${flatten(failedCriteria)}` : undefined,
    !showOnlyApprovedConclusion && reworkInstructions ? `- 返工要求: ${flatten(reworkInstructions)}` : undefined,
    '',
    reviewHistory.length > 1 ? `**Review History**` : undefined,
    reviewHistory.length > 1 ? `- 共经历 ${reviewHistory.length} 轮 reviewer 结论，当前主结论展示的是最后一轮有效结果。` : undefined,
    '',
    `**Open Risks**`,
    `- ${openRisks}`,
    '',
    `**Final Decision**`,
    showOnlyApprovedConclusion
      ? '- 结论：当前任务已完成 bridge MVP 定义下的完整实现交付闭环。'
      : '- 结论：当前任务尚未完成完整实现交付闭环。',
  ]
    .filter((value) => value !== undefined && value !== '')
    .join('\n');
}

function flatten(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}
