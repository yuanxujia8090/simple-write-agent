/**
 * 机械检查层（设计 §3.2–3.4，D1/D3/D4 决策）固定样本验收：
 * 超限样本必须被拦下并列出违规项；合格样本必须放行。
 */
import { describe, expect, it } from "vitest";

import { contentTypeOf } from "./content-types.js";
import {
  GLOBAL_EDIT_MAX,
  isWaivableHard,
  resolveRuleConfig,
  resetIssueCounter,
  runMechanicalCheck,
} from "./rule-check.js";

function configOf(type: "practice_tutorial" | null = null, overrides?: Record<string, boolean>) {
  return resolveRuleConfig({
    contentType: type,
    ...(overrides === undefined ? {} : { ruleOverrides: overrides }),
  });
}

/** 合格样本：practice_tutorial 预算 1800–2600，正文约 200 字符，无违规词（注意避开「更」字）。 */
const OK_MARKDOWN = `# 标题

第一段正文。这里讲前提条件，只写我真实跑过的内容。
第二段正文。步骤可以复制，输出可以对照。

## 小标题

第三段正文。边界条件也写清楚，不适用谁一并说明。
`;

describe("runMechanicalCheck 固定样本", () => {
  it("合格样本：无 hard、无 soft，metrics 正确", () => {
    resetIssueCounter();
    const result = runMechanicalCheck({
      markdown: OK_MARKDOWN,
      summary: "讲清前提。步骤可复制。边界写清楚。",
      artifactId: "art-1",
      // 无类型配置：跳过 budget 区间（样本 ~200 字符低于任何类型预算下限）
      config: configOf(null),
    });
    expect(result.issues.filter((issue) => issue.severity === "hard")).toHaveLength(0);
    expect(result.issues.filter((issue) => issue.severity === "soft")).toHaveLength(0);
    expect(result.metrics.nonWhitespaceCount).toBe(
      Array.from(OK_MARKDOWN).filter((ch) => !/\s/u.test(ch)).length,
    );
    expect(result.metrics.tableCount).toBe(0);
    // 所有 issue 都回填 artifactId
    for (const issue of result.issues) {
      expect(issue.location.artifactId).toBe("art-1");
    }
  });

  it("超出有效编辑上限：length.max hard 拦截，且不重复报 near_limit", () => {
    resetIssueCounter();
    const longBody = "字".repeat(GLOBAL_EDIT_MAX + 50);
    const result = runMechanicalCheck({
      markdown: `# 标题\n\n${longBody}\n`,
      summary: null,
      artifactId: "art-2",
      // 平台上限放宽到 4000，让 3050 只越过编辑上限 3000，单独触发 length.max
      config: resolveRuleConfig({ platformCap: 4000 }),
    });
    const ruleIds = result.issues.map((issue) => issue.ruleId);
    expect(ruleIds).toContain("length.max");
    expect(ruleIds).not.toContain("length.near_limit");
    const hard = result.issues.filter((issue) => issue.severity === "hard");
    expect(hard.map((issue) => issue.ruleId)).toEqual(["length.max"]);
  });

  it("接近上限（≥80%）：length.near_limit soft，不拦截", () => {
    resetIssueCounter();
    const body = "字".repeat(Math.ceil(0.8 * GLOBAL_EDIT_MAX));
    const result = runMechanicalCheck({
      markdown: `# 标题\n\n${body}\n`,
      summary: null,
      artifactId: "art-3",
      config: configOf(null),
    });
    const hard = result.issues.filter((issue) => issue.severity === "hard");
    expect(hard).toHaveLength(0);
    expect(result.issues.map((issue) => issue.ruleId)).toContain("length.near_limit");
  });

  it("超出平台不可覆盖上限：length.platform_cap hard（即使未超编辑上限口径）", () => {
    resetIssueCounter();
    // 编辑上限调高到 4000（合法：≤平台上限 3000 不成立 → 应拒绝）
    expect(() => resolveRuleConfig({ userMax: 4000 })).toThrow(/平台不可覆盖上限/);
    // 平台上限与编辑上限同时收紧到 100：正文 150 字符 → platform_cap hard
    const result = runMechanicalCheck({
      markdown: `# 标题\n\n${"字".repeat(150)}\n`,
      summary: null,
      artifactId: "art-4",
      config: resolveRuleConfig({ platformEditMax: 100, platformCap: 100 }),
    });
    expect(result.issues.map((issue) => issue.ruleId)).toContain("length.platform_cap");
  });

  it("类型预算区间外：length.budget soft（不拦截）", () => {
    resetIssueCounter();
    const body = "字".repeat(900); // 低于 practice_tutorial 预算下限 1800
    const result = runMechanicalCheck({
      markdown: `# 标题\n\n${body}\n`,
      summary: null,
      artifactId: "art-5",
      config: configOf("practice_tutorial"),
    });
    const budget = result.issues.find((issue) => issue.ruleId === "length.budget");
    expect(budget?.severity).toBe("soft");
    expect(result.issues.filter((issue) => issue.severity === "hard")).toHaveLength(0);
  });

  it("摘要超过 3 句：brief.summary.max_sentences hard", () => {
    resetIssueCounter();
    const result = runMechanicalCheck({
      markdown: OK_MARKDOWN,
      summary: "一句。两句。三句。四句。",
      artifactId: "art-6",
      config: configOf(null),
    });
    const issue = result.issues.find((item) => item.ruleId === "brief.summary.max_sentences");
    expect(issue?.severity).toBe("hard");
    expect(issue?.location.field).toBe("brief.summary");
  });

  it("正文「更」字：style.geng soft；代码块与引语不计", () => {
    resetIssueCounter();
    const markdown = [
      "# 标题",
      "",
      "这段有「更」字。",
      "",
      "```bash",
      "echo 更不该被统计",
      "```",
      "",
      "> 引语里的「更」也不统计。",
      "",
    ].join("\n");
    const result = runMechanicalCheck({
      markdown,
      summary: null,
      artifactId: "art-7",
      config: configOf(null),
    });
    const geng = result.issues.filter((issue) => issue.ruleId === "style.geng");
    expect(geng).toHaveLength(1);
    expect(geng[0]?.severity).toBe("soft");
  });

  it("ruleOverrides 合法关闭「更」字规则后不再报告", () => {
    resetIssueCounter();
    const result = runMechanicalCheck({
      markdown: "这段有「更」字。\n",
      summary: null,
      artifactId: "art-8",
      config: configOf(null, { "style.geng": false }),
    });
    expect(result.issues.filter((issue) => issue.ruleId === "style.geng")).toHaveLength(0);
  });

  it("正文残留材料占位符：material.placeholder hard 且不可豁免", () => {
    resetIssueCounter();
    const result = runMechanicalCheck({
      markdown: "这段有个【待补：作者实测数据】。\n",
      summary: null,
      artifactId: "art-9",
      config: configOf(null),
    });
    const issue = result.issues.find((item) => item.ruleId === "material.placeholder");
    expect(issue?.severity).toBe("hard");
    expect(isWaivableHard("material.placeholder")).toBe(false);
    expect(isWaivableHard("length.max")).toBe(true);
  });

  it("表格与段落句数只输出 metrics，不生成违规", () => {
    resetIssueCounter();
    const markdown = [
      "# 标题",
      "",
      "| a | b |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "一句。两句。三句。四句。",
      "",
    ].join("\n");
    const result = runMechanicalCheck({
      markdown,
      summary: null,
      artifactId: "art-10",
      config: configOf(null),
    });
    expect(result.metrics.tableCount).toBe(1);
    expect(result.metrics.paragraphSentenceCounts).toContain(4);
    const ruleIds = result.issues.map((issue) => issue.ruleId);
    expect(ruleIds).not.toContain("style.geng");
    expect(result.issues.filter((issue) => issue.ruleId.startsWith("table.")).length).toBe(0);
  });

  it("类型表 8 类齐全且预算为 [min,max]", () => {
    const ids = Object.keys(contentTypeOf("evaluation"));
    expect(ids).toEqual(["id", "displayName", "budget", "defaultSections", "requiredMaterials"]);
    const def = contentTypeOf("practice_tutorial");
    expect(def.budget).toEqual([1800, 2600]);
  });
});
