# artifacts

module: artifacts —— 文件产物写入适配器
level: L2
parent: ../CLAUDE.md

## 职责

把大纲、主稿、Markdown 导出与 HTML 落到用户工作区：命名规则、同名换名、原子写入都在这里。业务正文以文件为权威，数据库只存版本状态与指纹。

## members

- `files.ts`: `FileWriter` 端口的唯一实现；`slugify` 从标题生成文件名，写入走「临时文件 + rename」保证原子性，重名时按序号换名不覆盖旧稿。
- `files.test.ts`: 针对命名、换名、原子性与并发写的行为测试。

## protocol

依赖 `domain/files.ts` 的端口定义与 `shared/errors`；被 `agent/graph.ts` 与 `cli/` 调用，由 `runtime.ts` 注入。不读数据库，不解析内容语义。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
