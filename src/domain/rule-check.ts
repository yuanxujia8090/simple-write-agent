/**
 * 机械检查层（设计 §3.2–3.4，D1/D3/D4 决策）：
 * 确定性纯函数，不用 LLM。severity 只有 hard/soft，由规则注册表决定。
 * 首版启用 7 条规则；段落句数与表格数量只作为 metrics 输出，不生成违规。
 */
import type { ContentTypeId } from "./content-types.js";
import { contentTypeOf } from "./content-types.js";
import {
  allTextLeaves,
  countNonWhitespace,
  headingText,
  parseMarkdown,
  paragraphText,
  splitSentences,
  topLevelHeadings,
  topLevelParagraphs,
  topLevelTables,
} from "../shared/md-parse.js";

// ---- 问题结构（D4）----

export type IssueSeverity = "hard" | "soft";

export type IssuePhase = "mechanical" | "diagnose" | "review";

export type Issue = {
  issueId: string;
  ruleId: string;
  source: "model" | "rule";
  phase: IssuePhase;
  severity: IssueSeverity;
  location: {
    artifactId: string;
    field: "body" | "brief.summary";
    /** 正文 UTF-16 索引区间 [start, end)；不能定位时省略，不得编造。 */
    startOffset?: number;
    endOffset?: number;
  };
  message: string;
};

/** 事实类规则（模型诊断输出由应用层映射，phase 为 diagnose/review 时出现）。 */
export const FACT_RULE_IDS = ["fact.error", "fact.causality", "fact.missing_evidence"] as const;

/** 首版 hard 豁免白名单（D6）：仅 length.max。 */
export const WAIVABLE_HARD_RULES = ["length.max"] as const;

export function isWaivableHard(ruleId: string): boolean {
  return (WAIVABLE_HARD_RULES as readonly string[]).includes(ruleId);
}

// ---- 配置（D2：两层分离）----

export type ResolvedRuleConfig = {
  /** 有效编辑上限（可覆盖层）。 */
  effectiveMax: number;
  /** 平台不可覆盖上限；用户配置与豁免均不得突破。 */
  platformCap: number;
  /** 类型字数预算 [min, max]；null 表示未指定类型，跳过 budget 规则。 */
  budget: [number, number] | null;
  /** 可配置编辑规则的当次覆盖（可审计）；不能覆盖事实/来源/版本约束。 */
  ruleOverrides: Record<string, boolean>;
};

export const GLOBAL_EDIT_MAX = 3000;
export const GLOBAL_PLATFORM_CAP = 3000;

/**
 * 确定性配置解析（D2）：当次用户设置 > 平台编辑配置 > 类型默认 > 全局默认。
 * 冲突（编辑上限 > 平台上限）在执行前拒绝，不静默截断。
 */
export function resolveRuleConfig(options: {
  contentType?: ContentTypeId | null;
  userMax?: number | null;
  platformEditMax?: number | null;
  platformCap?: number | null;
  ruleOverrides?: Record<string, boolean>;
}): ResolvedRuleConfig {
  const { contentType, userMax, platformEditMax, platformCap, ruleOverrides } = options;
  const budget = contentType === undefined || contentType === null ? null : contentTypeOf(contentType).budget;
  const effectiveMax = userMax ?? platformEditMax ?? GLOBAL_EDIT_MAX;
  const cap = platformCap ?? GLOBAL_PLATFORM_CAP;
  if (effectiveMax > cap) {
    throw new Error(
      `有效编辑上限 ${effectiveMax} 超过平台不可覆盖上限 ${cap}：调整用户或平台编辑配置后再执行`,
    );
  }
  return {
    effectiveMax,
    platformCap: cap,
    budget,
    ruleOverrides: ruleOverrides ?? {},
  };
}

// ---- 检查输入与输出 ----

export type MechanicalCheckInput = {
  /** 最终保存的 Markdown 正文源码。 */
  markdown: string;
  /** 简报摘要（独立存储字段，不计入正文字数，单独检查句数）。 */
  summary: string | null;
  /** 正文 artifactId，用于 Issue.location。 */
  artifactId: string;
  config: ResolvedRuleConfig;
};

export type CheckMetrics = {
  nonWhitespaceCount: number;
  paragraphSentenceCounts: number[];
  tableCount: number;
};

export type CheckResult = {
  issues: Issue[];
  metrics: CheckMetrics;
};

let issueCounter = 0;
function nextIssueId(): string {
  issueCounter += 1;
  return `issue-${issueCounter}`;
}

/** 测试用：重置 issueId 计数，保证固定样本断言稳定。 */
export function resetIssueCounter(): void {
  issueCounter = 0;
}

/** 系统生成的未解决材料占位标记（material.placeholder，D3 注册表）。 */
const PLACEHOLDER_PATTERN = /【待补[：:][^】]*】/gu;

type MdNode = { type: string; value?: unknown; children?: unknown[]; position?: { start: { offset: number } } | null };

/** 收集常规段/标题中的「更」字，带 UTF-16 偏移。 */
function findGengIssues(
  paragraphs: ReturnType<typeof topLevelParagraphs>,
  headings: ReturnType<typeof topLevelHeadings>,
): Issue[] {
  const issues: Issue[] = [];
  const scan = (text: string, baseOffset: number | null) => {
    let index = text.indexOf("更");
    while (index !== -1) {
      issues.push(
        makeIssue("style.geng", "soft", "body", {
          message: `命中「更」字`,
          ...(baseOffset === null
            ? {}
            : { startOffset: baseOffset + index, endOffset: baseOffset + index + 1 }),
        }),
      );
      index = text.indexOf("更", index + 1);
    }
  };
  for (const paragraph of paragraphs) {
    scan(paragraphText(paragraph), (paragraph as MdNode).position?.start.offset ?? null);
  }
  for (const heading of headings) {
    scan(headingText(heading), (heading as MdNode).position?.start.offset ?? null);
  }
  return issues;
}

function makeIssue(
  ruleId: string,
  severity: IssueSeverity,
  field: "body" | "brief.summary",
  options: { message: string; startOffset?: number; endOffset?: number },
): Issue {
  return {
    issueId: nextIssueId(),
    ruleId,
    source: "rule",
    phase: "mechanical",
    severity,
    location: {
      artifactId: "",
      field,
      ...(options.startOffset === undefined
        ? {}
        : { startOffset: options.startOffset, endOffset: options.endOffset }),
    },
    message: options.message,
  };
}

/**
 * 机械检查主入口。确定性：同一输入必然同一输出（issueId 除外，断言时先 resetIssueCounter）。
 * 越过 length.max 时不再同时报告 length.near_limit（D1）。
 */
export function runMechanicalCheck(input: MechanicalCheckInput): CheckResult {
  const root = parseMarkdown(input.markdown);
  const count = countNonWhitespace(input.markdown);
  const { effectiveMax, platformCap, budget, ruleOverrides } = input.config;
  const issues: Issue[] = [];

  // 字数三级阈值（D1）
  if (budget !== null) {
    const [min, max] = budget;
    if (count < min || count > max) {
      issues.push(
        makeIssue("length.budget", "soft", "body", {
          message: `源码非空白字符数 ${count}，超出类型预算区间 ${min}–${max}`,
        }),
      );
    }
  }
  if (count > platformCap) {
    issues.push(
      makeIssue("length.platform_cap", "hard", "body", {
        message: `源码非空白字符数 ${count}，超出平台不可覆盖上限 ${platformCap}`,
      }),
    );
  } else if (count > effectiveMax) {
    issues.push(
      makeIssue("length.max", "hard", "body", {
        message: `源码非空白字符数 ${count}，超出有效编辑上限 ${effectiveMax}`,
      }),
    );
  } else if (count >= Math.ceil(0.8 * effectiveMax)) {
    issues.push(
      makeIssue("length.near_limit", "soft", "body", {
        message: `源码非空白字符数 ${count}，已接近有效编辑上限 ${effectiveMax}（≥80%）`,
      }),
    );
  }

  // 摘要句数（D4：检查对象是简报结构化字段，不从正文猜测）
  if (input.summary !== null && input.summary.trim() !== "") {
    const sentences = splitSentences(input.summary);
    if (sentences.length > 3) {
      issues.push(
        makeIssue("brief.summary.max_sentences", "hard", "brief.summary", {
          message: `核心摘要 ${sentences.length} 句，超过 3 句上限`,
        }),
      );
    }
  }

  // 「更」字（D3：常规段与标题的 text 叶节点，字面匹配；可被 ruleOverrides 合法关闭）
  if (ruleOverrides["style.geng"] !== false) {
    issues.push(...findGengIssues(topLevelParagraphs(root), topLevelHeadings(root)));
  }

  // 材料占位符（S3：正文残留未解决占位 → hard，不可豁免）
  for (const leaf of allTextLeaves(root)) {
    if (typeof leaf !== "string") {
      continue;
    }
    let match: RegExpExecArray | null;
    PLACEHOLDER_PATTERN.lastIndex = 0;
    while ((match = PLACEHOLDER_PATTERN.exec(leaf)) !== null) {
      issues.push(
        makeIssue("material.placeholder", "hard", "body", {
          message: `正文含未解决材料占位标记「${match[0]}」，禁止导出`,
        }),
      );
    }
  }

  for (const issue of issues) {
    issue.location.artifactId = input.artifactId;
  }

  const metrics: CheckMetrics = {
    nonWhitespaceCount: count,
    paragraphSentenceCounts: topLevelParagraphs(root).map((paragraph) =>
      splitSentences(paragraphText(paragraph)).length,
    ),
    tableCount: topLevelTables(root).length,
  };

  return { issues, metrics };
}
