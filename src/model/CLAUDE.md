# model

module: model —— 模型适配层
level: L2
parent: ../CLAUDE.md

## 职责

把「要模型做什么」与「用哪家 SDK」分开：编排层只认 `WritingModel` 与 `ChatPort`，这里提供 AI SDK 实现与分阶段结构化调用的真实写作模型。

## members

- `chat.ts`: `ChatPort` 端口定义，`generateObject` 要结构化结果、`streamText` 要流式过程，工具调用以事件回传。
- `ai-sdk.ts`: 基于 `ai` + `@ai-sdk/openai-compatible` 的实现，含 `extractJsonObject`（从模型文本里可靠取 JSON）与配置可用性校验。
- `writing-model.ts`: 真实 `WritingModel`，每个阶段一次结构化调用，`PROMPTS` 集中管理提示词；不自己实现 Agent 循环。
- `ai-sdk.test.ts`: JSON 提取与配置可用性校验的单元测试。
- `ai-sdk.integration.test.ts`: 真实端点的集成测试（无凭据时跳过）。
- `writing-model.test.ts`: 分阶段结构化调用的行为测试。

## protocol

依赖 `domain/types` 的类型与 `config` 的配置；被 `cli/main.ts` 选择（`mock` 或 `env`）后注入 `runtime.ts`。提示词改动属行为变化，需同步 `docs/` 的设计记录与相关测试。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
