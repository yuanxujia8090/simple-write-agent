# store

module: store —— SQLite 存储适配器
level: L2
parent: ../CLAUDE.md

## 职责

把 `WorkflowStore` 端口落到 SQLite：整份会话在一次事务里替换写入，可同时写稳定 checkpoint 行；业务正文以文件为权威，库里只存版本状态、指纹与 Trace。

## members

- `sqlite-store.ts`: `openWorkflowDatabase` 打开并配置库连接，`createSqliteStore` 实现 `WorkflowStore`（读取、整份替换、请求级事务）。
- `schema.ts`: 业务表结构、`BUSINESS_SCHEMA_VERSION`、必需列清单与 `assertBusinessSchema` / `assertCheckpointSchema`；列名不符直接失败，不静默降级。
- `sqlite-store.test.ts`: 事务原子性、重开可见、列校验失败的行为测试。

## protocol

依赖 `domain/store` 与 `domain/types` 的端口和类型、`better-sqlite3`；由 `runtime.ts` 装配，`workflow/service.ts` 通过端口使用它，互不直接引用。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
