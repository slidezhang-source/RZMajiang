# Agent 决策记录说明

Agent 决策记录用于回答三件事：Agent 建议什么、建议来自哪里、牌局最终执行了什么。它与决策快照一一对应，保存在 `~/.majiang/session`。

```text
rzmajiang-snapshot-6-player-2.yaml
rzmajiang-decision-6-player-2.yaml
```

同一次决策使用 `sessionId + decisionId + playerId` 关联。快照保存决策前状态，决策文件保存决策结果；快照本身不会被决策结果改写。

## 结构示例

```yaml
format: "rzmajiang-agent-decision"
schemaVersion: 1
recordedAt: "2026-08-19T12:30:15.123Z"
updatedAt: "2026-08-19T12:30:15.123Z"
sessionId: "session-xxx"
decisionId: 6
playerId: 2
phase: "response"
snapshot:
  file: "rzmajiang-snapshot-6-player-2.yaml"
  snapshotVersion: 2
trigger:
  mode: "ai_player"
strategy:
  profile: "conservative"
  decisionMode: "algorithm"
  algorithmRuleSet: "guizhou"
recommendation:
  requestId: "request-xxx"
  actionId: "a0"
  action:
    type: "peng"
    discard:
      suit: "wan"
      rank: 7
  source: "algorithm"
  reasonCode: "IMPROVE_TING_SPEED"
  rationale: "碰七万后更接近听牌。"
  confidence: 0.82
  model: "logic-guizhou"
  latencyMs: 1200
  attempts: 1
  fallbackReason: null
  ruleVersion: null
  strategyVersion: null
execution:
  status: "applied"
  actor: "agent"
  finalAction:
    type: "peng"
    discard:
      suit: "wan"
      rank: 7
  legalValidation: "passed"
  rejectionReason: null
  appliedAt: "2026-08-19T12:30:15.123Z"
```

## 关键字段

| 字段 | 含义 |
| --- | --- |
| `trigger.mode` | `ai_player`、`trusteeship` 或 `hint` |
| `recommendation.action` | Agent 给出的建议动作 |
| `strategy.decisionMode` | `agent` 表示 DeepSeek；`algorithm` 表示逻辑算法 |
| `strategy.algorithmRuleSet` | 逻辑算法规则，当前固定为 `guizhou` |
| `recommendation.source` | `model` 表示模型选择；`algorithm` 表示规则算法；`fallback` 表示客户端最终兜底 |
| `reasonCode` / `rationale` | 简短、可审计的决策理由，不包含模型思维链 |
| `execution.finalAction` | 引擎最终实际接受的动作；未执行或被拒绝时为 `null` |
| `execution.actor` | 动作最终由 `agent`、`human` 或 `engine` 提交 |
| `execution.status` | 见下表 |

`execution.status`：

- `applied`：建议动作被实际执行。
- `suggested`：AI 提示已展示，玩家尚未行动。
- `overridden`：玩家执行了不同于 AI 提示的动作。
- `rejected`：动作未通过合法性校验或被引擎拒绝。
- `stale`：返回时该决策已不是当前决策。
- `cancelled`：请求被主动取消。

AI 提示场景会先写入 `suggested`，玩家操作后原子更新同一文件。如果玩家最终选择不同动作，建议保留在 `recommendation.action`，实际动作写入 `execution.finalAction`，状态改为 `overridden`。

## 安全约束

记录中不保存 API Key、HTTP 请求头、完整 Prompt、服务商原始响应或模型思维链。`rationale` 最长 300 字符，错误和兜底原因最长 500 字符。
