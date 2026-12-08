# simple-write-agent

L1 全局地图。进任何目录前先看本文件，再进该目录的 `CLAUDE.md`。

## project

simple-write-agent：在本地运行的公众号长文写作 Agent（命令行），按 研究 → 论点 → 大纲 → 草稿 → 事实核查 五个阶段推进，每道门禁由用户在终端确认，导出 Markdown 主稿与内联样式 HTML。

## stack

TypeScript + LangGraph + better-sqlite3 + vitest

（补：Node ≥ 22；模型侧 `ai` + `@ai-sdk/openai-compatible`；解析 mdast；校验 zod）

## directory

| 目录 | 职责 | 子目录 |
| --- | --- | --- |
| `src/` | 全部源码，14 个模块子目录加 3 个根文件（`cli.ts` 入口、`runtime.ts` 装配、`runtime.test.ts` 装配测试） | 14 |
| `docs/` | 项目文档：adr 决策、changes 变更、decisions 汇总、design 设计、learning 学习、plan 计划、runs 运行记录、wiki 需求 | 8 |
| `articles/` | 产物目录：已导出的文章 `.md` 与 `.html` | 0 |
| `outlines/` | 产物目录：导出的大纲 `.outline.md` | 0 |
| `dist/` | 产物目录：`tsc` 构建输出，`bin` 指向 `dist/cli.js` | 14 |
| `archive/` | 产物目录：历史归档文件 | 0 |
| `experiments/` | 实验脚本目录，`t0/run.ts` 由 `npm run exp:t0` 触发 | 1 |
| `_selftest_2026-11-03/` | 产物目录：一次自测留下的运行产物 | 1 |
| `.writing-agent/` | 运行数据目录：本地会话/产物落盘位置（含运行期文件） | 0 |
| `.vitest/` | 工具缓存目录 | 1 |
| `.pi/` | 工具配置目录 | 0 |

## config

| 文件 | 用途 |
| --- | --- |
| `tsconfig.json` | 日常类型检查与编辑器基准配置，`npm run typecheck` 跑的是它 |
| `tsconfig.build.json` | 构建配置，`npm run build` 用它编译到 `dist/` |
| `vitest.config.ts` | 测试运行配置，`npm test` 跑单轮、`npm run test:watch` 常驻 |
| `.env.local` | 本地环境变量文件，承载模型与搜索的凭据；不纳入版本管理 |
| `package.json` | 依赖、脚本与 `bin` 声明 |

## 三层文档

| 层 | 位置 | 职责 |
| --- | --- | --- |
| L1 | 本文件 | 全局地图：项目、技术栈、目录职责、配置用途 |
| L2 | `src/*/CLAUDE.md`、`src/CLAUDE.md` | 模块地图：本目录每个文件的职责、依赖方向、协议 |
| L3 | 核心源码文件头注释 | 单文件输入、输出与位置；带 `[PROTOCOL]` 标记 |

改动代码后按 L3 → L2 → L1 的顺序更新文档。
