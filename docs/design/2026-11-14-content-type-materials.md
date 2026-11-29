# 类型必需材料清单（版本化规格附件）

- 版本：1.0（2026-11-14）
- 用途：`src/domain/content-types.ts` 中 `requiredMaterials` 字段的内容来源。本项目重新编写审定，参考 v9 editorial.md 的字段组织，不复制其原文。
- 变更规则：本文件变更视为 `rulesetVersion` 变化，触发设计文档 §3.8 的批准/检查失效。

| 类型（机器 ID） | 显示名 | requiredMaterials |
|---|---|---|
| `tool_recommendation` | 工具推荐/资源盘点 | 可靠来源；筛选依据（无需逐项亲测） |
| `practice_tutorial` | 实践教程 | 作者跑通证据；关键步骤与成功标准 |
| `tool_experience` | 工具体验 | 对应真实使用材料 |
| `evaluation` | 评测对比 | 可比条件；实测记录或可核来源 |
| `practice_retrospective` | 实践复盘 | 真实前后变化 |
| `failure_retrospective` | 失败复盘 | 真实失败记录；排查证据 |
| `material_interpretation` | 资料/事件解读 | 可靠来源；推断边界 |
| `mechanism_explanation` | 机制解释 | 机制来源或可核观察 |

缺失处理（对齐设计 §3.1 与 S3 决策）：

1. 缺失项记入简报 `missingMaterials`，不要求直接写入正文。
2. 能通过删去相关主张、改为有依据的限定表达完成文章 → 可以继续。
3. 无法收窄 → 在简报门禁暂停，不生成伪完整文章。
4. 正文中残留系统生成的未解决材料占位标记 → `material.placeholder` hard，不可豁免，禁止导出。
