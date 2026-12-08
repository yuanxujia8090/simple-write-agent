# workflow

module: workflow —— 工作流服务
level: L2
parent: ../CLAUDE.md

## 职责

阶段、产出版本、门禁记录与 Trace 的唯一写入者。提交决定在深拷贝上完成，全部步骤成功后才整份落库，失败不留部分状态。这里不含任何数据库细节。

## members

- `service.ts`: `createWorkflowService` 实现 `WorkflowService`：会话创建、产出保存与校验、门禁决定、版本回退、导出记录、RunState 组装。
- `memory-store.ts`: 内存版 `WorkflowStore`，供测试与无库场景使用，语义与 SQLite 版对齐。
- `service.test.ts`: 阶段推进、回退、拒绝保留旧版、事务失败不留部分状态的行为测试。

## protocol

只依赖 `domain/`（类型、契约、门禁、端口）与 `shared/`；`store/` 与内存实现通过 `WorkflowStore` 端口注入，本模块不 import 任何具体存储。被 `runtime.ts` 装配、被 `agent/graph.ts` 与 `cli/` 调用。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
