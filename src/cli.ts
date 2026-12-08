#!/usr/bin/env node
/**
 * [INPUT] `./cli/main.js` 的 `runCli`，以及进程 argv。
 * [OUTPUT] 退出码写入 `process.exitCode`；本身不返回值。
 * [POS] 整个程序的最外层入口（bin 指向编译后的 `dist/cli.js`），只做参数透传与退出码落地。
 * [PROTOCOL] 变更时更新此头部，然后检查 `src/CLAUDE.md`。
 */

import { runCli } from "./cli/main.js";

const code = await runCli(process.argv.slice(2));
process.exitCode = code;
