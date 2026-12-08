# cli

module: cli —— 命令行参数、主流程与确认交互
level: L2
parent: ../CLAUDE.md

## 职责

进程内的命令层：解析参数、加载配置与素材、解析工作区、逐门禁展示确认卡并接收批准/修改/拒绝，最后输出结果码。人机交互只在这一层发生。

## members

- `main.ts`: CLI 主流程与依赖注入点（`CliDeps`），串起配置加载、工作区解析、运行时装配、门禁循环与退出码映射。
- `args.ts`: 参数解析，产出 `CliOptions`，含默认值；纯函数便于测试。
- `confirm.ts`: 终端确认卡渲染与答案解析（批准 / 修改 / 拒绝），把用户输入翻译成 `DecisionInput`。
- `materials.ts`: 从文件读取素材并派生话题，交给 `StartInput`。
- `auto-run.ts`: 非交互推进，对所有门禁自动批准，用于无 TUI 场景与回放。
- `replay.ts`: 回放场景定义与执行（basic / revise / reject），产出可核对的 `ReplayResult`。
- `replay-main.ts`: `npm run replay` 的入口，解析回放参数并调用 `replay.ts`。
- `help.ts`: 帮助文本。
- `args.test.ts`: 参数解析与默认值的行为测试。
- `confirm.test.ts`: 确认卡渲染与答案解析的行为测试。
- `materials.test.ts`: 素材读取与话题派生的行为测试。
- `main.test.ts`: 主流程端到端的行为测试（含退出码映射）。
- `replay.test.ts`: 三种回放场景结果的行为测试。

## protocol

依赖方向：`cli/` 依赖 `domain/` 端口、`config/`、`model/`、`search/`、`style/`、`workspace/` 与 `agent/fixed-model`；不直接操作 SQLite，运行时由 `runtime.ts` 提供。`src/cli.ts` 只调用本目录的 `main.ts`。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
