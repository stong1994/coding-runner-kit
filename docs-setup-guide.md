# Coding Runner Kit Setup Guide

## 1. 前置条件

确保宿主机具备：

- 已安装并运行 OpenClaw
- Node.js 20+
- npm 可用
- 已安装 Lobster CLI

## 2. 安装 Lobster CLI

```bash
npm install -g @clawdbot/lobster
```

## 3. 进入项目目录并安装依赖

```bash
cd coding-runner-kit
npm install
```

## 4. 运行 bridge MVP workflow

```bash
lobster run workflows/coding-runner.lobster --args-json '{"request":"实现一个最小 Todo API，包含 create/list 两个接口"}'
```

## 5. 查看 task

```bash
node --import tsx src/cli/cli.ts list
```

## 6. 查看结构化交付结果

```bash
node --import tsx src/cli/delivery-cli.ts <taskId>
```

## 7. 本地数据目录

运行时数据会写入：

```bash
.coding-runner-data/
```

## 8. 当前定位

当前版本是一个 bridge MVP starter kit，重点是验证：

- planner -> builder -> reviewer 的任务流转
- 状态机
- 事件记录
- artifact 合同
- review / rework 回环

它目前还不是一个真实生产级 coding agents team。
