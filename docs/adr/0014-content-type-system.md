# 内容类型系统

- 状态：accepted
- 日期：2026-11-14（v2 修订：吸收 sol 审查决策 D1/D2 与 S1/S3；2026-11-14 作者批准转 accepted，进入阶段 2 实施）

背景：write-agent 原为单一路径，固定 2000–5000 字目标，不同内容形态（教程、盘点、评测、解读）走同一条流水线。v9 工作流验证了「先按主任务判类型，类型决定章节顺序与字数预算」的机制。

决策：在 intake 的创作简报中增加 `contentType`（8 类稳定机器 ID：`tool_recommendation`、`practice_tutorial`、`tool_experience`、`evaluation`、`practice_retrospective`、`failure_retrospective`、`material_interpretation`、`mechanism_explanation`，各配显示名）与 `typeReason`；同时持久化 `summary`（≤3 句核心摘要）与 `missingMaterials: string[]`（缺失材料，与必需材料分开表达状态）。类型配置表（默认章节顺序、字数预算 `[min, max]`、`requiredMaterials`）为纯数据，落 `src/domain/content-types.ts`；必需材料清单内容以版本化附件 `docs/design/2026-11-14-content-type-materials.md` 固定，由本项目重新编写审定，不复制 v9 editorial.md 原文与 DBS 提示词。大纲按类型选章节模板；字数预算驱动机械检查的 `length.budget` 规则（soft），全局上限走 `length.max`（hard），口径见设计文档 §3.2。类型随创作简报一起确认，不新增门禁；确认后改类型属于简报修订，原大纲、草稿及全部下游授权失效。

原因：类型差异直接影响大纲结构与篇幅约束，单一路径无法兼顾；类型判定在流程最早期确定，避免成稿后才发现结构不符；材料缺失状态显式化，防止访谈未实现时模型补造经历。

替代方案：让模型在大纲阶段自由组织结构（现状）——放弃，因为大纲结构与字数约束缺少确定性锚点，类型预算无法成为机械检查的输入（注意：通用格式检查不受此影响，此处指类型驱动的预算与章节模板）。
