# agent

module: agent —— LangGraph 写作编排图与执行器
level: L2
parent: ../CLAUDE.md

## 职责

把「研究 → 论点 → 大纲 → 草稿 → 事实核查」串成一张状态图：节点只产出临时候选，门禁用 `interrupt` 暂停等用户确认，阶段推进只发生在 `workflow/service.ts` 的 `commitGateDecision`。图状态与业务状态各存一份，调用方只看到 `RunState`。

## members

- `graph.ts`: 状态图定义，装配五个生成节点与五个门禁节点，节点间用 `Annotation` 声明状态通道；生成节点调 `WritingModel`，写文件走 `FileWriter` 端口，跨阶段仍靠 interrupt 而不靠内存标志。
- `runner.ts`: 图执行器，`start` 跑到第一个门禁暂停并返回确认包，`resume` 校验确认指纹后继续；把 LangGraph 的 `Command`/`INTERRUPT` 细节挡在模块内。
- `checkpoints.ts`: 检查点端口适配，把 `SqliteSaver` 包装成 `domain/store.ts` 定义的 `CheckpointPort`，供跨进程恢复。
- `fixed-model.ts`: 脚本化 `WritingModel` 实现，零配置跑通全流程；内含各阶段固定产物与固定标题、固定未经证实声明等测试语料。
- `agent.test.ts`: 图与门禁的行为测试，覆盖阶段推进、回退、确认指纹校验。

## protocol

依赖方向：本模块依赖 `domain/`（端口与类型）、`config/theme`、`render/html`、`shared/errors`；不直接碰数据库与文件系统，写盘经 `FileWriter`、持久化经 `CheckpointPort`。被 `runtime.ts` 装配、被 `cli/` 与 `cli/auto-run.ts` 驱动。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
