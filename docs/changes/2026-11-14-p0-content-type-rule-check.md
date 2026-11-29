# 变更：P0 内容类型系统 + 机械检查层 + 导出硬门禁

- 日期：2026-11-14
- 状态：已完成
- 关联需求：`docs/design/2026-11-14-v9-alignment.md` §4.2（阶段 2）
- 关联决策：D1/D2/D3/D4（设计 §3.1–3.4）、ADR 0014、ADR 0015（accepted）

## 变更目的

让 write-agent 的流水线按内容类型区分章节模板与字数预算，并在导出前用确定性机械检查拦下 hard 违规（字数超限、摘要超 3 句、材料占位符残留）。用户可观察到：简报确认卡多了类型判定与摘要；超限正文导出时被拦下并列出全部违规项。

## 实际改动

- `src/domain/content-types.ts`（新增）：8 类型纯数据表（机器 ID、显示名、预算、默认章节顺序、必需材料清单，对齐材料清单附件 v1.0）。
- `src/shared/md-parse.ts`（新增）：公共 GFM 解析模块（D3）：parseMarkdown、countNonWhitespace（code point 口径）、splitSentences、顶层 paragraph/table/heading 提取、text 叶节点遍历（排除行内代码/HTML/图片替代文字/链接地址）、paragraphText/headingText/allTextLeaves。
- `src/domain/rule-check.ts`（新增）：Issue 结构（D4）、resolveRuleConfig 两层配置（D2，冲突执行前拒绝）、runMechanicalCheck 七条首版规则（length.budget/near_limit/max/platform_cap、brief.summary.max_sentences、style.geng、material.placeholder）、WAIVABLE_HARD_RULES 白名单（仅 length.max）、metrics（字数/段句数/表格数，不生成违规）。
- `src/domain/types.ts`：CreativeBriefContent 增加 contentType/typeReason/summary/missingMaterials（均可选，旧数据兼容）；ContentTypeId 从 content-types 重导出。
- `src/domain/contracts.ts`：brief 校验增加 contentType 合法性（提供时校验，缺失按未指定处理）。
- `src/agent/fixed-model.ts`：BriefInput 增加 supplied；FIXED_BRIEF 增加 contentType=practice_retrospective、typeReason、summary（3 句）。
- `src/model/writing-model.ts`：briefSchema 增加 4 新字段；briefPrompt 注入类型表与素材；outline prompt 注入类型推荐章节顺序；brief 返回值映射新字段，未知类型抛错。
- `src/agent/graph.ts`：intake 传 supplied；exportFinal 在写文件前跑机械检查，hard 违规抛 AppError 拦截（P0 无 --waive）。
- `src/model/writing-model.test.ts`：BRIEF 常量与 5 处 brief 调用同步新字段。
- `src/domain/rule-check.test.ts`（新增）：11 个固定样本用例（合格放行、length.max 拦截且不重复 near_limit、near_limit soft、platform_cap、budget soft、摘要超句、更字定位与排除、ruleOverrides 关闭、占位符 hard 不可豁免、metrics 不生成违规、类型表完整性）。

## 验证

- 命令：`npm run typecheck`；结果：通过（0 错误）。
- 命令：`npm test`；结果：26 文件 292 用例全过（新增 11 个 rule-check 用例）。
- 命令：`npm run replay`；结果：basic 路径 5 道门禁到 exported，新简报字段进入产物，导出未被机械检查拦下（固定草稿 2068 字符 < 3000）。
- 命令：`npm run build && node dist/cli.js --help`；结果：构建通过，dist CLI 可运行。
- 固定样本：超限样本（3050 字符，平台上限 4000）被 length.max 拦下且不重复报 near_limit；合格样本（~200 字符无类型）零违规放行。

## 未完成事项与风险

- 机械检查结果的版本指纹持久化（设计 §3.8 快照：briefRevisionId/rulesetVersion/resolvedConfigHash 参与批准绑定）未落库：P0 的检查在导出时点同步执行且确定性，不存在旧检查复用问题；持久化与 --waive 随 P1-A 的 diagnose 产物一起落地（设计 §4.4）。
- 类型判定目前由模型单次调用产出（无访谈），P2-A 落地前缺失材料只能标 missingMaterials 收窄，不能补造。
- 真实模型端到端一篇未跑（需要 API Key 与用户确认话题），replay 为 mock 路径；留待用户指定话题后执行。
