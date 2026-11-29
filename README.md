# simple-write-agent

一个在你自己电脑上运行的公众号长文写作 Agent（智能助手）。

你给它一个话题或一些素材文件（`.txt` / `.md`），它会依次完成**研究 → 提炼论点 → 列大纲 → 写草稿 → 事实核查**，每一步都在终端里等你确认（批准 / 修改 / 拒绝），最后导出两份产物：

- **Markdown 主稿**（`.md`）：可继续编辑的正文；
- **内联样式 HTML**（`.html`）：由主稿确定性渲染而来，复制进公众号编辑器即可保留排版。

## 它解决什么问题

写公众号长文的痛点不是"打字慢"，而是：研究做不实、论点飘、写到一半推翻重来、发出去才发现有硬伤。这个 Agent 把这些环节拆成可确认、可回退、可恢复的阶段——

- **每道门禁（确认关卡）你说了算**：论点不满意就打回重写，终稿不满意可以拒绝并回退到上一阶段，被拒的版本仍会保留，不会被悄悄覆盖。
- **断点可恢复**：会话状态存进本地 SQLite（本地单文件数据库），进程中断后重新打开能拿回未完成的确认卡继续走。
- **不虚构来源**：外部硬事实必须带来源才能进终稿；事实核查只校验"来源可追溯"，不冒充语义真伪验证。
- **零配置也能跑**：不填任何 API Key 时走固定模型结果（不联网），方便先体验完整流程；配置 Key 后接真实模型。

## 环境要求

- Node.js ≥ 22（`node -v` 检查）
- macOS / Linux（Windows 未验证）

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 查看帮助（不带参数时只做启动检查，不开始创作）
npm run dev -- --help

# 3. 素材 → 成稿（无 API Key 时用固定模型，不联网）
#    终端里会逐道门禁等你确认
npm run dev -- --file ./notes.md --topic "测" --fast

# 4. 一路自动批准，适合脚本和回归测试
npm run dev -- --file ./notes.md --topic "测" --fast --yes
```

跑完后在 `articles/` 目录下能看到同名 `.md` 主稿和 `.html`。

> ⚠️ 注意：默认会把话题发给 bing.com 做一次兜底搜索（最多取回 5 条结果并入素材）。不希望外发时加 `--no-search`。

### 常用命令速查

| 命令 | 作用 |
| --- | --- |
| `npm run dev -- --topic "话题"` | 只给话题，开一个新会话 |
| `npm run dev -- --file a.md --file b.txt` | 附带素材，可重复指定 |
| `npm run dev -- --fast` | 快速模式：只保留「论点」「终稿」两道门禁 |
| `npm run dev -- --yes` | 所有门禁自动批准 |
| `npm run dev -- --no-search` | 关闭 Bing 兜底搜索 |
| `npm run dev -- --style <id\|路径>` | 加载本地风格包（`~/.writing-agent/styles/<id>`） |
| `npm run dev -- --theme <路径>` | 指定主题 JSON（控制 HTML 排版样式） |
| `npm run dev -- --cwd <路径>` | 指定工作目录 |
| `npm run replay` | 用固定数据重放写作闭环：`--scenario basic\|revise\|reject` |
| `npm test` / `npm run typecheck` / `npm run build` | 单元测试 / 类型检查 / 构建到 `dist/` |

全局命令 `writing-agent` 需要先 `npm link` 或全局安装构建产物；本仓库默认不执行这类改动全局环境的操作。

## 配置模型

两种配置方式，优先级：**环境变量 > `~/.writing-agent/config.json` > 内置默认值**。

在项目根目录建 `.env.local`（或用环境变量）：

```bash
WRITING_AGENT_MODEL_BASE_URL=https://你的网关/v1   # OpenAI 兼容接口地址
WRITING_AGENT_MODEL_ID=模型名
WRITING_AGENT_MODEL_API_KEY=***
```

也可以写进 `~/.writing-agent/config.json`：

```json
{
  "model": { "baseURL": "https://api.openai.com/v1", "modelId": "gpt-4o-mini", "apiKey": "***" },
  "search": { "provider": "tavily", "apiKey": "***" }
}
```

未配置 Key 时程序走**固定模型结果**（写死在代码里的假数据），流程照常走完，便于离线验收。

## 写作流程长什么样

```
话题/素材
  → intake（接收，整理成创作简报）
  → research（研究，Bing 兜底搜索并入素材）
  → ✋ 素材采纳门禁：这批研究结果要不要收进来
  → thesis（提炼论点候选）
  → ✋ 内容门禁：批准/修改/拒绝论点
  → outline（围绕论点列大纲）
  → ✋ 内容门禁：批准/修改/拒绝大纲
  → drafting（写草稿）
  → review（事实核查报告）
  → ✋ 内容门禁：核查报告过不过
  → ✋ 内容门禁：批准/修改/拒绝终稿
  → export（导出 Markdown 主稿 + 内联样式 HTML）
```

- 普通模式跑全部 5 道门禁；`--fast` 只留「论点」「终稿」两道。
- 拒绝会回退到上一阶段重做，被拒版本保留在数据库里可追溯。
- 每个阶段完成时写一个 checkpoint（检查点，用于中断后恢复的已保存状态），中断后重做整个阶段，不把半成品当成果。

## 项目结构

```
src/
  cli/          命令行入口：参数解析、帮助、门禁交互卡、重放
  agent/        LangGraph 编排：阶段节点、门禁 interrupt()、runner
  workflow/     写作会话服务：状态机、回退、版本管理
  model/        模型调用：AI SDK 适配器 + 固定模型（离线假数据）
  search/       搜索提供方：SearchPort 接口 + Bing RSS 实现
  store/        SQLite 持久化：会话/产出版本/门禁/Trace/修订
  render/       Markdown → 内联样式 HTML 渲染器
  style/        本地风格包加载
  workspace/    工作目录解析与 .writing-agent 标记
  config/       配置加载：环境变量 > config.json > 默认值
  domain/       领域类型：阶段、产物契约、门禁
docs/           全部项目文档（见下方开发指南）
experiments/    关键机制实验（如 checkpoint 与事务一致性）
```

数据存储分两层，互不耦合：

- `~/.writing-agent/`（全局状态目录）：配置、`session.db`（会话状态库）、风格包、素材快照；
- 工作目录（默认当前目录或 `--cwd`）：`articles/` 下的 `.md` / `.html` 产物。目录搬移后靠 `workspaceId` 仍能关联回原会话。

## 当前状态

已完成（截至 2026-11-04）：启动检查、配置解析、首条写作闭环、门禁交互卡、SQLite 持久化与跨进程恢复、主题化 HTML 导出、真实模型适配（已在 `bai / deepseek-v4.1-flash` 端到端跑通）、Bing RSS 零配置兜底搜索。

未做：Ink TUI（React 终端界面）、斜杠命令（`/note`、`/idea` 等）、Tavily 真实搜索接入。

协作顺序为：**先实现、阶段留证、完成后学习**（见 ADR 0011）。

---

## 开发指南

### 1. 上手前先读这四份文档

| 顺序 | 文档 | 读什么 |
| --- | --- | --- |
| ① | [docs/wiki/01-prd-writing-agent.md](docs/wiki/01-prd-writing-agent.md) | 需求：用户要什么、包含/排除什么、怎么验收（先读 §1 和 §6） |
| ② | [docs/adr/](docs/adr/) | 有效决策：13 条 ADR（Architecture Decision Record，架构决策记录）是已敲定的约束，别用新想法推翻它们 |
| ③ | [docs/design/2026-09-05-agent-technical-design.md](docs/design/2026-09-05-agent-technical-design.md) | 总体技术方案：模块与数据怎么协作 |
| ④ | [docs/plan/00-plan.md](docs/plan/00-plan.md) | 实施计划：§1.3 执行顺序、§6 任务清单、§7–8 验证与交付要求 |

统一入口是 [docs/README.md](docs/README.md)，术语歧义查根目录 [CONTEXT.md](CONTEXT.md)，协作规则看 [AGENTS.md](AGENTS.md)。

### 2. 技术选型（为什么是这套）

- **TypeScript + strict 模式**：`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes` 全开，类型即文档。
- **LangGraph.js**：管阶段编排、`interrupt()` 暂停与恢复——门禁就是靠它把"生成"和"确认"拆成两次运行。
- **Vercel AI SDK**：只管节点内的模型调用，不做 Agent Loop（决策见 ADR 0001）。结构化输出不用 `response_format`（兼容网关常不支持），改为提示词内嵌 JSON Schema + 提取 + zod 校验。
- **better-sqlite3**：本地单文件数据库，存会话/版本/门禁/Trace/修订五张表。
- **vitest**：单元测试；`npm run replay` 用固定数据重放三条路径（全批准 / 改论点 / 拒终稿），不联网。

### 3. 日常开发循环

```bash
npm run typecheck        # 提交前必过
npm test                 # 单元测试（当前 200+ 用例）
npm run build            # 构建到 dist/，确认产物可运行
node dist/cli.js --help
npm run replay -- --db /tmp/demo.db   # 验证持久化落库
```

### 4. 关键机制备忘（改代码前必读）

- **确认绑定指纹**：用户批准的是"某个产出版本 + 内容指纹"这组决策，不是抽象的阶段名（ADR 0009）。
- **checkpoint 与业务状态同事务**：`SqliteSaver.put()` 是异步的，不能嵌进同步事务；已改为事务外预序列化 + 事务内直写（ADR 0012，有实验验证）。
- **文件权威**：落盘的 `.md` 主稿是内容权威，数据库存状态与指纹；主稿被外部改动时导出会被拦下且不覆盖（ADR 0006）。
- **事实规则边界**：只校验外部硬事实"来源可追溯"，不做语义真伪判断（ADR 0004）。
- **研究有预算**：普通模式 2 轮、快速模式 1 轮，每轮搜索 ≤ 3 次，到上限自动收敛。

### 5. 加新功能的标准动作

1. 在 `docs/design/` 写阶段方案（目标、范围、失败处理、验收方法），文件名 `YYYY-MM-DD-<topic>.md`。
2. 影响架构的选择单独建 `docs/adr/NNNN-<topic>.md`；旧决策被取代时标 `superseded` 并链接新决策，不删除。
3. 实现 + `typecheck` + `test` + 实际运行验证。
4. 在 `docs/changes/YYYY-MM-DD-<topic>.md` 记录实际改动、命令与结果；同步追加 `docs/changes/02-changelog.md` 时间线。
5. 未运行的验证必须写"未运行"，不能用计划冒充完成。

### 6. 已知坑

- `tsx` 跑源码（`npm run dev`），`tsc` 只管类型和构建产物——改完记得 `npm run build` 验一次 `dist/`。
- 结构化调用的 JSON 提取对脏输出敏感（模型爱加 ``` 围栏和前后废话），改动 `src/model/` 时跑 `ai-sdk.integration.test.ts`（本地假服务，不联网）。
- Bing RSS 无 Key 兜底是"尽力而为"：失败只告警不中断，别把它当可靠数据源。
- `.writing-agent/`、`articles/`、`styles/` 已在 `.gitignore`，不要提交产物与密钥。
