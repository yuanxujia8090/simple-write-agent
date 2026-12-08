# render

module: render —— Markdown 到内联样式 HTML
level: L2
parent: ../CLAUDE.md

## 职责

把主稿 Markdown 确定性渲染成可粘贴进公众号编辑器的内联样式 HTML，排版来自 `Theme`，不引入外部样式表。

## members

- `html.ts`: `renderMarkdownToHtml` 与 `escapeHtml`，遍历 mdast 节点生成内联样式的标签；返回 `RenderResult` 并带 `RenderWarning`（例如不支持的语法降级）。
- `html.test.ts`: 各节点类型、转义、主题注入与告警的行为测试。

## protocol

依赖 `shared/md-parse` 做 GFM 解析（`domain/rule-check.ts` 共用同一解析器，domain 不依赖 renderer）与 `config/theme` 的排版变量；被 `agent/graph.ts` 在终稿阶段调用。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
