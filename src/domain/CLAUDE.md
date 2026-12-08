# domain

module: domain —— 领域类型、校验契约与门禁定义
level: L2
parent: ../CLAUDE.md

## 职责

系统的事实中心：所有阶段、产出类型、门禁、端口接口与校验规则都定义在这里，不含 IO、不 import 任何实现层。上层编排与下层适配器都对着这里的类型写。

## members

- `types.ts`: 领域类型总表，阶段 `STAGES`、会话模式、产出内容与版本、门禁记录、Trace 事件、`SessionState`。
- `contracts.ts`: `validateArtifact` 产出校验契约，按产出类型检查必填字段与结构，返回 `ValidationResult` 与 `ValidationIssue`。
- `gates.ts`: 门禁定义表（五个门禁的 id、标题、回退阶段、批准后阶段）与查询函数，模式差异（普通 / 快速）在此表达。
- `rule-check.ts`: 机械规则检查，事实规则 id、可豁免硬规则、规则配置解析与 `runMechanicalCheck`，导出前的硬门禁在此。
- `content-types.ts`: 内容类型登记表（纯数据），机器 id 稳定、显示名给人看，必需材料清单与设计文档保持一致。
- `files.ts`: 文件写入端口定义（`FileWriter` 与各写入入参），由 `artifacts/files.ts` 实现。
- `service.ts`: 工作流服务与图执行器的端口接口（`WorkflowService`、`GraphRunner`）及确认包、决定入参等类型。
- `store.ts`: 存储端口（`WorkflowStore`）与检查点端口（`CheckpointPort`）定义。
- `domain.test.ts`: 内容类型登记与产出校验契约的行为测试。
- `rule-check.test.ts`: 事实规则、可豁免判定与机械检查结果的行为测试。

## protocol

被依赖方向单一：所有实现层与编排层依赖 `domain/`，`domain/` 只依赖 `shared/md-parse` 与 `zod`，不依赖 `render`、`store`、`model`。新增阶段或产出类型先改 `types.ts`，再同步 `contracts.ts`、`gates.ts` 与该文件所在模块的 `CLAUDE.md`。
