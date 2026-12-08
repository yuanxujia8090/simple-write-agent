# workspace

module: workspace —— 工作区解析与身份标记
level: L2
parent: ../CLAUDE.md

## 职责

决定命令在哪个目录工作，并在该目录留下可识别的身份标记，让后续运行能认出「这是同一个写作工作区」。

## members

- `index.ts`: `resolveWorkspace`，从 cwd 向上寻找已有工作区，找不到时按显式参数或默认位置创建 `Workspace`。
- `marker.ts`: 标记目录与文件常量、`WorkspaceIdentity` 的生成与读写，写盘失败给出可读错误。
- `workspace.test.ts`: 向上查找与创建的行为测试。
- `marker.test.ts`: 标记读写、身份一致性与损坏分支的行为测试。

## protocol

依赖 `shared/errors` 与 Node 文件系统；被 `cli/main.ts` 在启动早期调用，被 `cli/replay.ts` 复用默认工作区。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
