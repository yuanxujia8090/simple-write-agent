# 诊断-改稿循环

- 状态：accepted
- 日期：2026-11-14（v2 修订：吸收 sol 审查决策 D4–D8；2026-11-14 作者批准转 accepted，进入阶段 2 实施）

背景：write-agent 原流程初稿一次成型，只做事实核查后直接进终稿门禁。v9 工作流验证了「初稿 → 内容与表达诊断 → 最多两次自动改稿+复诊 → 终审」的循环，且任何正文改动都留痕并占改稿计数。

决策：在 `drafting` 与 `review` 之间插入 `diagnose` 与 `revise` 两个节点。

- **问题结构**：统一 `Issue` 结构（issueId/ruleId/source/phase/severity/location/message），severity 只有 hard/soft，由规则注册表决定，模型不能自由宣告 hard；模型输出事实类别由应用层映射为 `fact.error`/`fact.causality`/`fact.missing_evidence` 三类，均 hard 且不可豁免；模型诊断或 review 输出不合法属于调用失败，不按零问题放行。
- **状态机**：新草稿 → diagnose；存在 hard 且 `autoReviseRounds < 2` → 自动 revise，否则 → review；每次人工或自动修订成功后都回到 diagnose；自动次数耗尽后人工修订不重置自动次数；review 新发现 hard 不额外触发自动修订，进入 finalGate 由用户决定修改/合法豁免/暂停/取消。
- **重试与 blocked**：drafting/diagnose/revise/review 的模型调用均为总计最多两次尝试，只有一个重试责任层，禁止业务重试与框架重试相乘；两次失败进入 blocked，保存 failedNode、输入指纹与错误，恢复只重试失败节点，不重置计数。
- **计数与幂等**：每个修订操作持久化 `{operationId, authorizationId, kind: auto|manual, parentDraftArtifactId, resultDraftArtifactId, contentHash}`；只有成功提交且正文 hash 改变的修订增加 `totalRevisionCount`，其中 `kind=auto` 增加当前授权的 `autoReviseRounds`；相同正文视为 no-op（不增版本、不计数，自动路径结束进 review）；重试复用同一 operationId；自动额度只在用户显式开始新的自动修订授权时重置。
- **版本一致性**：检查上下文快照（draftArtifactId/contentHash/briefRevisionId/rulesetVersion/resolvedConfigHash）与最终批准绑定（+diagnoseArtifactId/reviewArtifactId/waiverSetHash）；正文、配置或报告变化后旧批准与豁免全部失效；导出从已批准的不可变正文产物读取，消除 TOCTOU。
- **豁免**：仅 hard 需要导出豁免；首版白名单仅 `length.max`；事实三类、平台上限、摘要契约、材料占位符不可豁免；豁免记录显式意图与理由，只改变门禁阻断结果，不删除问题、不隐式批准。
- 自动改稿**不是用户拒绝**：不触发 ADR 0005 的最小回退（那是用户拒绝语义），只产生新的临时产出版本，每轮留版本、指纹与轮数。

原因：初稿质量直接进终审时，表达与结构问题只能在人工门禁暴露，回退成本高；两轮自动改稿把确定性可修的问题在人工介入前消化掉。

耗尽出口：自动修订耗尽后停止自动修订，进入最新版本的 review 与人工裁决；系统允许修改、暂停或取消，但不保证当前正文能够获得导出资格。

替代方案：保持一次成型（现状）——放弃，与 v9 实践脱节；无限改稿——放弃，2 轮上限是成本与收敛性的策略选择（不保证文章合格，耗尽后有上述合法出口），防止流程不收敛。
