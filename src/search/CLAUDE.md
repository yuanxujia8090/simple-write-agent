# search

module: search —— 联网检索端口与实现
level: L2
parent: ../CLAUDE.md

## 职责

为研究阶段提供检索能力：端口抽象加零配置兜底实现，把命中结果整理成可直接进素材批的文本。

## members

- `types.ts`: `SearchPort`、`SearchHit`、`SearchOutcome` 与默认条数。
- `index.ts`: 对外出口，`formatHitsForMaterials` 把命中转成素材文本。
- `bing-rss.ts`: Bing RSS 实现，选 RSS 而非抓 HTML 的原因写在文件头（结构稳定、无需登录）。
- `index.test.ts`: 命中结果转素材文本的行为测试。
- `bing-rss.test.ts`: RSS 解析与异常响应的行为测试。

## protocol

依赖 `shared/errors`；被 `cli/main.ts` 注入研究阶段。不依赖 `domain/` 的产出类型，避免循环。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
