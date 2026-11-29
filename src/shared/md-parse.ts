/**
 * 公共 Markdown 解析模块（设计 §3.3，D3 决策）：
 * `render/html.ts` 与 `domain/rule-check.ts` 共同依赖本模块做 GFM 解析，
 * domain 层不导入 renderer。纯函数，无渲染副作用。
 */
import type { Heading, Paragraph, Root, Text, Table } from "mdast";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfm } from "micromark-extension-gfm";

/** 解析失败（非法 Markdown 理论上不会发生）时抛出，由调用方决定降级。 */
export function parseMarkdown(markdown: string): Root {
  return fromMarkdown(markdown, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
}

/**
 * 源码非空白字符数（设计 §3.2，D1 决策）：
 * 对最终保存的 Markdown 正文源码计数，按 Unicode code point，
 * 排除 JS `\s` 空白；计入 Markdown 标记、标题、代码、标点、链接地址、HTML 源码。
 */
export function countNonWhitespace(markdownSource: string): number {
  return Array.from(markdownSource).filter((ch) => !/\s/u.test(ch)).length;
}

/**
 * 句子切分（D3）：按连续分隔符 `[。？！；\n]+` 切分，trim 后丢弃空片段。
 * 同一算法用于段落句数与摘要句数。
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/[。？！；\n]+/u)
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

/**
 * 常规段 = root.children 中的 paragraph 节点（D3）。
 * 只取顶层，列表/引用内部段落不算常规段。
 */
export function topLevelParagraphs(root: Root): Paragraph[] {
  return root.children.filter((node): node is Paragraph => node.type === "paragraph");
}

/** 顶层 GFM 表格节点。 */
export function topLevelTables(root: Root): Table[] {
  return root.children.filter((node): node is Table => node.type === "table");
}

/** 顶层标题节点。 */
export function topLevelHeadings(root: Root): Heading[] {
  return root.children.filter((node): node is Heading => node.type === "heading");
}

/**
 * 遍历 block 节点的文本叶节点（D3）：
 * 收集 `text` 叶节点；排除行内代码、HTML、图片替代文字与链接地址，
 * 保留链接显示文字。emphasis/strong 等包装节点递归进入。
 */
export function collectTextLeaves(node: { children?: unknown[] }): string[] {
  if (!Array.isArray(node.children)) {
    return [];
  }
  const parts: string[] = [];
  for (const child of node.children) {
    if (typeof child !== "object" || child === null) {
      continue;
    }
    const typed = child as { type: string; value?: unknown; children?: unknown[] };
    switch (typed.type) {
      case "text":
        if (typeof typed.value === "string") {
          parts.push(typed.value);
        }
        break;
      case "inlineCode":
      case "html":
      case "image":
      case "linkReference":
      case "footnoteReference":
        // 排除：行内代码、HTML、图片替代文字等
        break;
      case "link":
        // 保留链接显示文字，排除链接地址（url 不在 children 里）
        parts.push(...collectTextLeaves(typed as { children?: unknown[] }));
        break;
      default:
        if (Array.isArray(typed.children)) {
          parts.push(...collectTextLeaves(typed as { children?: unknown[] }));
        }
        break;
    }
  }
  return parts;
}

/** 常规段合并后的纯文本（用于「更」字检查与段长统计）。 */
export function paragraphText(node: Paragraph): string {
  return collectTextLeaves(node as { children?: unknown[] }).join("");
}

/** 标题合并后的纯文本。 */
export function headingText(node: Heading): string {
  return collectTextLeaves(node as { children?: unknown[] }).join("");
}

/** 全文所有 text 叶节点（含列表/引用内部），用于占位符检测。 */
export function allTextLeaves(root: Root): string[] {
  return collectTextLeaves(root as { children?: unknown[] });
}

export type { Text };
