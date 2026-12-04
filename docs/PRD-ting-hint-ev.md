# PRD · REQ-2026-1204-02：出牌阶段听牌提示——绿色主色 + 最优张金色标注

- 需求来源：老板 2026-12-04 口述；同日确认「都按默认」
- 版本：v1
- 承载 issue：父 issue（本文件路径即规格）
- 目标分支：`feat/REQ-2026-1204-02-ting-hint-ev`，从 `dev` 切出 → 验收通过后 squash 合入 `dev`
- 规则文档引用：`docs/SCORING_RULES_CONFIG.md`（牌型分口径）、`docs/GAME_RULES.md`（报听、听牌定义）

## 0. 工程摘要

### 0.1 REQ 清单

| REQ-ID | 一句话 | 优先级 | 依赖 |
|---|---|---|---|
| REQ-2026-1204-02-1 | 新增纯函数：对每个「打出后听牌」候选算出 `avgScore / totalRemaining / danger / ev` 与唯一 `bestKey` | P0 | — |
| REQ-2026-1204-02-2 | 所有听牌候选角标改绿色；`bestKey` 对应的一张标金（金色 + 形状差异），全手牌最多一张金 | P0 | -1 |
| REQ-2026-1204-02-3 | 听牌面板/听按钮强调色统一绿色；金色只出现在最优张 | P1 | -2 |
| REQ-2026-1204-02-4 | 金色只有一套：AI 推荐张不再独立标金，金色判定收敛到 `bestKey` | P1 | -2 |

### 0.2 数据契约（新增，读现有 `TingHint`）

```ts
// 纯函数模块（建议 Client/src/components/discardTingValue.ts，可改名，但必须纯函数、无 React 依赖）
export interface DiscardTingValue {
  key: string;          // cardKey(打出的牌)
  discard: Card;
  avgScore: number;     // 加权平均胡牌分，见 4.1
  totalRemaining: number;
  danger: number;       // 公开信息风险，∈[0,1]，见 4.1
  ev: number;           // 0.5*scoreNorm + 0.3*waitNorm - 0.2*riskNorm
}

export function rankDiscardTingCandidates(
  hints: ReadonlyMap<string, TingHint>,   // 保持手牌从左到右的插入顺序
  dangerOf: (card: Card) => number,       // 注入，便于单测固定风险
): { values: DiscardTingValue[]; bestKey: string | null }
```

- 不新增网络请求、不改服务端协议、不改 `TingHint` 既有字段语义。
- `bestKey` 为 `null` 当且仅当候选集为空。

### 0.3 角标状态机

| 当前态 | 条件 | 次态 | 说明 |
|---|---|---|---|
| 不显示 | 该张不在 `getDiscardTingHints` 结果中 | 不显示 | 现状不变 |
| 不显示 | `handInteractionMode === 'locked'` / 非自己出牌阶段 | 不显示 | 现状不变 |
| 绿色候选 | 在候选集中，且（`interactionMode === 'bao_ting'` 或 `key !== bestKey`） | 绿色候选 | 新样式 |
| 金色最优 | `interactionMode === 'normal'` 且 `canDiscard` 且 `key === bestKey` | 金色最优 | 全手牌唯一 |
| 任意 | 出牌/换局/手牌变化 | 按新状态重算 | 不复用旧 `bestKey` |

## 1. 背景与目标

现状（代码事实，`dev` 基线）：

- 出牌阶段「打这张会听牌」的候选，全部渲染为金色菱形角标 + 金色光晕：`Client/src/components/PlayerHand.tsx:176-192`、`Client/src/components/PlayerHand.module.css:100-118`。
- 另有一套独立金色「AI 推荐张」：`Client/src/components/PlayerHand.module.css:133`、`Client/src/components/GameTable.tsx:513`。
- 听牌面板 `TingWaitPanel` 为深绿底 + 金色数字；听按钮已为绿色：`Client/src/components/TingWaitPanel.module.css`、`Client/src/components/TingStatusHint.module.css`。
- 听口与剩余张数已由 `Client/src/components/tingHints.ts` 的 `getDiscardTingHints` 计算，含 `score`（基础牌型分）、`remaining`、`patterns`。
- 公开信息风险函数已存在且只依赖公开信息：`Agent/algorithm/guizhou-v3.ts:14 conservativeTileDanger`；Client 已有引用 Agent 算法的先例：`Client/src/agent/localAlgorithmDecision.ts:1`。

目标（可量化）：

1. 出牌阶段手牌上出现的强调色中，绿色候选角标数量 = 听牌候选数，金色角标数量恒 ≤ 1。
2. 金色角标对应的候选，其 `ev` 在当前候选集中严格最大（并列按 4.2 规则取一张）。
3. 单次重算（14 张满手牌、全部为听牌候选）中位数 ≤ 50ms（Node 基准，100 次）。

## 2. 用户与场景

- 玩家摸牌后，手牌上多张牌都「打出去就听牌」。玩家需要一眼看出：哪些是听牌候选（绿色），哪一张综合收益最高（金色）。
- 玩家不想读数字表格，也不希望所有候选都闪金色导致「金色＝最优」失效。

## 3. 范围

In Scope：

- 出牌阶段手牌候选角标配色与最优张标注。
- 新增期望收益纯函数及其单测。
- `TingWaitPanel` 强调色由金色改绿色。
- 金色判定收敛：AI 推荐张不再独立标金。

Out of Scope：

- 不听牌候选的向听提示、进张提示。
- 蒙特卡洛胜率模拟、对手暗手推断。
- 听口计算逻辑（`getTingCards` / `waitsForPlayer`）本身。
- 面板布局改版、动效重做、音效。
- 报听模式的候选选取交互。

## 4. 详细需求

### 4.1 REQ-2026-1204-02-1 期望收益纯函数（P0）

用户故事：作为玩家，我希望金色标在综合收益最高的那张牌上，而不是随便一张能听牌的牌。

输入：`getDiscardTingHints(hand, meldCount, visibleCards, scoreContext)` 的结果；候选集 `C = hints.keys()`，顺序 = 手牌从左到右首次出现顺序。

对每个候选 `c`：

1. 听口集合 `W(c) = hint.waits`；每项已有 `score = s_i`（基础牌型分，不含鸡、杠、胡法倍数）与 `remaining = r_i = max(0, 4 - 可见张数)`。
2. 加权平均胡牌分：

```
avgScore(c) = Σ(s_i × r_i) / Σ(r_i)     当 Σ(r_i) > 0
avgScore(c) = max(s_i)                   当 Σ(r_i) = 0
```

3. `totalRemaining(c) = Σ(r_i)`。
4. 风险：

```
danger(c) = conservativeTileDanger(snapshot(c), c)
```

- `snapshot(c)` 只用公开信息构造：打出 `c` 后的自己手牌、自己碰/杠、四家全部弃牌（优先 `publicDiscardRecords`）、对手碰/杠、对手 `isBaoTing`、`wallRemaining`。
- 必须复用 `Agent/algorithm/guizhou-v3.ts` 的 `conservativeTileDanger` 或其抽出的同源纯函数，禁止另写一套风险公式。
- 若无法构造完整快照，按缺失项为空处理，但不得改变函数签名与归一化口径。

5. 归一化（在当前候选集内 min-max）：

```
norm(x) = (x - min) / (max - min)   当 max - min > 1e-9
norm(x) = 0.5                       当 max - min ≤ 1e-9
```

6. 期望收益：

```
ev(c) = 0.5 × norm(avgScore) + 0.3 × norm(totalRemaining) - 0.2 × norm(danger)
```

行为规则：

- `ev` 权重为常量 `{ score: 0.5, waits: 0.3, risk: 0.2 }`，集中定义、可读不可散落。
- 所有计算必须确定性：同一输入重复调用结果逐位一致。
- 性能：在 `useMemo` 内同步完成，仅在 `hand / visibleCards / scoreContext / handInteractionMode` 变化时重算。

输出与副作用：无副作用；仅返回 `values` 与 `bestKey`。

### 4.2 REQ-2026-1204-02-2 绿色候选 + 唯一金色最优张（P0）

用户故事：作为玩家，我希望默认提示是绿色，只有最值得打的那张是金色。

行为规则：

- 候选角标（`data-ting-marker="glow"`）一律保留，`data-best="true"` 仅出现在 `bestKey` 那张，其余 `data-best="false"`。
- 金色判定：`interactionMode === 'normal' && canDiscard && key === bestKey`。
- 并列：`|ev(a) - ev(b)| < 1e-9` 视为并列，取手牌数组索引最小的一张；其余候选保持绿色。
- 报听模式（`interactionMode === 'bao_ting'`）：候选全部绿色，`data-best` 恒为 `false`。
- 金色一套：`bestKey` 那张同时满足「金色角标 + 金色描边/抬升」，不得叠加第二种金色标识。

样式令牌（必须用 CSS 变量集中定义，测试按令牌断言）：

| 令牌 | 值 | 用途 |
|---|---|---|
| `--ting-green-1` | `#e6fff0` | 绿色渐变高光 |
| `--ting-green-2` | `#8ff0b4` | 绿色渐变中段 |
| `--ting-green-3` | `#2f9e63` | 绿色渐变暗段 |
| `--ting-green-4` | `#b8f5cf` | 绿色描边 |
| `--ting-green-glow` | `rgba(92,255,137,.95)` | 绿色光晕强 |
| `--ting-green-glow-soft` | `rgba(92,255,137,.55)` | 绿色光晕弱 |
| `--ting-gold-1` | `#fff1cd` | 金色渐变高光（沿用现值） |
| `--ting-gold-2` | `#e6c887` | 金色渐变中段（沿用现值） |
| `--ting-gold-3` | `#b58b49` | 金色渐变暗段（沿用现值） |
| `--ting-gold-4` | `#e9cc91` | 金色渐变尾段（沿用现值） |
| `--ting-gold-glow` | `rgba(244,205,116,.95)` | 金色光晕（沿用现值） |

形状差异（兼顾色弱，不得只靠颜色）：

- 绿色候选：现有菱形，宽度/高度基准值 28×24（viewBox）。
- 金色最优：同一菱形放大到 1.15 倍，并在外层增加 1.5px 金色描边环（环形元素独立于菱形，`data-best-ring="true"`）。
- 允许微调，但金色与绿色的尺寸比必须 ≥ 1.1，且金色存在绿色没有的外环元素。

### 4.3 REQ-2026-1204-02-3 听牌面板强调色转绿（P1）

- `TingWaitPanel.module.css` 中所有金色强调（`.waitNumber` 的 `#e8d09c`、`.scores .total` 的 `#edd49e`、`.tags` 的 `#d7c395` 及金色边框/底色）改为绿色系：文字 `#a9f0c4`，标签文字 `#a9e8c2`，标签边框 `#7fd8a430`，面板边框 `#7fd8a460`。
- 面板内不得出现金色（金色只属于最优张）。
- 布局、字号、层级、滚动行为不变。

### 4.4 REQ-2026-1204-02-4 金色判定收敛（P1）

- 删除「AI 推荐张」独立金色样式路径（`PlayerHand.module.css:133` 的 `.recommended` 金色边框/光晕），改为：当 AI 推荐张等于 `bestKey` 时，由最优张样式统一承担金色；不等于时，该张不显示金色。
- 「提示」按钮与 AI 气泡文案不变。
- 不改变 `recommendedAction` 的选取逻辑，仅改变其手牌上的视觉表现。

## 5. 异常与边界

| 场景 | 期望行为 |
|---|---|
| 候选集为空 | `bestKey = null`，无金色；候选角标不显示 |
| 只有 1 个候选 | 归一化三量均取 0.5，该张为金色 |
| 多候选 EV 并列 | 取手牌索引最小的一张金色，其余绿色 |
| 所有听口剩余张数均为 0 | `avgScore = max(s_i)`、`totalRemaining = 0`；仍参与排序，不崩溃 |
| `danger` 全相等 | 风险维度对排序无贡献，不产生 NaN |
| 报听模式 | 候选全绿，无金色 |
| 托管 / 观战 / 非自己回合 | 不渲染角标，不计算 `bestKey` 之外的可见变化 |
| 出牌后 | 该张角标立即消失，`bestKey` 按新候选集重算 |
| 断线重连/快照回放 | 同一快照得到同一 `bestKey`（确定性） |
| 联机模式 | 风险只用公开信息，不得读取服务端未下发数据 |

## 6. 验收标准（Given / When / Then）

| TC-ID | REQ | Given | When | Then |
|---|---|---|---|---|
| TC-TINGEV-01 | -1 | 固定快照 A：3 个候选，规则 `DEFAULT_SCORING_RULES`+`DEFAULT_CHICKEN_RULES` | 调用 `rankDiscardTingCandidates` | 每个候选的 `avgScore/totalRemaining/danger/ev` 与 fixture 写死值误差 ≤ 1e-6；`bestKey` 与期望一致 |
| TC-TINGEV-02 | -1 | 固定快照 B：仅 1 个候选 | 同上 | `bestKey` = 该张，`ev` = 0.3 ± 1e-6 |
| TC-TINGEV-03 | -1 | 构造两候选 `ev` 差 < 1e-9 | 同上 | `bestKey` = 手牌索引较小者，金色数量 1 |
| TC-TINGEV-04 | -1 | 两候选 `avgScore`、`totalRemaining` 相同，`danger` 不同 | 同上 | `danger` 小者 `bestKey` |
| TC-TINGEV-05 | -1 | 空候选集 | 同上 | `bestKey === null` |
| TC-TINGEV-06 | -1 | 14 张满手牌、全部为听牌候选 | 100 次中位数计时 | ≤ 50ms |
| TC-TINGEV-07 | -2 | 3 个候选、`bestKey` 非空 | 渲染 PlayerHand | 3 个角标 `data-best` 分别为 true/false；true 元素数量 = 1 |
| TC-TINGEV-08 | -2 | 同上 | 读计算样式 | 普通角标渐变采样为 `--ting-green-*`；最优为 `--ting-gold-*`；光晕颜色对应令牌 |
| TC-TINGEV-09 | -2 | 同上 | 量取角标盒模型 | 金色尺寸 ≥ 绿色 × 1.1，且存在 `data-best-ring="true"` 元素 |
| TC-TINGEV-10 | -2 | `interactionMode = 'bao_ting'` | 渲染 | 全部 `data-best="false"`，无金色 |
| TC-TINGEV-11 | -2 | 金色张被打出 | 触发重算 | 原金色角标随该张消失，新 `bestKey` 唯一 |
| TC-TINGEV-12 | -3 | 打开听牌面板 | 读计算样式 | `.waitNumber`、`.tags`、`.total` 颜色命中绿色令牌，无金色 |
| TC-TINGEV-13 | -4 | AI 推荐张不在候选集 | 点「提示」 | 该张无金色边框/光晕 |
| TC-TINGEV-14 | -4 | AI 推荐张 = `bestKey` | 点「提示」 | 该张金色样式唯一，无叠加类名 |

判定阈值：数值断言 ±1e-6；DOM 断言按属性/数量精确匹配；样式断言按 CSS 令牌变量名匹配。

测试数据要求（开发交付必须附）：

- 至少 3 份固定 fixture：多候选含风险差异、单候选、并列，写在测试文件中，不得运行时随机。
- fixture 必须写死期望数值（不得调用被测函数生成期望值），并注明可见牌、副露、`wallRemaining`、规则版本。
- 提供一条可执行命令，测试 Agent 可直接复跑。

## 7. 优先级与理由

- P0：REQ-1（无它则「最优张」无法判定）、REQ-2（老板主诉：绿色 + 一张金）。
- P1：REQ-3、REQ-4（配色一致性与金色语义收敛；不影响主流程可用，但与主诉同批交付更完整）。

## 8. 待确认项

无。老板 2026-12-04 回复「都按默认」，4 项默认全部生效：加权平均分、金色合并为一套、并列取手牌最左一张、沿用现有绿色体系并加形状差异。

## 9. 追溯矩阵

| REQ-ID | 验收项 | 测试用例 | 文档/代码来源 |
|---|---|---|---|
| -1 | TC-01~06 | `discardTingValue.test.ts` | 本文件 4.1；`Client/src/components/tingHints.ts:63-133`；`Agent/algorithm/guizhou-v3.ts:14` |
| -2 | TC-07~11 | `PlayerHand.test.tsx`、浏览器验收 | 本文件 4.2；`Client/src/components/PlayerHand.tsx:176-192`；`PlayerHand.module.css:100-118` |
| -3 | TC-12 | `TingWaitPanel.test.tsx` / 浏览器验收 | 本文件 4.3；`Client/src/components/TingWaitPanel.module.css` |
| -4 | TC-13~14 | `PlayerHand.test.tsx`、浏览器验收 | 本文件 4.4；`Client/src/components/GameTable.tsx:513`；`PlayerHand.module.css:133` |
