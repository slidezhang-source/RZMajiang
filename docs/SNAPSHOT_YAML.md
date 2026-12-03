# 快照 YAML 说明（AI 快速阅读版）

快照记录引擎每次等待某名玩家决策时的完整可见信息。AI 的任务是读取一个快照，并且只从 `availableActions` 中选择一个动作。游戏规则见 [GAME_RULES.md](./GAME_RULES.md)。

## 1. 文件外层结构

```yaml
format: "rzmajiang-ai-decision-snapshots"
schemaVersion: 1
exportedAt: "2026-08-11T12:00:00.000Z"
snapshotCount: 1
snapshots:
  - snapshotVersion: 2
    # 此处继续保存该次决策的其他字段
```

| 字段 | 含义 |
| --- | --- |
| `format` | 固定文件格式标识 |
| `schemaVersion` | 整个导出文件的结构版本 |
| `exportedAt` | 导出时间，ISO 8601 格式 |
| `snapshotCount` | `snapshots` 的数量 |
| `snapshots` | 按触发顺序保存的决策快照列表 |

## 2. 牌与玩家编码

一张牌写作：

```yaml
suit: "tiao"
rank: 1
```

- `suit`：`wan`（万）、`tiao`（条）、`tong`（筒）。
- `rank`：1～9。
- 玩家编号为 `0、1、2、3`，行动顺序为编号加 1，`3` 之后回到 `0`。

## 3. 单个快照

| 字段 | 含义 |
| --- | --- |
| `snapshotVersion` | 单个快照的结构版本，当前为 `2` |
| `decisionId` | 本局内递增且唯一的决策编号 |
| `playerId` | 当前必须作出选择的玩家，也是本快照的观察视角 |
| `dealer` | 庄家编号 |
| `currentPlayer` | 当前回合玩家；响应弃牌时通常是刚出牌的人，不一定等于 `playerId` |
| `phase` | `discard` 表示自己行动，`response` 表示响应他人出牌 |
| `turnCount` | 已进入出牌阶段的次数，不是快照数量 |
| `wallRemaining` | 牌墙剩余张数；不会暴露牌墙顺序 |
| `self` | 当前决策玩家的私有信息 |
| `opponents` | 其他 3 名玩家的公开信息 |
| `discardsByPlayer` | 每名玩家按时间顺序打出过的牌 |
| `decisionContext` | 本次决策的触发原因 |
| `availableActions` | 当前所有合法动作；AI 必须从中选择 |

### `self` 与 `opponents`

`self` 包含完整 `hand`，而对手只提供 `handCount`，不会泄露对手手牌。双方的公开字段包括：

- `pengArea`：碰牌区，每次碰牌通常连续保存 3 张相同牌。
- `gangArea`：杠牌区，也是结算鸡牌时的明牌区。每项包含 `cards` 和 `type`；`type` 为 `ming`、`an` 或 `bu`。`an` 仅表示从手牌四张同牌组成的暗杠，四张牌的具体牌值仍会公开记录。
- `isBaoTing`：当前是否处于报听状态。
- `hasBaoTing`：本局是否已经报听过。
- `hasTongXingZheng`：玩家杠区是否非空。暗杠、放杠（明杠）、补杠都算通行证；碰牌不算。

## 4. 决策上下文

自己行动：

```yaml
decisionContext:
  kind: "self_turn"
  drawnCard:
    suit: "tong"
    rank: 8
```

`drawnCard` 是刚摸到的牌；庄家开局直接出牌等没有新摸牌的情况为 `null`。
非空的 `drawnCard` 已经包含在 `self.hand` 中，统计手牌时不要重复加入。

响应他人弃牌：

```yaml
decisionContext:
  kind: "discard_response"
  discard:
    playerId: 2
    card:
      suit: "wan"
      rank: 5
```

## 5. 合法动作

`availableActions` 中的每个对象都是可直接执行的候选动作：

| `type` | 含义 | 关键附加字段 |
| --- | --- | --- |
| `discard` | 出牌 | `card` |
| `peng` | 碰牌 | `discard`、`respondingTo` |
| `ming_gang` | 明杠他人的弃牌 | `discard`、`respondingTo` |
| `an_gang` | 暗杠 | `cards`（4 张） |
| `bu_gang` | 将已有碰牌补成杠 | `card` |
| `hu` | 胡牌 | `card`、`source`；点炮时另有 `fromPlayer` |
| `bao_ting` | 报听并同时打出首牌 | `card` |
| `pass` | 放弃本次响应 | 无 |

示例：

```yaml
availableActions:
  - type: "hu"
    card:
      suit: "wan"
      rank: 5
    source: "discard"
    fromPlayer: 2
  - type: "peng"
    discard:
      suit: "wan"
      rank: 5
    respondingTo:
      playerId: 2
      card:
        suit: "wan"
        rank: 5
  - type: "pass"
```

AI 应返回所选候选动作的完整对象，不要自行修改牌、来源玩家或动作类型。即使根据手牌推断某动作似乎可行，只要它不在 `availableActions` 中，就视为非法。

## 6. 推荐阅读顺序

1. 确认 `playerId`、`phase` 和 `decisionContext`。
2. 查看 `availableActions`，先确定真正可选的动作范围。
3. 用 `self.hand`、自己的副露和报听状态评估牌型。
4. 用 `opponents`、`discardsByPlayer` 和 `wallRemaining` 评估风险与剩余牌。
5. 从候选动作中原样输出最终选择。

## 7. 重要注意事项

- 同一次弃牌可能分别触发多名玩家的快照，因此这些快照的局面接近，但 `decisionId` 和 `playerId` 不同。
- 响应阶段如果玩家唯一可执行的动作是 `pass`，引擎会自动跳过，不生成快照；因此快照列表只记录存在真实选择的决策点。
- `discard_response.discard.card` 通常已经出现在出牌者的 `discardsByPlayer` 中，统计时不要重复加入。
- `discardsByPlayer` 是完整弃牌历史。被碰或杠的牌仍会保留在弃牌历史中，同时也出现在另一名玩家的副露区；两处可能表示同一张实体牌，不能直接相加统计剩余牌。
- 判断当前桌面副露应以 `pengArea`、`gangArea` 为准；分析玩家出牌行为应使用 `discardsByPlayer`。
- `snapshotVersion` 与外层 `schemaVersion` 用途不同。遇到不支持的更高版本时，应停止决策并报告版本不兼容。
- YAML 中的玩家编号键可能写成字符串，例如 `"0"`；含义仍是玩家 0。
- 快照只提供该玩家当时合法可见的信息，不包含对手暗牌、牌墙顺序或未来随机结果。

## 8. 本地自动保存

- 每局开始时，客户端在 `~/.majiang/session` 创建当前对局目录。
- 每次触发决策快照，都会自动在该目录生成一个独立 YAML 文件；面板中的手动导出功能仍然保留。
- Agent 完成决策后，还会生成同编号的 `rzmajiang-decision-{decisionId}-player-{playerId}.yaml` 伴随文件，记录建议、来源、理由及最终实际动作。格式见 [AGENT_DECISION_RECORD.md](./AGENT_DECISION_RECORD.md)。
- 新对局开始时，上一局的 `session` 会改名存档，并重新创建空的 `session`。
- 客户端启动新对局时会递归清除 `~/.majiang` 中修改时间超过 3 天的快照与 Agent 决策文件，并移除清空后的旧会话目录。
