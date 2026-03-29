import type { CodingTaskStep } from './types';

export function buildStepsFromRequest(request: string): CodingTaskStep[] {
  const normalized = request.toLowerCase();

  if (normalized.includes('api')) {
    return [
      {
        id: 'step-1',
        title: '定义接口骨架',
        goal: `围绕需求建立 API 基础结构：${request}`,
        acceptance: ['接口骨架已明确', '最小路由或入口结构已建立', '当前阶段结果可被 planner 审核'],
        status: 'pending',
      },
      {
        id: 'step-2',
        title: '补业务实现',
        goal: '补足核心 API 行为与主要处理逻辑。',
        acceptance: ['核心接口逻辑已补齐', 'builder 已提供执行证据', '当前阶段结果可继续进入下一步'],
        status: 'pending',
      },
      {
        id: 'step-3',
        title: '整理交付与验证准备',
        goal: '整理改动结果，为 reviewer 终验做准备。',
        acceptance: ['改动说明完整', '验证证据齐备', '可进入最终 reviewer 验收'],
        status: 'pending',
      },
    ];
  }

  if (normalized.includes('ui') || normalized.includes('page') || normalized.includes('frontend')) {
    return [
      {
        id: 'step-1',
        title: '搭界面骨架',
        goal: `围绕需求建立界面/页面骨架：${request}`,
        acceptance: ['页面结构已建立', '主要区域划分清楚', '当前阶段结果可被 planner 审核'],
        status: 'pending',
      },
      {
        id: 'step-2',
        title: '补交互与核心内容',
        goal: '补足核心交互、主要内容与状态处理。',
        acceptance: ['主要交互已接入', '关键内容已到位', '当前阶段结果可继续进入下一步'],
        status: 'pending',
      },
      {
        id: 'step-3',
        title: '收口样式与验证准备',
        goal: '整理界面细节，为 reviewer 终验做准备。',
        acceptance: ['样式和说明已收口', '验证证据齐备', '可进入最终 reviewer 验收'],
        status: 'pending',
      },
    ];
  }

  return [
    {
      id: 'step-1',
      title: '搭基础结构',
      goal: `围绕需求建立最小实现骨架：${request}`,
      acceptance: ['基础结构已建立', '改动范围保持最小', '当前阶段产物可被 planner 审核'],
      status: 'pending',
    },
    {
      id: 'step-2',
      title: '补核心实现',
      goal: '在已有骨架上补足核心实现内容。',
      acceptance: ['核心实现已补齐', 'builder 已提供执行证据', '当前阶段结果可继续进入下一步'],
      status: 'pending',
    },
    {
      id: 'step-3',
      title: '收口与验证准备',
      goal: '整理实现结果，为 reviewer 的终验做准备。',
      acceptance: ['改动说明已完整', '验证证据已齐备', '任务可进入最终 reviewer 验收'],
      status: 'pending',
    },
  ];
}
