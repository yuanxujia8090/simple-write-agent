# 实施计划：v9 对齐（规格闭合 → P0 → P1 → P2）

- 日期：2026-11-14
- 状态：sol 审查判定 B，12 条决策已全部吸收进设计 v2（`2026-11-14-v9-alignment.md` §3.1–3.8）与 ADR 0014/0015 v2；阶段 1 规格闭合完成，待作者拍板后进入阶段 2 编码
- 前置：`2026-11-14-v9-alignment.md`（设计 v2）、ADR 0014/0015（proposed，v2）、`2026-11-14-content-type-materials.md`（材料清单附件 v1.0）
- 审查记录：sol 第一轮（8 阻塞+7 建议，/tmp/sol-review.txt）、第二轮（判定 B + D1–D8 决策清单，/tmp/plan-review.txt）

## 1. 目标

1. 闭合 sol 审查指出的 8 个阻塞项与 7 个建议项，产出可唯一实现的规格（设计 v2 + ADR 修订）。【已完成】
2. 按 P0 → P1-B → P1-A → P2 分阶段实施，每阶段独立留证、可验收。

## 2. 规格修订决策（对 8 阻塞项 + 7 建议项的拟议方案）

### B1 字数口径与三级阈值（阻塞 1）
- 计量单位统一为**非空白字符数**（含标题、代码、标点、链接，对齐 v9 实测口径）。
- 三级阈值：
  - `soft`（类型预算区间，如实践教程 1800–2600）：超限只警告，随诊断清单展示，不拦截；
  - `warn`（接近硬上限 80%）：警告；
  - `hard`（全局上限 3000，可配置）：导出前拦截。
- 覆盖顺序：用户当次明确要求 > 平台配置 > 类型默认 > 全局默认。

### B2 机械检查契约（阻塞 2）
- 解析器复用 `render/html.ts` 的 mdast（GFM）管线，不另写解析。
- 「常规段」= 顶层 paragraph 节点；排除 heading、code、blockquote、list、table、HTML 节点。
- 句子切分：按 `。？！；` 与换行切分（对齐批注记录口径），仅用于段长统计。
- 摘要检查对象是**创作简报的结构化字段**（`brief.summary`，≤3 句），不从正文猜测区间。
- 「更」字检查范围：常规段 + 标题 + 摘要字段；代码块与 blockquote 排除（引语例外用节点类型判定，不靠文本猜测）。
- 表格检查：mdast table 节点计数 + `<table>` HTML 节点计数。

### B3 问题清单 schema（阻塞 3）
- 统一结构：`{ ruleId, source: "model" | "rule", severity: "hard" | "soft", location, message }`。
- `hard` 的来源：机械检查违规（规则枚举）+ 模型诊断中「事实错误/因果颠倒/关键缺证」三类。
- 模型诊断调用失败：重试 1 次；仍失败 → 本轮诊断记 `blocked`，不得按零问题放行。

### B4 状态机（阻塞 4）
- 完整转移表：
  - `drafting → diagnose`
  - `diagnose → revise`（有 hard 且 autoReviseRounds < 2）
  - `diagnose → review`（无 hard，或 autoReviseRounds = 2）
  - `revise → diagnose`（每次成功改稿必须复诊）
  - `diagnose`/`revise` 模型异常：重试 1 次，仍失败 → 会话 blocked，人工介入
  - 耗尽后路径：`diagnose（rounds=2, 有 hard）→ review（对最新草稿生成事实核查报告）→ finalGate（展示剩余 hard 清单）`
- 进入 `finalGate` 前，review 必须已完成且其报告绑定最新草稿版本。

### B5 人工裁决与硬门禁（阻塞 5）
- 导出硬门禁在 finalGate 批准后**独立执行**，批准 ≠ 豁免。
- 存在 hard 违规时导出被拦，两条出路：
  1. 用户要求修改 → 人工修订（走 revise 节点，计入 totalRevisionCount，不占 autoReviseRounds）；
  2. 用户显式豁免 → 新 CLI 参数 `--waive <ruleId>[,<ruleId>...]`，仅可豁免 `warn` 级与指定 `hard` 规则，写入 Trace，绑定正文版本指纹，版本变化后豁免失效。
- 不允许通过批准按钮隐式绕过。

### B6 双计数器（阻塞 6）
- `autoReviseRounds`：本次授权内自动改稿次数，上限 2，耗尽后自动循环停止。
- `totalRevisionCount`：累计正文修订次数（自动+人工），只记录不设上限。
- 计数、正文版本、checkpoint 同事务提交（复用 ADR 0012 模式）；恢复/重试不得重复扣减 autoReviseRounds（以已落库的 revise 产物版本数为准重算）。

### B7 版本一致性（阻塞 7）
- diagnose 清单、事实核查报告、final 批准、导出记录全部绑定当时的 `draftArtifactId + contentHash`。
- 任何 revise 产生新草稿版本后，基于旧版本的全部下游产物（诊断清单、核查报告、批准记录、豁免记录）标记失效，必须对最新版本重新生成/重新确认。
- 复用 ADR 0009 确认指纹机制，扩展适用范围到 review 报告与豁免记录。

### B8 耗尽出口（阻塞 8）
- 同 B4：耗尽后必经 review，不得绕过；finalGate 确认卡展示剩余 hard 清单，用户三选一：修改 / 显式豁免 / 拒绝回退（走 ADR 0005 最小回退）。

### S1–S7 建议项处理
- S1：类型枚举用稳定机器 ID（`tool_recommendation`、`practice_tutorial`、`tool_experience`、`evaluation`、`practice_retrospective`、`failure_retrospective`、`material_interpretation`、`mechanism_explanation`）+ 显示名；ADR 0014 与设计文档统一用机器 ID；「必需材料清单」P0 只落 `requiredMaterials: string[]` 字段，内容按类型填 v9 editorial.md 的必需材料。
- S2：混合任务：模型推荐一个主类型 + 理由，随简报门禁确认；确认后改类型 → 回到 intake 重新确认简报，大纲与预算随之重算。
- S3：类型必需材料缺失且访谈（P2-A）未实现时：标记【待补】并收窄范围，禁止模型补造经历/实测；简报中显式列出缺失项。
- S4：覆盖顺序同 B1 第 4 条，同时适用于表达类规则（如用户要求保留「更」字 → 当次豁免该规则）。
- S5：验收分阶段：P0 验收不含诊断路径；P1-A 验收才含循环断言。
- S6：replay 场景扩展：P1-A 落地时补 `no-revise`（零改稿直接过）、`exhausted`（两轮耗尽）、`model-fail`（诊断模型异常 blocked）、`waive`（豁免生效与失效）四个场景。
- S7：ADR 0014/0015 的「替代方案」论证改写：0014 改为「无类型锚点时大纲结构与字数约束缺少确定性依据」；0015 改为「2 轮上限是成本与收敛性的策略选择，不保证文章合格，耗尽后有合法出口（B8）」。

## 3. 实施阶段

### 阶段 1：规格闭合（本次，纯文档）
- 按 sol 决策修订设计文档为 v2、修订 ADR 0014/0015（状态转 accepted 由作者拍板）。
- 验收：设计 v2 中 8 阻塞项逐条有对应条款；ADR 与设计无矛盾；changelog 追加。

### 阶段 2：P0（类型系统 + 机械检查）
- 新增 `src/domain/content-types.ts`（8 类型纯数据表）、`src/domain/rule-check.ts`（B2 契约的纯函数实现）。
- `CreativeBriefContent` 加 `contentType` + `summary` 字段；intake 模型调用产出类型判定。
- 导出前挂 rule-check 硬门禁（B1/B5）；超限拦下并列出违规项。
- 验收：`typecheck` + `test` 全绿；原 replay 三场景保持通过；固定样本验证超限拦截与合格放行各一组。

### 阶段 3：P1-B（大纲写前诊断）
- outline 节点追加诊断调用，诊断结论并入大纲产物随确认卡展示。
- 验收：replay 场景断言大纲产物含诊断段；不改图结构。

### 阶段 4：P1-A（诊断-改稿循环）
- 图结构：`drafting → diagnose → revise? → review`；B4 状态机、B6 双计数器、B7 版本失效、B5 `--waive`。
- 验收：replay 扩展场景（S6 四个）全过；真实模型端到端一篇，改稿轮数与版本指纹可追溯。

### 阶段 5：P2（可选，视进度）
- P2-A 访谈子流程；P2-B 风格包内容更新（零代码）。

## 4. 风险

- 阶段 4 是图结构级改动，replay 场景需扩展，风险最高，单独留证。
- rule-check 与 HTML 渲染器共用 mdast，改渲染器时须同步跑 rule-check 测试防漂移。
- sol 审查基于文本未读代码，阶段 2 落地时若发现契约与现有代码冲突，以实际代码约束为准并在变更记录中说明。
