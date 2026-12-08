# style

module: style —— 本地风格包解析与注入
level: L2
parent: ../CLAUDE.md

## 职责

把用户本地的写作风格包读进来，解析成 `StyleProfile` 并拼进系统提示词，让风格成为可替换的外部输入而不是写死的提示词。

## members

- `resolve.ts`: 风格根的解析与安全校验（禁止越出根目录）、引用拾取与 `appendStyleToSystem` 注入。
- `types.ts`: `StyleProfile` 等类型。
- `index.ts`: 对外出口，导出解析函数与类型。
- `resolve.test.ts`: 路径越界、缺失文件与注入顺序的行为测试。

## protocol

依赖 `shared/errors` 与 Node 路径模块；被 `cli/main.ts` 解析后传入 `runtime.ts`，最终写入 `agent/runner.ts` 的选项供创作链路读取。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
