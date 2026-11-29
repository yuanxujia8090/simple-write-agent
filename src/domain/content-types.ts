/**
 * 内容类型表（ADR 0014）：纯数据，无逻辑、无 IO。
 * 机器 ID 稳定，显示名只给人看；必需材料清单内容固定于
 * docs/design/2026-11-14-content-type-materials.md（v1.0），本文件与其保持一致。
 */

export const CONTENT_TYPE_IDS = [
  "tool_recommendation",
  "practice_tutorial",
  "tool_experience",
  "evaluation",
  "practice_retrospective",
  "failure_retrospective",
  "material_interpretation",
  "mechanism_explanation",
] as const;

export type ContentTypeId = (typeof CONTENT_TYPE_IDS)[number];

export type ContentTypeDef = {
  id: ContentTypeId;
  displayName: string;
  /** 类型字数预算 [min, max]，源码非空白字符数口径（设计 §3.2）。 */
  budget: [number, number];
  /** 默认章节顺序（供大纲节点选模板，不是固定小标题）。 */
  defaultSections: string[];
  /** 必需材料清单（材料清单附件 v1.0）。 */
  requiredMaterials: string[];
};

export const CONTENT_TYPES: Record<ContentTypeId, ContentTypeDef> = {
  tool_recommendation: {
    id: "tool_recommendation",
    displayName: "工具推荐/资源盘点",
    budget: [1000, 1600],
    defaultSections: ["用途简介", "按需分类", "单项简介", "按场景推荐"],
    requiredMaterials: ["可靠来源", "筛选依据（无需逐项亲测）"],
  },
  practice_tutorial: {
    id: "practice_tutorial",
    displayName: "实践教程",
    budget: [1800, 2600],
    defaultSections: ["问题与目标", "前提", "操作", "成功信号与排错", "边界"],
    requiredMaterials: ["作者跑通证据", "关键步骤与成功标准"],
  },
  tool_experience: {
    id: "tool_experience",
    displayName: "工具体验",
    budget: [1200, 1800],
    defaultSections: ["任务与结果", "关键过程", "好用与受限", "适合谁"],
    requiredMaterials: ["对应真实使用材料"],
  },
  evaluation: {
    id: "evaluation",
    displayName: "评测对比",
    budget: [1500, 2200],
    defaultSections: ["任务与标准", "相同条件", "结果", "按条件选"],
    requiredMaterials: ["可比条件", "实测记录或可核来源"],
  },
  practice_retrospective: {
    id: "practice_retrospective",
    displayName: "实践复盘",
    budget: [1500, 2200],
    defaultSections: ["原目标与做法", "问题和调整", "结果边界", "判断"],
    requiredMaterials: ["真实前后变化"],
  },
  failure_retrospective: {
    id: "failure_retrospective",
    displayName: "失败复盘",
    budget: [1500, 2200],
    defaultSections: ["目标", "失败", "排查尝试", "已知或未知原因", "下一步"],
    requiredMaterials: ["真实失败记录", "排查证据"],
  },
  material_interpretation: {
    id: "material_interpretation",
    displayName: "资料/事件解读",
    budget: [1200, 1800],
    defaultSections: ["变化", "事实证据", "原因影响", "不确定性与判断"],
    requiredMaterials: ["可靠来源", "推断边界"],
  },
  mechanism_explanation: {
    id: "mechanism_explanation",
    displayName: "机制解释",
    budget: [1200, 1800],
    defaultSections: ["具体现象", "必要类比", "机制", "例子证据", "使用影响"],
    requiredMaterials: ["机制来源或可核观察"],
  },
};

export function isContentTypeId(value: unknown): value is ContentTypeId {
  return typeof value === "string" && (CONTENT_TYPE_IDS as readonly string[]).includes(value);
}

export function contentTypeOf(id: ContentTypeId): ContentTypeDef {
  return CONTENT_TYPES[id];
}
