# 变更：GEB 分形文档试点（L1/L2/L3 + 协议节）

- 日期：2026-12-15
- 状态：已完成（待合并，分支 `geb-pilot`）
- 关联需求：事项 195「GEB 分形文档法典试点：simple-write-agent 播种」
- 关联决策：ADR 0016（GEB 分形文档体系，accepted）

## 变更目的

给代码结构加一层就近文档：接手任一模块时先读该目录的 `CLAUDE.md` 就知道每个文件干什么、谁调用它、对外契约是什么，不用通读源码；改代码时按 L3 → L2 → L1 的顺序同步，避免文档与代码各说各话。用户可观察到的结果：仓库根目录多出 `CLAUDE.md`、`src/` 每个模块目录多出 `CLAUDE.md`、10 个核心文件头部多出契约注释块，`agents.md` 多出 §8 协议节，原有条文一字未改。

## 实际改动

试点播种提交 `09e561f`（27 个文件，483 行新增，0 行删除）：

- `CLAUDE.md`（新增，L1）：项目定位、技术栈、11 个顶层目录的职责与子目录数、5 个配置文件用途、三层文档分工。
- `src/CLAUDE.md`（新增，L2）：`src/` 下 3 个根文件与 14 个模块子目录的职责与依赖方向。
- 14 个模块 L2（新增）：`src/agent/`、`src/artifacts/`、`src/cli/`、`src/config/`、`src/domain/`、`src/lock/`、`src/model/`、`src/render/`、`src/search/`、`src/shared/`、`src/store/`、`src/style/`、`src/workflow/`、`src/workspace/` 各一份 `CLAUDE.md`，逐个列出该目录每个文件（含 `*.test.ts`）的职责、依赖方向、数据流向与调用方。合计 16 个 `CLAUDE.md`（L1×1 + L2×15）。
- 10 个核心文件 L3 头（各 7 行）：`src/agent/graph.ts`、`src/agent/runner.ts`、`src/artifacts/files.ts`、`src/cli.ts`、`src/cli/main.ts`、`src/domain/contracts.ts`、`src/model/writing-model.ts`、`src/runtime.ts`、`src/store/sqlite-store.ts`、`src/workflow/service.ts`，均带 `[INPUT]` / `[OUTPUT]` / `[POS]` / `[PROTOCOL]` 四段。测试文件不加 L3 头。
- `agents.md`：末尾追加 §8「GEB 分形文档协议」41 行（三层结构、同构铁律、纯真相律、违反分级、与其他文档的关系）；原 7554 字节内容零改动。

合并前三件套（本批，同分支）：

- `docs/adr/0016-geb-fractal-docs.md`（新增）：为什么引入、试点范围与验收结果、替代方案、影响。
- `docs/changes/2026-12-15-geb-fractal-docs-pilot.md`（本文件，新增）：本变更清单。
- `agents.md` §3 与 §8 的最小修订，解决验收时挂起的三条冲突：
  - §3 开头句：文档统一放 `docs/` 改为「除代码旁即时地图外」，根目录白名单加入 `CLAUDE.md`，并说明其按 §8 维护。
  - §3 文件命名条目：加例外，`CLAUDE.md` 按 §8 固定大写，不受「小写英文、数字和连字符」约束。
  - §8.5：补一句边界，本协议的纯真相律与三层同构只约束 L1/L2/L3；`docs/` 下 ADR、变更记录、学习与运行记录按 §3–§5 记录历史，不受「不写历史沿革」限制。

## 验证

- 命令：`npm run typecheck`；结果：通过（`tsc --noEmit` 无错误输出，退出码 0）。
- 命令：`npm test`；结果：26 个测试文件、292 个用例全过（与试点提交时一致）。
- L2 对账：16 个 `CLAUDE.md` 的 members 与磁盘一一对应，parent 链全部可达，无磁盘上不存在或漏列的文件。
- L3 格式：10 个头注释均含 `[INPUT]` / `[OUTPUT]` / `[POS]` / `[PROTOCOL]` 四段。
- `agents.md` 前缀：追加节之前的内容与 `09e561f^` 版本逐字节一致（7554 字节）；本批仅改动 §3 两处与 §8.5 一句。
- 分支状态：`geb-pilot` 领先 `origin/main`（a209b62），未 push、未合并。

## 未完成事项与风险

- 分支未 push、未合并，合并时机由负责人决定。
- 阶段一不建 CI 门禁，FATAL 项靠人工与代码审查守；格式收敛后再评估机器化。
- L3 只覆盖 10 个核心文件，其余文件只有 L2 目录级描述；新增核心文件时需按 §8.2 判断是否补 L3 头。
- 10 个核心文件顶部现在有两段注释（原有 JSDoc + L3 块），试点期不合并；是否合并留待格式稳定后单独决定。
- 工作区另有未提交的 `docs/design/` UI 设计稿改动，与本变更无关，未纳入提交。
