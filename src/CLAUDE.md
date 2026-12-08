# src

L2 模块地图（`src/` 根层）。parent: `../CLAUDE.md`

module: src —— 全部源码的根，3 个根文件负责进程入口与运行时装配，14 个模块子目录按「入口 → 编排 → 领域 → 存储 / 外部适配」分层
level: L2
parent: ../CLAUDE.md

## members

- `cli.ts`: 可执行入口，只做 `runCli(process.argv.slice(2))` 并把返回码写入 `process.exitCode`。
- `runtime.ts`: 持久化运行时装配，一个库文件串起 SQLite 业务存储 + LangGraph 保存器 + 工作流服务 + 图执行器；保存器 `setup()` 在建表前触发。
- `runtime.test.ts`: 装配层集成测试，验证同库重开可见已提交数据、checkpoint 表结构校验失败即抛错。
- `agent/`: LangGraph 写作编排图、图执行器、检查点端口与脚本化固定模型。指向 `agent/CLAUDE.md`。
- `artifacts/`: 文件产物写入适配器（大纲、主稿、Markdown 导出），负责命名、换名与原子写。
- `cli/`: 命令行参数解析、主流程、确认交互、素材读取与回放。
- `config/`: 配置加载（模型、搜索、路径）与主题（排版变量、标题样式）解析。
- `domain/`: 领域类型、产出校验契约、门禁定义、端口接口与内容类型登记。
- `lock/`: 工作区文件锁，防止同一目录被两个进程同时写入。
- `model/`: 模型适配层，AI SDK 聊天端口与真实写作模型的分阶段结构化调用。
- `render/`: Markdown 到内联样式 HTML 的确定性渲染。
- `search/`: 联网检索端口与 Bing RSS 实现，把检索结果整理成素材文本。
- `shared/`: 跨模块小工具：错误类型与退出码、内容哈希、Markdown 解析。
- `store/`: SQLite 存储适配器与表结构定义、版本校验。
- `style/`: 本地风格包的解析与注入，把风格片段拼进系统提示词。
- `workflow/`: 工作流服务，阶段推进、产出版本、门禁记录与 Trace 的唯一写入者。
- `workspace/`: 工作区解析与身份标记文件读写。

## protocol

依赖方向单向：`cli/` 只依赖 `domain/` 端口与各适配器；`workflow/` 只依赖 `domain/`，不含数据库细节；`store/` 与 `model/`、`search/`、`render/`、`artifacts/` 是实现层，被 `runtime.ts` 装配。`domain/` 不被任何实现层依赖。改本目录下任何文件后，更新该文件头（L3）→ 对应子目录 `CLAUDE.md`（L2）→ 必要时本节与根 `CLAUDE.md`。
