# Coding Runner Kit

一个基于 OpenClaw + Lobster 的 `coding-runner` starter kit，用于验证 `planner -> builder -> reviewer` 三角色代码开发流水线。

## 这是什么

这个仓库是 `analysis-runner` 思路在“代码开发”场景下的一版 bridge MVP。

它的目标不是立即做成完全自治的 coding agents team，而是先跑通一个可观察、可回退、可验证的多 agent 开发链路：

- `planner`：把需求整理成阶段合同，并在每个 step 后做 gate decision
- `builder`：依据 planner 产物进行实现
- `reviewer`：在所有 step 通过后做最终整体验收

当前结构：

- workflow：`workflows/coding-runner.lobster`
- 核心实现：`src/core/*`
- CLI 入口：`src/cli/*`
- 本地数据目录：`.coding-runner-data/`

## 当前已经能做什么

- 创建 coding task
- 通过 Lobster 跑完整 bridge MVP workflow
- 跑通 phase-gated 主链：`planner step gates -> reviewer final validation -> planner completion`
- 支持 planner 动态生成 steps，而不是固定死模板
- 支持 reviewer 打回一次、builder 返工一次、planner 再次决策
- 记录 task 状态、事件链、artifacts
- 输出结构化 delivery 文本
- 为 planner / builder / reviewer 分别绑定不同模型
- 产出 step progress milestone，并可进一步转成频道播报消息
- 支持通过 JSON task spec 注入自定义 builder / reviewer 命令
- 支持结构化命令（`exec` / `write-file`），可以真实生成文件并执行命令

## 当前状态机

当前 bridge MVP 的任务状态机：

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

主链路现在更接近：

```text
created
-> planning
-> planned
-> implementing(step-1)
-> planner step gate
   -> changes_requested(step-1)
   -> reworking(step-1)
   -> implementing(step-1)
   -> planner step gate
-> planned(step-2)
-> implementing(step-2)
-> planner step gate
-> planned(step-3)
-> implementing(step-3)
-> planner step gate
-> reviewing(final)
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

查看待发送的 step progress / channel hook payload：

```bash
node --import tsx src/cli/announce-dispatch-cli.ts
```

## 自定义任务入口（JSON task spec）

如果你想让 `coding-runner` 跑一个真实的小任务，而不是使用默认 bridge 命令，可以通过 `create-json` 传入完整 task spec：

```bash
node --import tsx src/cli/cli.ts create-json demo-random-py-task.json
```

最小示例：

```json
{
  "title": "编写 90~100 随机数 Python 脚本",
  "request": "编写一个 Python 脚本，生成 90 到 100 之间的随机整数，并打印出来。",
  "workspacePath": "/path/to/demo-random-py",
  "builderCommands": [
    {
      "kind": "write-file",
      "filePath": "random_90_100.py",
      "content": "import random\n\nvalue = random.randint(90, 100)\nprint(value)\n"
    },
    {
      "kind": "exec",
      "command": "python3",
      "argv": ["random_90_100.py"]
    }
  ],
  "reviewerCommands": [
    {
      "kind": "exec",
      "command": "python3",
      "argv": ["random_90_100.py"]
    }
  ]
}
```

### 结构化命令格式

当前支持两种结构化命令：

- `write-file`
  - 用于直接写目标文件
- `exec`
  - 用于直接执行可执行文件和参数数组

示例：

```json
{
  "kind": "exec",
  "command": "python3",
  "argv": ["random_90_100.py"]
}
```

相比 shell 字符串，这种格式更稳，适合真实 coding task。

## 当前 artifact 合同

当前 bridge MVP 会记录这些关键 artifacts：

- `plan-doc`
- `architecture-doc`
- `acceptance-criteria`
- `step-plan`
- `step-review`
- `implementation-summary`
- `changed-files`
- `execution-evidence`
- `validation-evidence`
- `review-report`
- `approval-summary`
- `planner-decision`
- `final-summary`

## 当前抽离边界

已经在这个 starter kit 中的部分：

- coding task 类型与状态机
- phase-gated step contract
- planner 动态 step 生成
- 事件记录与本地 task store
- planner / builder / reviewer 的 bridge MVP 流水线
- 结构化命令执行器（支持 `exec` / `write-file`）
- step progress announcement / outbox / dispatch payload
- delivery renderer
- Lobster workflow 入口
- 最小 CLI

还没有完全实现 / 仍是后续工作：

- builder 真实做复杂代码改动，而不只是受控文件写入和命令执行
- reviewer 真实执行更深入的 build/test/lint/diff 校验
- runtime-native 的自动事件承接，而不是当前 workflow 驱动的 bridge 形态
- 更复杂的多轮 review policy
- 自动 commit / push / PR 等更强外部动作
- 真正内嵌到 runner 内部的频道 sender，而不是当前 OpenClaw 外层桥接发送

## 当前限制

- 当前 builder / reviewer 虽然已经能执行真实结构化命令，但还不等于完整自治 coding agent
- 当前真实执行更适合小任务、受控任务和验证 runner 结构，不适合直接无约束改大型业务仓库
- 当前 step progress 播报已经能接到频道，但还需要进一步做降噪策略
- 当前 delivery 已经可读，但还不是最终产品化形态

## 下一步建议

后续主线不应放在脚本猜测或命令小技巧上，而应放在这四件事：

1. 三角色如何绑定不同 model
2. 三角色如何通过事件 + artifacts 通信
3. planner 如何动态制定 step contract 并做 gate decision
4. 如何交付一个完整实现，而不是只返回一个状态

在这四件事稳定之前，这个仓库的定位应当保持为：

- **coding-runner starter kit / bridge MVP**
