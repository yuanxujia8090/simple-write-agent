# config

module: config —— 配置与主题加载
level: L2
parent: ../CLAUDE.md

## 职责

把环境变量、`.env.local` 与主题 JSON 变成带类型的配置对象。所有外部输入在这里收敛成 `AppConfig` 与 `Theme`，下游不再读环境变量。

## members

- `index.ts`: `loadConfig` 汇总模型配置（provider / baseURL / modelId / apiKey）与搜索配置（provider / apiKey），缺失时给可读错误。
- `env-file.ts`: `.env.local` 读取，规则同 dotenv；已存在的环境变量优先，不覆盖 shell 显式设置。
- `theme.ts`: 主题模式定义（zod）与加载器，含排版变量、标题样式与内置 `DEFAULT_THEME`；导出 HTML 时用。
- `config.test.ts`: 配置解析、缺失项回落与错误分支的测试。
- `env-file.test.ts`: `.env.local` 解析与「已存在变量优先」规则的测试。
- `theme.test.ts`: 主题模式校验与默认主题回落的测试。

## protocol

纯输入适配层：只依赖 `shared/errors` 与 `zod`，不被 `domain/` 依赖。被 `cli/main.ts`、`runtime.ts` 与 `render/html.ts` 消费。改文件后更新该文件头 → 本文件 → `src/CLAUDE.md`。
