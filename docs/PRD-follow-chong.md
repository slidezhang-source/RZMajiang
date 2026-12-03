# PRD：跟冲（Follow-Chong）

> 需求编号：REQ-2026-1202-01 ~ -04 ｜ 状态：规格中 ｜ 负责人：产品经理 Agent ｜ 日期：2026-12-02
> 关联文档：`RULES.md` §4、`docs/GAME_RULES.md` §6、`docs/SCORING_RULES_CONFIG.md`、`Engine/config/chicken.ts`、`Engine/core/rules.ts`、`Engine/engine.ts`

## 0. 工程摘要

### 0.1 REQ 清单

| REQ-ID | 一句话 | 优先级 | 依赖 |
|---|---|---|---|
| REQ-2026-1202-01 | 引擎按「全局首张 ∪ 个人首张（非碰后/杠后）」判定冲锋鸡并计分 | P0 | 现有 `chickenRules.enabled.chongFengJi` |
| REQ-2026-1202-02 | 新增「跟冲」独立开关与规则编辑器入口，默认关闭 | P0 | REQ-01 |
| REQ-2026-1202-03 | 跟冲复用「冲锋鸡」牌桌特效与结算标记 | P1 | REQ-01 |
| REQ-2026-1202-04 | AI 提示词与决策说明纳入跟冲；同步规则文档 | P2 | REQ-01 |

### 0.2 单玩家「跟冲资格」状态机

跟冲资格是**每名玩家本局一次**的判定，由该玩家的**第一条弃牌记录**消耗。

| 当前状态 | 事件 | 条件 | 下一状态 | 该弃牌记冲锋鸡 |
|---|---|---|---|---|
| 待判定 | 玩家第一次弃牌 | 碰后/杠后被追弃牌 | 已判定 | 否 |
| 待判定 | 玩家第一次弃牌 | 自然出牌 ∧ 非当前常鸡 | 已判定 | 否 |
| 待判定 | 玩家第一次弃牌 | 自然出牌 ∧ 常鸡 ∧ 被碰/杠认领 | 已判定 | 否（走责任鸡原逻辑） |
| 待判定 | 玩家第一次弃牌 | 自然出牌 ∧ 常鸡 ∧ 未被认领 | 已判定 | 是 |
| 已判定 | 任意弃牌 | — | 已判定 | 否 |

### 0.3 数据契约

**新增配置字段**（`ChickenRules.enabled`，`Engine/config/chicken.ts`）：

| 字段 | 类型 | 默认 | 语义 |
|---|---|---|---|
| `enabled.followChong` | boolean | `false` | 跟冲总开关。为 `false` 时行为与改动前完全一致 |

**新增弃牌字段**（`DiscardRecord`，`Engine/types/game.ts`）：

| 字段 | 类型 | 默认 | 语义 |
|---|---|---|---|
| `afterMeld` | `boolean`（可选） | `false` | 该弃牌是否为「碰后/杠后被迫出牌」。`true` 时失去跟冲资格 |

**复用的既有契约**（不改动）：

- `DiscardRecord.playerId` / `card` / `claimedBy` / `claimType` / `huClaimedBy`。
- `TableState.discardRecords`：全桌按时间顺序的弃牌记录。
- `scoringRules.ji.changJiScore`、`scoringRules.ji.chongFengJiMultiplier`、`scoringRules.ji.jinJiMultiplier`。
- `chickenRules.changJiCards`（默认 `[一条, 八筒]`）。

**术语（全项目唯一写法）**：

- **常鸡**：`chickenRules.changJiCards` 中的牌，默认一条（幺鸡）、八筒。
- **全局首张**：某一常鸡牌名在全桌第一次被弃出的记录。
- **个人首张**：某玩家本局第一条弃牌记录。
- **自然出牌**：非碰后、非杠后被迫的弃牌（`afterMeld === false`）。
- **跟冲**：个人首张为常鸡、自然出牌、且未被碰/杠认领时，该弃牌按冲锋鸡结算。
- **冲锋鸡**：满足「全局首张」或「跟冲」任一条件、且未被碰/杠认领的常鸡弃牌。

## 1. 背景与目标

现有冲锋鸡按「牌名」计：每种常鸡全桌只取第一张弃牌（`RULES.md` §4）。跟冲把触发单位扩展到「每名玩家」，让更多玩家在自己的首张常鸡上获得冲锋鸡收益，增加对抗与读牌乐趣。

量化目标：

1. 跟冲开启后，判定可逐张复现，不依赖随机或人工判读。
2. 跟冲关闭时，全部现有冲锋鸡/责任鸡行为零变化（回归通过）。
3. 单次跟冲的计分与现有冲锋鸡完全同口径：`常鸡分 × 冲锋鸡倍率`，金鸡重叠时再乘金鸡倍率。

## 2. 用户与场景

- 玩家 A 首张打出幺鸡，拿到冲锋鸡；玩家 B 紧接着首张也打出幺鸡，因跟冲同样拿到一个冲锋鸡。
- 玩家 C 首张打出一万（非鸡），此后即使再打常鸡也不再算跟冲——跟冲机会已在首张用掉。
- 玩家 D 首张打出八筒，拿到八筒的冲锋鸡。
- 玩家 B 若在首张出牌前先碰了一手牌，则 B 碰后打出的第一张不算跟冲。

## 3. 范围

**In Scope**

- 引擎判定与计分（含 `afterMeld` 记录、去重、金鸡重叠）。
- 规则开关与规则编辑器入口、导入导出兼容。
- 牌桌特效与结算展示复用冲锋鸡。
- AI 提示词、规则文档同步。

**Out of Scope**

- 新增专用「跟冲」特效素材或结算印章样式。
- 新增独立分值/倍率配置项（复用冲锋鸡倍率）。
- 改造责任鸡规则（跟冲不引入新的「责任」关系）。
- 改变「全局首张」原有冲锋鸡判定。

## 4. 详细需求

### REQ-2026-1202-01 引擎判定与计分（P0）

**用户故事**：作为玩家，我在自己的第一张常鸡出牌上获得冲锋鸡，且不会与全局首张重复计分。

**输入契约**：

- 读取 `chickenRules.enabled.followChong`（缺失按 `false`）。
- 读取 `TableState.discardRecords` 的顺序、`playerId`、`card`、`claimedBy`、`afterMeld`。

**行为规则（判定式）**——对一条弃牌记录 `R`（玩家 `P`、牌 `T`）：

```
记冲锋鸡(R) ⇔ T ∈ 常鸡
           ∧ R.claimedBy === undefined
           ∧ ( R 是该牌名全桌第一条弃牌记录
               ∨ ( R 是 P 的第一条弃牌记录
                   ∧ R.afterMeld !== true
                   ∧ enabled.followChong === true ) )
```

- 两条分支取**并集**，按「弃牌记录」去重：同一张牌同时命中两条，只记 **1 次**冲锋鸡。
- 跟冲分支仅在 `enabled.changJi && enabled.chongFengJi && enabled.followChong` 全为真时生效。
- 全局首张分支维持现状：仅 `enabled.changJi && enabled.chongFengJi`。
- 计分：该弃牌的常鸡基础分已在鸡分统计中计过一次，冲锋鸡只补差额：
  `基础分 = 常鸡分 × (该牌是否金鸡 ? 金鸡倍率 : 1)`；`冲锋鸡补额 = 基础分 × (冲锋鸡倍率 − 1)`；该牌最终贡献 `基础分 × 冲锋鸡倍率`。
- 冲锋鸡收益归**弃牌者**。

**`afterMeld` 置位规则**（`Engine/engine.ts` 写入 `discardRecords` 时）：

| 弃牌场景 | `afterMeld` |
|---|---|
| 摸牌后正常出牌、庄家开局首出、报听首出 | `false` |
| 碰后被迫出牌 | `true` |
| 明杠/暗杠/补杠后的补摸出牌 | `true` |

> 杠后可由现有 `gangReplacementPlayer === playerId`（与 `lastDiscardIsGangShangPao` 同源）判定；碰后需在碰分支调用 `doDiscardPhase(pengId)` 前记录「本次为碰后出牌」。

**状态迁移**：见 §0.2。判定在结算时由 `discardRecords` 静态推导，不需要新增运行时状态机。

**输出与副作用**：

- 该玩家鸡分增加上述补额。
- 触发一次 `chong_feng_ji` 事件用于牌桌特效；同一弃牌只触发一次。

**依赖**：`chickenRules.enabled.changJi`、`enabled.chongFengJi`。

**受影响位置（供开发参考，不限定实现）**：`Engine/core/rules.ts` 的 `calcOwnedJiScore`（冲锋鸡区段）、`Engine/engine.ts` 的弃牌写入与 `resolveResponse` 碰分支、`Engine/types/game.ts` 的 `DiscardRecord`、`Engine/config/chicken.ts`。

### REQ-2026-1202-02 跟冲开关与规则编辑器（P0）

**用户故事**：作为房主，我能在「捉鸡规则」里单独开关跟冲。

**输入契约**：

- 规则编辑数据新增 `chickenRules.enabled.followChong: boolean`，默认 `false`。
- 导入旧规则（无该字段）时按 `false` 处理，不报错、不静默开启。

**行为规则**：

- 「捉鸡规则」组新增一项开关：标签 `跟冲`，副说明「每名玩家第一次打出的常鸡（未被碰杠、且非碰后/杠后）也算一次冲锋鸡」。
- 该开关独立于「冲锋鸡 / 责任鸡」开关；但实际生效依赖常鸡与冲锋鸡开关同时开启。
- 导出规则时写出 `followChong` 字段。

**输出与副作用**：开关状态参与引擎计分；关闭时不触发任何跟冲判定与特效。

**依赖**：REQ-01。

### REQ-2026-1202-03 特效与结算展示复用冲锋鸡（P1）

**用户故事**：作为玩家，跟冲成立时看到的反馈与冲锋鸡一致。

**行为规则**：

- 牌桌特效复用现有 `chong_feng_ji` 特效与 `ChickenCeremony` 冲锋鸡样式，不新增素材。
- 结算界面将该弃牌计入「冲锋鸡」展示（现有 `isChongFengJi` 标记），不新增「跟冲」文案或印章。

**依赖**：REQ-01。

### REQ-2026-1202-04 AI 提示词与文档同步（P2）

**行为规则**：

- `Agent/prompt.ts` 的规则说明补充跟冲定义；AI 评估冲锋鸡收益时在 `followChong` 开启下纳入「个人首张常鸡」机会。
- 同步更新 `RULES.md` §4、`docs/GAME_RULES.md` §6、`docs/SCORING_RULES_CONFIG.md`，写明跟冲开关、判定式与「碰/杠后不算跟冲」。

**依赖**：REQ-01。

## 5. 异常与边界

| 编号 | 场景 | 期望 |
|---|---|---|
| E1 | 玩家首张为非常鸡（如一万） | 跟冲机会作废；之后打的常鸡不按跟冲，但仍可能按全局首张记冲锋鸡 |
| E2 | 玩家首张常鸡被碰/明杠认领 | 不记跟冲；若为全局首张，按现有责任鸡逻辑结算，归碰杠者 |
| E3 | 玩家在首张出牌前先碰，之后打出首张常鸡 | `afterMeld=true`，不记跟冲；若该牌仍是全局首张且未被认领，仍记冲锋鸡（全局分支） |
| E4 | 玩家杠（明/暗/补）后补摸打出首张常鸡 | `afterMeld=true`，不记跟冲；全局首张分支照旧 |
| E5 | 首张常鸡被胡（点炮） | 与现有冲锋鸡同口径：以 `claimedBy === undefined` 为准；引擎写入 `claimedBy` 视为被认领 |
| E6 | 「常鸡」或「冲锋鸡」开关关闭 | 跟冲不生效 |
| E7 | 跟冲开关关闭 | 行为与改动前完全一致 |
| E8 | 首张常鸡同时为金鸡 | 基础分取金鸡分，再乘冲锋鸡倍率（与现有金鸡+冲锋鸡口径一致） |
| E9 | 同一弃牌同时是全局首张与个人首张 | 只记 1 次冲锋鸡、只触发 1 次特效 |
| E10 | 荒庄/流局 | 流局不结鸡分，跟冲不结算（沿用现有） |
| E11 | 烧鸡（被抢杠/杠上炮点炮者） | 该玩家鸡分归 0，跟冲一并失效（沿用现有） |

## 6. 验收标准

> 测试统一使用一份显式声明的计分配置；下例以默认 `Engine/config/scoring-rules.json5` 为准：`changJiScore = 2`、`chongFengJiMultiplier = 2`、`jinJiMultiplier = 3`，常鸡 = 一条、八筒。单个非金鸡冲锋鸡的最终贡献 = `2 × 2 = 4` 分。

| 编号 | Given | When | Then（判定阈值） |
|---|---|---|---|
| AC-01 | 四家无碰杠，按 A→B→C→D→A 出牌 | A 打幺鸡、B 打幺鸡、C 打一万、D 打八筒、A 打八筒 | A/B/D 各记 1 个冲锋鸡；C 记 0；A 第 5 手不记 |
| AC-02 | 同上 | 统计冲锋鸡数量 | 幺鸡共 2 个（A 全局首张 + B 跟冲），八筒 1 个（D），合计 3 个 |
| AC-03 | A 首张幺鸡被 C 碰 | 结算 | A 不记冲锋鸡；幺鸡为全局首张，按责任鸡归 C；随后 B 首张幺鸡记跟冲 |
| AC-04 | A 首张一万、第二张幺鸡（全局首张） | 结算 | A 的幺鸡记冲锋鸡（全局分支），不算跟冲；A 跟冲资格已作废 |
| AC-05 | B 先碰，后在首张出牌打出幺鸡且幺鸡为全局首张 | 结算 | B 的幺鸡不记跟冲；因全局首张记冲锋鸡（全局分支） |
| AC-06 | B 先碰，A 早已打过幺鸡，B 碰后首出幺鸡 | 结算 | B 不记任何冲锋鸡（非全局首张且非跟冲） |
| AC-07 | B 暗杠后补摸打出八筒（八筒全场首张） | 结算 | B 不记跟冲；全局首张分支记冲锋鸡 |
| AC-08 | 个人首张幺鸡恰为金鸡 | 结算 | 该牌贡献 `2 × 3 × 2 = 12` 分（基础金鸡 6 × 冲锋倍率 2） |
| AC-09 | `followChong = false` | 重跑现有冲锋鸡用例 | 结果与改动前逐条一致 |
| AC-10 | 关闭 `chongFengJi` 或 `changJi` 后开 `followChong` | 出牌 | 不产生任何跟冲判定 |
| AC-11 | 旧规则文件缺 `followChong` | 导入 | 按 `false` 处理，无报错 |
| AC-12 | 跟冲成立 | 牌桌 | 播放现有冲锋鸡特效；结算显示为冲锋鸡 |

**验证方式**：开发交付须附机器可判定的牌局快照（初始手牌、随机种子、出牌序列、期望每名玩家冲锋鸡数量与鸡分）、可执行命令；测试 Agent 用同一快照逐条比对。

## 7. 优先级

- **P0**：REQ-01、REQ-02——规则不生效或无法开关即不可交付。
- **P1**：REQ-03——复用样式，缺失影响体验但不影响计分正确性。
- **P2**：REQ-04——AI 与文档，影响长期一致性与可维护性。

## 8. 待确认项

| 项 | 负责人 | 截止 | 默认处理 |
|---|---|---|---|
| 「被胡」是否等同被碰走 | 老板 | 开发启动前 | 按现有 `claimedBy` 口径，不另设规则（E5） |
| 是否需要独立的「跟冲」结算文案 | 老板 | 开发启动前 | 否，复用冲锋鸡（REQ-03） |

## 9. 追溯矩阵

| REQ-ID | 验收项 | 建议测试用例 | 文档来源 |
|---|---|---|---|
| REQ-2026-1202-01 | AC-01~AC-10 | TC-FC-01 ~ TC-FC-10 | `RULES.md` §4；`Engine/core/rules.ts` `calcOwnedJiScore` |
| REQ-2026-1202-02 | AC-09、AC-11 | TC-FC-09、TC-FC-11 | `docs/SCORING_RULES_CONFIG.md`；`Engine/config/chicken.ts` |
| REQ-2026-1202-03 | AC-12 | TC-FC-12 | `Client/src/components/ChickenCeremony.tsx`；`SettlementModal.tsx` |
| REQ-2026-1202-04 | 文档与提示词一致性 | 人工核对 | `Agent/prompt.ts`；`docs/GAME_RULES.md` §6 |

---

### 附：判定伪代码（供开发对照，不限定实现）

```
function isChongFengJi(record, playerId, records, rules):
  if not (rules.enabled.changJi and rules.enabled.chongFengJi): return false
  if record.card not in rules.changJiCards: return false
  if record.claimedBy != undefined: return false

  isGlobalFirst = (first record of this tile name in records) == record
  if isGlobalFirst: return true

  if rules.enabled.followChong:
    isPersonalFirst = (first record with playerId == record.playerId) == record
    if isPersonalFirst and record.afterMeld != true: return true

  return false

// 计分：每条命中的弃牌记录只补一次
// base = changJiScore * (isGolden ? jinJiMultiplier : 1)
// total += base * (chongFengJiMultiplier - 1)
```
