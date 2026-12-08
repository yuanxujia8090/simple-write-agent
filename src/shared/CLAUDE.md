# shared

module: shared —— 跨模块小工具
level: L2
parent: ../CLAUDE.md

## 职责

不承载业务语义的公共件：统一错误与退出码、内容哈希、Markdown 解析。放在这里的东西必须被两个以上模块使用。

## members

- `errors.ts`: `AppError` 与退出码映射，消息可直接打印、不带密钥。
- `hash.ts`: SHA-256 与规范化 JSON 哈希，用于内容指纹与版本绑定。
- `md-parse.ts`: 公共 Markdown 解析（GFM），`render/html.ts` 与 `domain/rule-check.ts` 共用；纯函数、无渲染副作用。

## protocol

只依赖 Node 内置模块与 mdast/micromark；被几乎所有层依赖，因此这里不放业务类型、不放 IO 副作用。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
