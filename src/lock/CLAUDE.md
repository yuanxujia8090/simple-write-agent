# lock

module: lock —— 工作区文件锁
level: L2
parent: ../CLAUDE.md

## 职责

用文件锁避免同一工作区被两个进程同时写入：抢锁写 pid 与主机名，释放时删锁文件，残留锁可判定为失效。

## members

- `index.ts`: `acquireLock` / `isLockHeld` 与 `LockHandle`，锁文件带进程身份信息，异常路径负责清理。
- `lock.test.ts`: 抢占、重复获取、残留判定与释放的行为测试。

## protocol

只依赖 Node 内置模块与 `shared/errors`；被 `cli/main.ts` 在进入写流程前调用。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
