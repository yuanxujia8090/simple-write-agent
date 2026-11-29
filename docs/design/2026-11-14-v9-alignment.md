# 设计：对齐 yxj-content-workflow-v9 的写作流程（v2）

- 日期：2026-11-14
- 状态：proposed（v2 已吸收 sol 模型两轮审查决策 D1–D8 与 S1–S7 修订，待作者拍板转 accepted）
- 关联决策：ADR 0014（内容类型系统）、ADR 0015（诊断-改稿循环）
- 关联真源：`/Users/yuanxj/Documents/working/new-write-workflow/yxj-content-workflow-v9/SKILL.md`、`references/editorial.md`、`/Users/yuanxj/Documents/github/my-notebook/obsidian-wiki/自媒体/00 定位/袁旭佳-创作风格指南3.0.md`
- 审查记录：`gpt-6.1-sol` 两轮审查（第一轮 8 阻塞项+7 建议项；第二轮判定 B，决策清单 D1–D8/S 修订/P0 依赖前移/冲突条款替换），全文存于实施计划文档第 5 节引用

## 1. 背景

write-agent 当前是单一路径流水线：intake → research → thesis → outline → drafting → review → export，固定 2000–5000 字目标，初稿一次成型后只做事实核查。

作者的写作流程已进化到 v9（`yxj-content-workflow-v9`），核心机制：先按主任务判内容类型（8 类，各有默认章节顺序与字数预算）→ 大纲写前诊断 → 初稿 → 内容与表达诊断 → 最多两次自动改稿+复诊 → 终审 → 导出；另有一组确定性机械硬检查。

本设计把 v9 的**机制**移植进 write-agent。只移植机制，不移植 v9 的 DBS 诊断提示词原文与角色设定——那些在 write-agent 里重新设计成结构化模型调用与纯数据规则。

## 2. 差距清单（v9 机制 vs write-agent 现状）

| # | v9 机制 | write-agent 现状 | 优先级 |
|---|---------|-----------------|--------|
| 1 | 8 类内容类型 + 类型决定章节顺序/字数预算 | 单一路径，无类型区分 | P0 |
| 2 | 机械硬检查（字数/段长/表格/「更」/问候行/摘要句数） | 完全没有 | P0 |
| 3 | 诊断→改稿→复诊循环（≤2 轮自动改稿） | 初稿一次成型 | P1 |
| 4 | 大纲写前诊断（组织/增量/取舍） | 大纲门禁只展示大纲 | P1 |
| 5 | 访谈子流程（只问只有作者知道的缺口） | 未实现（PRD 原有范围） | P2 |
| 6 | 表达规则（skill/agent 不科普、段 70–90 字、结尾停判断） | 风格包机制已有，内容未更新 | P2（纯内容） |

已对齐、不需要动的：确认指纹绑定（ADR 0009 ≈ v9 批准绑大纲+素材指纹）、事实核查只验可追溯性（ADR 0004 与 v9「语义由人核对」一致）、`--fast` 两门禁 ≈ v9 两个固定确认点。

## 3. 核心契约（v2 定稿口径）

### 3.1 类型系统（ADR 0014）

- 类型枚举用稳定机器 ID + 显示名：`tool_recommendation`（工具推荐/资源盘点）、`practice_tutorial`（实践教程）、`tool_experience`（工具体验）、`evaluation`（评测对比）、`practice_retrospective`（实践复盘）、`failure_retrospective`（失败复盘）、`material_interpretation`（资料/事件解读）、`mechanism_explanation`（机制解释）。
- 类型配置表 `src/domain/content-types.ts`（纯数据）：机器 ID、显示名、默认章节顺序、字数预算 `[min, max]`、`requiredMaterials: string[]`（必需材料清单，内容见版本化附件 `docs/design/2026-11-14-content-type-materials.md`，由本项目重新编写审定，不复制 v9 editorial.md 原文）。
- `CreativeBriefContent` 增加：`contentType`（机器 ID）、`typeReason`（判定理由）、`summary`（≤3 句核心摘要，持久化字段）、`missingMaterials: string[]`（缺失材料，与 requiredMaterials 分开表达缺失状态）。
- 大纲按类型选章节模板；字数预算驱动 3.2 的机械检查。
- 类型随创作简报一起确认，不新增门禁。混合任务：模型推荐一个主类型+理由；确认后改类型属于简报修订，原大纲、草稿及全部下游授权失效（旧草稿保留为历史参考，不得作为新类型下的已批准草稿导出）。

### 3.2 字数统计与阈值（D1/D2）

**统计函数（口径固定）：**

```ts
count = Array.from(markdownSource).filter(ch => !/\s/u.test(ch)).length;
```

- 对最终保存的 Markdown 正文**源码**计数；按 Unicode code point 计数；排除 JS `\s` 空白。
- 计入：Markdown 标记、标题、代码、标点、链接地址、HTML 源码。
- 不计入：独立存储的 `brief.summary`、review 报告、导出包装模板。
- 术语固定为「源码非空白字符数」，不称「渲染可见字数」。

**阈值规则（severity 只有 hard/soft 两级，`warn` 不是第三级）：**

| 规则 | 条件 | severity |
|------|------|----------|
| `length.budget` | 低于类型预算 min 或高于 max | soft |
| `length.near_limit` | `count >= ceil(0.8 * effectiveMax)` 且 `<= effectiveMax` | soft |
| `length.max` | `count > effectiveMax` | hard |
| `length.platform_cap` | 超出平台不可覆盖上限 | hard |

越过 `length.max` 时不再同时报告 `length.near_limit`。

**配置两层分离：**

1. 编辑参数（可覆盖）：当次用户明确设置 > 平台编辑配置 > 类型默认 > 全局默认。全局编辑上限默认 3000。
2. 平台不可覆盖约束：始终生效，用户配置与豁免均不得突破。

有效配置冲突时执行前拒绝，不静默截断。最终解析后的配置及来源必须持久化；配置变化使规则检查、批准与豁免全部失效。用户当次表达偏好转换为可审计的 `ruleOverrides` 进入规则快照（只允许覆盖标记为可配置的编辑规则，不能覆盖事实、来源、版本一致性约束），不等同于导出豁免。

### 3.3 机械检查契约（D3）

- 抽出**无渲染副作用的公共 Markdown 解析模块**（`src/shared/md-parse.ts`），`render/html.ts` 与 rule-check 共同依赖；domain 层不导入 renderer。
- 常规段 = `root.children` 中的 `paragraph` 节点。
- 段落/标题文本检查只遍历 `text` 叶节点：排除行内代码、HTML、图片替代文字、链接地址，保留链接显示文字。
- 换行统一 LF。句子切分：`/[。？！；\n]+/u` 切连续分隔符，trim 后丢弃空片段；同一算法用于段落句数与摘要句数。
- 「更」按字面字符匹配，不判语义；摘要字段同样适用。
- 表格：GFM `table` 节点计数 + HTML 片段用 tokenizer 统计大小写不敏感的 `table` 开始标签（不用正则模拟 HTML 解析）。

**首版启用规则注册表：**

| ruleId | 条件 | severity |
|--------|------|----------|
| `length.budget` | 超出类型预算区间 | soft |
| `length.near_limit` | 接近有效编辑上限 | soft |
| `length.max` | 超出有效编辑上限 | hard |
| `length.platform_cap` | 超出平台不可覆盖上限 | hard |
| `brief.summary.max_sentences` | 摘要超过 3 句 | hard |
| `style.geng` | 命中「更」且规则未被合法关闭 | soft |
| `material.placeholder` | 正文含系统生成的未解决材料占位标记 | hard |

段落句数、表格数量首版**仅作为 metrics 输出，不生成违规**；以后需要限制时新增有明确阈值的规则，不得由实现者自行补规则。

### 3.4 问题结构（D4）

```ts
type Issue = {
  issueId: string;
  ruleId: string;
  source: "model" | "rule";
  phase: "mechanical" | "diagnose" | "review";
  severity: "hard" | "soft";
  location: {
    artifactId: string;
    field: "body" | "brief.summary";
    startOffset?: number;  // 正文 UTF-16 索引，[start, end)；与 3.2 的 code point 计量单位不同
    endOffset?: number;
  };
  message: string;
};
```

- 模型不能定位时省略 offset，不得编造位置。
- issues 整体放入带版本指纹、状态与 schema 版本的检查产物。
- 模型输出事实类别及依据，**应用层映射**为 `fact.error` / `fact.causality` / `fact.missing_evidence` 三类，均为 hard、不可豁免。模型不能自由宣告 hard，severity 由规则注册表决定。
- `fact.missing_evidence` 限定：对文章核心结论必要的可核实主张当前没有可定位的支持材料；不把「建议补充引用」升级为 hard。
- 模型输出不合法属于调用失败（见 3.5 重试语义），不按空问题放行。
- review 阶段发现的问题并入同一结构，进入最终门禁。

### 3.5 状态机（D5，ADR 0015）

1. 新草稿成功提交 → `diagnose`。
2. diagnose 完成：存在 hard 且 `autoReviseRounds < 2` → 自动 `revise`；否则 → `review`。
3. 每次人工或自动修订成功后，都进入 `diagnose`（复诊）。
4. 自动次数耗尽后，人工修订**不重置**自动次数。
5. `review` 必须生成绑定最新检查上下文的报告；其中问题并入最终门禁。
6. review 新发现 hard：不额外触发自动修订，进入 `finalGate` 展示，用户决定修改 / 合法豁免 / 暂停 / 取消。
7. 重试语义：drafting、diagnose、revise、review 的模型调用均为总计最多两次尝试（1 次原始 + 1 次重试）；只有一个重试责任层，禁止业务重试与框架重试相乘。
8. 两次失败 → `blocked`，保存 `failedNode`、输入指纹与错误；恢复只重试失败节点，不重置计数。
9. `review completed` 表示核查流程完成，不表示文章合格。

**耗尽出口**：自动修订耗尽后停止自动修订，进入最新版本的 review 与人工裁决；系统允许修改、暂停或取消，**不保证当前正文能获得导出资格**。

### 3.6 豁免（D6）

- 仅 hard 需要导出豁免；soft 可直接带诊断导出。
- 首版豁免白名单**仅 `length.max`**。`length.platform_cap`、事实三类、摘要契约、材料占位符、版本与执行完整性问题不可豁免。
- `--waive <ruleId>` 作用于当前门禁快照中该规则的**全部现存命中项**，确认卡逐项展示。
- 豁免必须记录用户显式意图与理由，缺理由拒绝提交。
- 豁免不删除问题，只改变当前门禁的阻断结果；任何检查上下文变化（3.7 快照）使豁免失效。
- CLI 参数只提交裁决，不隐式批准、不立即导出；豁免完成后重新展示最终确认卡再批准。
- P0 阶段 `--waive` 不可用（见 4.2），hard 一律通过修改正文或合法配置解决。

### 3.7 计数与幂等（D7）

每个修订操作持久化：

```ts
{
  operationId: string;
  authorizationId: string;   // 本次自动修订授权
  kind: "auto" | "manual";
  parentDraftArtifactId: string;
  resultDraftArtifactId: string;
  contentHash: string;
}
```

- 只有成功提交且正文 hash 改变的修订增加 `totalRevisionCount`。
- `kind=auto` 的操作增加当前授权的 `autoReviseRounds`。
- 相同正文视为 no-op：不增版本、不计数；自动路径结束并进入 review（防无限循环）。
- 重试复用同一 `operationId`，不得重复提交。
- 自动额度只在用户显式「开始新的自动修订授权」时重置；批准、恢复、人工修改均不重置。
- 计数、正文版本、checkpoint 同事务提交（复用 ADR 0012 的幂等逻辑提交模式）；若存储不支持跨组件物理事务，用 ADR 0012 允许的幂等逻辑提交与恢复方案，不得把多个独立写入描述为已原子化。

### 3.8 版本与导出快照（D8）

检查上下文快照至少包含：

```text
draftArtifactId / contentHash / briefRevisionId / rulesetVersion / resolvedConfigHash
```

最终批准再绑定：

```text
diagnoseArtifactId / reviewArtifactId / waiverSetHash
```

- 失效判定用「当前引用 + 指纹」，旧产物保留为历史记录。
- 导出前检查当前批准、报告、豁免与快照一致。
- 导出从**已批准的不可变正文产物**读取，不从可变「当前草稿」重读（消除 TOCTOU）。
- 导出记录保存批准 ID、快照指纹、源正文 hash 与输出文件 hash。
- 版本、配置或报告变化后，禁止复用旧批准。

## 4. 分阶段方案

### 4.1 阶段 1：规格闭合（已完成）

设计 v2 + ADR 修订 + 类型材料清单附件。验收：8 阻塞项逐条有对应条款（3.1–3.8）；ADR 与设计无矛盾。

### 4.2 阶段 2：P0（类型系统 + 机械检查 + 版本一致性）

P0 范围（含 sol 要求的依赖前移，禁止出现「已上线硬门禁但无版本一致性」的中间状态）：

- `src/domain/content-types.ts`（3.1 纯数据表）+ 材料清单附件；
- `src/shared/md-parse.ts`（公共解析模块）+ `src/domain/rule-check.ts`（3.2/3.3 纯函数实现）；
- 规则注册表与确定性配置解析（3.2 两层配置）；
- `CreativeBriefContent` 新字段（contentType/typeReason/summary/missingMaterials）的 schema 校验、持久化与旧数据兼容；
- 机械检查产物带版本指纹（3.8 快照）；
- 导出前硬门禁（3.6，P0 无 --waive）；正文变化使旧检查与批准失效（3.8）。

验收：`typecheck` + `test` 全绿；原 replay 三场景保持通过；固定样本验证超限拦截与合格放行各一组；配置变化→旧批准失效一组。

### 4.3 阶段 3：P1-B（大纲写前诊断）

- outline 节点追加诊断调用，诊断结论并入大纲产物随确认卡展示；不改图结构。
- 验收：replay 断言大纲产物含诊断段。

### 4.4 阶段 4：P1-A（诊断-改稿循环）

- 图结构：`drafting → diagnose → revise? → review`；3.4 问题结构、3.5 状态机、3.6 `--waive`、3.7 双计数器与幂等、3.8 快照绑定。
- 验收场景（确定性 mock 即可，不要求全真实模型）：
  - 原三场景 + `no-revise`（零改稿直接过）、`exhausted`（两轮耗尽）、`model-fail`（诊断模型异常 blocked）；
  - 人工改稿后重新诊断、重新 review、重新批准；
  - review 新发现不可豁免 hard；
  - revise 提交后中断恢复，不重复计数；
  - 规则配置变化导致旧检查与批准失效；
  - 非法豁免被拒绝（白名单外、缺理由）；
  - review 模型失败后 blocked。

### 4.5 阶段 5：P2（可选，视进度）

- P2-A 访谈子流程（PRD 原有范围）；
- P2-B 风格包内容更新（零代码：skill/agent 不科普、段 70–90 字、结尾停判断、「更」字限制写进 `~/.writing-agent/styles/`）。

## 5. 风险与边界

- 阶段 4 是图结构级改动，replay 场景需扩展，风险最高，单独留证。
- md-parse 与 HTML 渲染器共用解析模块，改渲染器时须同步跑 rule-check 测试防漂移。
- **冲突处理条款**（替换 v1 的「以实际代码约束为准」）：实现中发现规格与现有代码或既有 ADR 冲突时，暂停受影响任务，记录冲突与影响范围，通过补充决策及相应 ADR 修订后继续；不得以实现便利静默改变已接受的外部行为与门禁语义。既有 ADR 保留，必须明确引用被复用条款；存在冲突时走显式修订，不推翻、不假定天然兼容。
- 表达规则以风格真源+作者当次要求为准（可审计 ruleOverrides，3.2）；v9 editorial.md 只作机制参考，其原文不进入运行时提示词。
- 待作者拍板项：普通模式 5 门禁是否收敛为 3（本设计默认不动门禁结构）。

## 6. 验收方法

分阶段验收（见 4.2/4.3/4.4 各节），通用底线：

- `npm run typecheck` + `npm test` 全绿；
- `npm run replay` 场景按阶段扩展清单全过；
- 机械检查用固定样本验证：超限拦截（列出全部违规项）与合格放行；
- 真实模型端到端跑一篇：产物字数落在类型预算内，改稿轮数与版本指纹可追溯。
