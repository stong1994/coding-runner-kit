# Coding Runner Kit

一个基于 OpenClaw + Lobster 的 `coding-runner` starter kit，用于验证 `planner -> builder -> reviewer` 三角色代码开发流水线。

## 这是什么

这个仓库是 `analysis-runner` 思路在“代码开发”场景下的一版 bridge MVP。

它的目标不是立即做成完全自治的 coding agents team，而是先跑通一个可观察、可回退、可验证的多 agent 开发链路：

- `planner`：把需求整理成开发计划、架构说明、验收标准
- `builder`：依据 planner 产物进行实现
- `reviewer`：对照 planner 合同审查 builder 结果，决定打回还是通过

当前结构：

- workflow：`workflows/coding-runner.lobster`
- 核心实现：`src/core/*`
- CLI 入口：`src/cli/*`
- 本地数据目录：`.coding-runner-data/`

## 当前已经能做什么

- 创建 coding task
- 通过 Lobster 跑完整 bridge MVP workflow
- 跑通 `planner -> builder -> reviewer` 主链
- 支持 reviewer 打回一次、builder 返工一次、reviewer 再次审查
- 记录 task 状态、事件链、artifacts
- 输出结构化 delivery 文本
- 为 planner / builder / reviewer 分别绑定不同模型

## 当前状态机

当前 v1 bridge MVP 的任务状态机：

- `created`
- `planning`
- `planned`
- `implementing`
- `implemented`
- `reviewing`
- `changes_requested`
- `reworking`
- `approved`
- `completed`
- `blocked`
- `failed`

主链路大致为：

```text
created
-> planning
-> planned
-> implementing
-> implemented
-> reviewing
-> changes_requested -> reworking -> implemented -> reviewing
-> approved
-> completed
```

## 运行依赖

1. 已安装并运行 OpenClaw
2. 已启用 OpenClaw 的 Lobster 插件
3. 已安装 Lobster CLI
4. Node.js 20+
5. 可用的 npm

## 安装 Lobster CLI

```bash
npm install -g @clawdbot/lobster
```

## 安装依赖

在 `coding-runner-kit` 目录执行：

```bash
npm install
```

## 运行 workflow

```bash
lobster run workflows/coding-runner.lobster --args-json '{"request":"实现一个最小 Todo API，包含 create/list 两个接口"}'
```

如果要让 builder / reviewer 围绕某个目标仓库执行，而不是围绕 `coding-runner-kit` 自身目录执行，可以显式传入 `workspacePath`：

```bash
lobster run workflows/coding-runner.lobster --args-json '{"request":"实现一个最小 Todo API，包含 create/list 两个接口","workspacePath":"/path/to/target-repo"}'
```

## 查看结果

列出 task：

```bash
node --import tsx src/cli/cli.ts list
```

查看某个 task：

```bash
node --import tsx src/cli/cli.ts show <taskId>
```

渲染 delivery：

```bash
node --import tsx src/cli/delivery-cli.ts <taskId>
```

## 当前 artifact 合同

当前 bridge MVP 会记录这些关键 artifacts：

- `plan-doc`
- `architecture-doc`
- `acceptance-criteria`
- `implementation-summary`
- `changed-files`
- `test-report`
- `review-report`
- `validation-report`
- `rework-instructions`
- `final-summary`

## 当前抽离边界

已经在这个 starter kit 中的部分：

- coding task 类型与状态机
- 事件记录与本地 task store
- planner / builder / reviewer 的 bridge MVP 流水线
- 受控命令执行器雏形（builder / reviewer 会执行固定、偏 repo-aware 的命令并记录输出；reviewer 会根据 `package.json` 做轻量脚本探测）
- delivery renderer
- Lobster workflow 入口
- 最小 CLI

还没有完全实现 / 仍是后续工作：

- builder 真实改代码，而不是当前 bridge MVP 的模拟实现
- reviewer 真实执行测试、build、lint、diff 校验
- runtime-native 的自动事件承接，而不是当前 workflow 驱动的 bridge 形态
- 更复杂的多轮 review policy
- 自动 commit / push / PR 等更强外部动作

## 当前限制

- 当前 builder / reviewer 还是 bridge MVP 模拟逻辑，不是真实代码执行器
- 当前验证证据是模拟产物，不是实际 build/test 输出
- 当前只适合验证 runner 结构，不适合直接当生产级 coding agent team 使用
- 当前 delivery 已经可读，但还不是最终产品化形态

## 下一步建议

后续主线不应放在脚本猜测或命令小技巧上，而应放在这三件事：

1. 三角色如何绑定不同 model
2. 三角色如何通过事件 + artifacts 通信
3. 如何交付一个完整实现，而不是只返回一个状态

在这三件事稳定之前，这个仓库的定位应当保持为：

- **coding-runner starter kit / bridge MVP**
