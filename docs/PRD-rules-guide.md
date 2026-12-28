# PRD-RULES：应用内规则速查

> 需求方：老板（Slide Zhang）｜规格：产品经理 Agent｜版本：v3.2（2026-11-30）
> 状态：v3.2 按验收反馈修订规则速查外壳与排布，内容沿用 v3.1。
> 本文是唯一规格来源；与代码注释或旧文档冲突时以本文为准，冲突处报产品经理裁决。
> 规则口径来源：`docs/GAME_RULES.md`（经 `git show HEAD:docs/GAME_RULES.md` 核对）与引擎实现 `Engine/core/rules.ts`、`Engine/core/settlement.ts`、`Engine/config/*`。

**v3.2 修订（2026-11-30）**

与结算面板共享外壳样式，采用居中模态与纵向单列，示例牌面单行缩放。AC2、AC8 更新，AC9 补充结算回归，新增 AC11。

**v3.1 修订（2026-11-30，开发回执引发的口径修正）**

| # | 问题 | 修正 |
|---|---|---|
| 1 | `dev` 上 `DEFAULT_GAME_RULES` 已默认开启海底（`seaBottom: {multiplier:2, mustWin:false}`），`DEFAULT_RULE_PRESET` 显式传入该配置，故默认可见 28 条而非 27 | AC6 改为默认 28（5/11/5/7）、关闭海底 27（5/11/5/6）；不改默认规则值 |
| 2 | 附录 A 部分示例只有 1–3 张（碰 3、常鸡 2、海底三张牌背），与契约「4–14 张」冲突 | 契约与正文统一为 **1–14 张**；牌型类仍要求完整成牌 14 张 |
| 3 | 报听胡、报听、流局的 13 张示例同时听 2 条与 5 条；报听胡用 13 张无法通过 `isValidHu14` | 听牌类示例的 2–4 条改为 2–4 筒，单听 5 条；报听胡补一张 5 条成 14 张 |
| 4 | 「摸打」摘要「手里多一张时不能直接出牌」与规则相反 | 改为「手牌十三张时先摸一张；手里多一张时先打出一张」；附录 B 不动 |
| 5 | 通行证示例只有三张 6 万，看不出杠 | 补第四张 6 万并描边 |

**v3 相对 v2 的变更（老板 2026-11-30 裁定，覆盖 v2 对应默认值）**

| # | 变更 | 影响 |
|---|---|---|
| 1 | **联机透传计分**：服务端经 `RoomStateView` 下发实际使用的 `scoringRules`/`chickenRules`，面板不再假设默认值 | REQ-RULES-5 重写；新增 `Server/protocol.ts`、`Server/GameRoom.ts`、`Server/GameSession.ts` 改动；AC5 改写 |
| 2 | **简略/详细要记忆**（默认简略） | REQ-RULES-7 改写；AC7 改写；新增 localStorage 键 |
| 3 | **不许编辑规则** | 新增 REQ-RULES-9 与 AC10；Out of Scope 收紧 |

**v2 相对 v1 的变更**

| # | 变更 | 影响 |
|---|---|---|
| 1 | 未启用的规则**不再展示**（取消 v1 的「未启用态」） | 新增 REQ-RULES-6 可见性过滤；AC3 条目数改为随规则变化 |
| 2 | 示例牌**静态写死**，单测验证一次后不再运行时计算 | REQ-RULES-4 改写；面板组件禁止调用引擎判定 |
| 3 | 分组 tab 一屏一个主题 | REQ-RULES-2 补充；默认分组「牌型」 |
| 4 | 面板新增**简略 / 详细**切换 | 新增 REQ-RULES-7 与附录 B（细则文案） |

## 0. 工程摘要

### 0.1 REQ 清单

| REQ-ID | 一句话 | 优先级 | 依赖 |
|---|---|---|---|
| REQ-RULES-1 | 首页与牌桌右上角工具栏各一个入口，打开同一个只读规则面板 | P0 | 无 |
| REQ-RULES-2 | 与结算面板同源的居中模态、分组 tab、单列条目、键盘切换与回焦 | P0 | -1 |
| REQ-RULES-3 | 内容清单 30 条（附录 A），标题/一句话/示例说明全部照抄 | P0 | -2 |
| REQ-RULES-4 | 牌面示例静态写死，单测一次性验合法；运行时不做牌型判定 | P0 | -3 |
| REQ-RULES-5 | 分值取自实际生效规则：联机由服务端经协议透传，单机读当前配置；简要计分模式显示「N 阶 · M 分」 | P0 | -3 |
| REQ-RULES-6 | 未启用的规则整条不展示；分组无可见条目时该 tab 不显示 | P0 | -3 |
| REQ-RULES-7 | 简略 / 详细切换：默认简略，选择记入 localStorage，详细追加附录 B 细则 | P0 | -3 |
| REQ-RULES-8 | 响应式与可访问性：三档视口居中、无横向滚动，牌图单行且保持宽高比 | P0 | -2 |
| REQ-RULES-9 | 面板纯只读：无任何编辑控件、不写规则数据、不提供跳转 | P0 | -3 |

### 0.2 状态机

面板状态 = `open` × `group` × `density`。

| # | 前置 | 触发 | 之后 | 备注 |
|---|---|---|---|---|
| 1 | 关闭 | 点首页「规则速查」/ 牌桌「规则」 | 打开，group=牌型，density=读取记忆（缺省简略） | 焦点进入面板标题 |
| 2 | 打开（group g） | 点/键盘选 group h | 打开（group h，density 不变） | 滚动回顶部 |
| 3 | 打开 | 点「简略 / 详细」 | density 切换并写入 localStorage | 保持 group，滚动回顶部 |
| 4 | 打开 | Esc / 点遮罩 / 点关闭 | 关闭 | 焦点回到触发按钮 |
| 5 | 打开 | 规则配置变更 | 不实时刷新 | 关闭后重开即按最新配置过滤 |

面板不写任何存储、不发任何请求、不做牌型计算；不存在加载态与错误态。

### 0.3 数据契约

新增 `Client/src/rules/ruleGuide.ts`：

```ts
type RuleGuideGroupId = 'basic' | 'pattern' | 'chicken' | 'special';

type VisibleWhen =
  | 'diLong' | 'seaBottom' | 'openingExchange'
  | 'chicken.changJi' | 'chicken.fanPaiJi' | 'chicken.jinJi' | 'chicken.chongFengJi';

interface RuleGuideEntry {
  id: string;              // 稳定 ID，如 'pattern.da_dui_zi'，全表唯一
  group: RuleGuideGroupId;
  title: string;           // 主名，≤ 6 字符，与全站术语表一致
  summary: string;         // 一句话，≤ 40 字符（含标点）
  example: {               // 静态常量，写死在源码里
    tiles: Card[];         // 1–14 张，同一牌面 ≤ 4 张
    highlight?: Card[];    // 描边牌，必须是 tiles 子集
    caption: string;       // ≤ 20 字符（含标点）
  };
  score?: {
    kind: 'pattern' | 'patternTier' | 'ji' | 'jiMultiplier' | 'huMultiplier' | 'gang' | 'seaBottom' | 'none';
    key: string;
  };
  details: string[];       // 详细模式细则，1–4 条，每条 ≤ 30 字符
  visibleWhen?: VisibleWhen; // 缺省 = 始终可见
}

type RuleContext = {
  scoringRules: ScoringRules;
  chickenRules: ChickenRules;
  gameRules: GameRules;
  openingExchange: OpeningExchangeRules | null;
};

export function isEntryVisible(entry: RuleGuideEntry, rules: RuleContext): boolean;

// REQ-7：面板唯一的存储键
export const RULE_GUIDE_DENSITY_KEY = 'rz-mahjong-rule-guide-density'; // 'brief' | 'detail'
```

`Card` 沿用 `Engine/types/card.ts`：`suit ∈ 'wan' | 'tiao' | 'tong'`，`rank ∈ 1..9`。

### 0.4 影响文件

| 文件 | 改动 |
|---|---|
| `Client/src/rules/ruleGuide.ts` | 新增：30 条内容（附录 A）+ 细则（附录 B）+ 可见性 |
| `Client/src/components/RulesGuidePanel.tsx` / `.module.css` | 面板、分组 tab、简略/详细切换；v3.2 采用共享外壳与单列条目 |
| `Client/src/components/dialogShell.module.css` / `SettlementModal` | 从结算面板提取共享外壳、标题与遮罩样式，结算面板引用同一份样式 |
| `Client/src/components/GameStartPanel.tsx:93-99` | 「规则编辑」旁新增「规则速查」 |
| `Client/src/components/GameTable.tsx:50,115,330-357` | `TablePopup` 增加 `'guide'`、`isPopover` 纳入、工具栏新增「规则」 |
| `Client/src/rules/ruleGuide.test.ts` | 新增：字数、牌面合法、可见性、文案一致性 |
| `Client/src/components/RulesGuidePanel.test.tsx` | 新增：结构、切换、键盘、关闭回焦、只读约束 |
| `Server/protocol.ts` | `RoomStateView` 增加 `scoringRules`、`chickenRules` |
| `Server/GameRoom.ts` | 持有计分配置（单一来源），同时传给 `GameSession` 与 `broadcastRoomState` |
| `Server/GameSession.ts` | 只读暴露当前引擎使用的计分配置 |
| `Client/src/online/OnlineGameClient.ts`、`Client/src/hooks/useOnlineGame.ts` | 类型与状态透传 |
| `Server/server.test.ts` 或 `Server/GameRoom.test.ts` | 房间状态含计分字段的用例 |

## 1. 背景与目标

贵州捉鸡的地方规则密度高：11 种牌型、5 种鸡、7 类特殊与结算口径，还有「通行证」「报听锁手」这类只影响能否胡的资格规则。应用内目前没有任何规则说明：开局页只有「单机开始 / 种子 / 联机对战 / 规则编辑」（`GameStartPanel.tsx:88-99`），规则只以「编辑项」形态存在。

目标（量化）：

1. 任一界面位置打开规则速查 ≤ 2 次点击（首页 1 次、牌桌 1 次）。
2. 简略模式单条信息固定：标题 ≤ 6 字符、一句话 ≤ 40 字符、示例说明 ≤ 20 字符，读一条 ≤ 5 秒。
3. 牌型条目 100% 带牌面示例；示例牌由单测一次性验合法，运行时零计算。
4. 面板只展示当前规则真正生效的条目：默认预设下可见 28 条，不多显示一条不存在的规则。
5. 不改任何规则数据；面板只写一个密度键（REQ-7），不加新请求（联机分值随既有房间状态下发）。

## 2. 用户与场景

- **第一次玩的小白**：开局页点「规则速查」→ 默认停在「牌型」，看图认识大对子、七对。
- **打到一半看不懂结算**：结算里出现「通行证 / 素瓜豆 / 责任鸡」，回牌桌点「规则」→ 切对应分组，一句话看懂。
- **讲规则给朋友**：手机递过去，简略模式一屏一个主题，不刷屏；需要细节的人自己切「详细」。
- **自定义规则的老玩家**：把地龙、海底、换牌关掉后，面板里也不再出现这些条目，不会拿不存在的规则误导人。

## 3. 范围

**In Scope**

- 只读规则面板，两个入口（首页、牌桌右上角工具栏）。
- 4 个分组、30 条内容（附录 A），按当前规则过滤后展示。
- 简略 / 详细两档密度；详细档追加附录 B 细则。
- 分值取自实际生效规则（联机由服务端透传）；简要计分模式显示阶数与分值。
- 桌面 / 手机横竖屏三档布局；键盘与读屏可用。

**Out of Scope**

- 规则编辑：面板内不出现任何编辑控件，不提供跳转规则编辑器的入口，不写 `ruleProfileStorage`（老板 2026-11-30 明确「不许编辑规则」）。
- 分步新手引导、教学牌局、动画演示。
- 搜索、收藏、字号调节、多语言、方言别名。
- 修改引擎、结算、联机协议或任何默认规则值。
- 联机房间计分配置透传（见待确认项 1，按默认执行）。

## 4. 详细需求

### REQ-RULES-1 入口（P0）

- 首页：`GameStartPanel.tsx:93-99` 中「规则编辑」左侧新增「规则速查」，`aria-label="打开规则速查"`，与「规则编辑」同宽同高，不换行、不撑破容器。
- 牌桌：`GameTable.tsx:330-357` 工具栏（`role="group" aria-label="牌桌工具"`）内，插在「牌局快照」之前，用现有 `TableTool`，文案「规则」，`aria-label="打开规则速查"`，`aria-haspopup="dialog"`。
- 单机、联机都显示，不随房主/托管/座位状态隐藏。
- 两处入口打开同一组件、同一份数据。

### REQ-RULES-2 面板骨架与分组 tab（P0）

- 形态：`<dialog>` + `showModal()`，**居中模态**。水平居中（1440×900 / 844×390 / 390×844 三档下，面板 `rect.left` 与 `rect.right` 到视口两侧的留白之差 ≤ 2px），上下留白均 ≥ 12px。宽度 `min(800px, calc(100% - 32px))`。**禁止**贴边、`inset-block: 0`、侧栏式定位、`height: 100%`。
- 外壳视觉**与结算面板同源**：叠加层背景 `#071d18a6` + `backdrop-filter: blur(3px)`；面板 `background #faf7eb`、`border 1px solid #b7b59b`、`border-radius 4px 12px`、`box-shadow 0 17px 62px #061c175e`；标题 `font: 700 28px/1.2` 衬线栈，`letter-spacing .06em`；标题栏 `padding: 14px 18px 12px`、`border-bottom: 2px solid #697f63`。横屏矮视口和窄竖屏的标题字级与内边距沿用结算面板原有断点，两面板在同一视口下的计算样式一致。
- 外壳样式**单一来源**：把上述外壳抽成共享模块（建议 `Client/src/components/dialogShell.module.css` 或共享 CSS 变量文件），`SettlementModal` 与 `RulesGuidePanel` **同时 import 同一份**。禁止在 `RulesGuidePanel.module.css` 里复制第二套数值。抽取只移动、不改值，结算面板视觉与既有测试不得变化。
- 顶部内容：标题「规则速查」+ 当前规则名（单机预设名；联机「房间规则」，旧服务端缺计分字段时为「默认计分」）+ 简略/详细切换 + 关闭按钮（`aria-label="关闭规则速查"`）。切换与关闭按钮沿用结算面板按钮的交互色（`--gold` 高亮可保留），但尺寸与圆角不得撑破标题栏。
- 分组 tab：基础 / 牌型 / 捉鸡 / 特殊，`role="tablist"` / `role="tab"` + `aria-selected`，内容区 `role="tabpanel"`；默认「牌型」。
- **条目排布：纵向 list，单列**。`<ul>` + `<li>`（或等价 role="list"/"listitem"），任何视口下**不得出现两列或多列**。每条自上而下：标题 + 分值（同一行，`justify-content: space-between`）→ 一句话 → 牌面示例（一行）→ 示例说明 → 详细模式细则。
- 关闭：Esc、关闭按钮、点遮罩空白处；关闭后焦点回到触发按钮。Tab 焦点陷阱；tab 上 ←/→ 切换；打开时 `document.body` 不滚动。
- 切 tab / 切密度后内容区 `scrollTop === 0`。

### REQ-RULES-3 内容清单与文案口径（P0）

- 条目 = 附录 A 的 30 条，一条不多一条不少（展示时再按 REQ-6 过滤）。
- 标题、一句话、示例说明、附录 B 细则**照抄**，不改写、不追加形容词。字数：标题 ≤ 6、一句话 ≤ 40、示例说明 ≤ 20、细则单条 ≤ 30（按 Unicode 码点计，含标点）。
- 术语唯一：牌型条目 `id` 与 `SettlementModal.tsx:19` 的 `PATTERN_NAMES` 键集一致（11 个），标题逐字符相同；特殊条目覆盖 `SettlementModal.tsx:25` 的 `SPECIAL_NAMES` 四个键，标题逐字符相同。
- 禁用别名：「报叫」「金钩钓」「听胡」等不出现；主名只用「单吊」。
- 不出现「详见 docs/…」「见规则编辑器」类跳转或占位。

### REQ-RULES-4 牌面示例（P0）

- 示例牌是 `ruleGuide.ts` 里的静态常量：**不在运行时计算、不随机生成、不读牌局状态**。
- 渲染统一走 `tileImage(card)`（`Client/src/utils/tileMap.ts:6`）；海底条目用 `tileBack()` 渲染三张牌背。不新增牌面资源。
- 牌型条目展示完整成牌 14 张（有碰杠的按「碰杠 + 手牌」合计 14 张）；基础、捉鸡、特殊条目按说明需要 1–14 张；报听、流局查叫这类「听牌」示例用 13 张 + 描边胡张。
- `highlight` 的牌 2px 描边，其余不描边；描边用现有主题变量，不引入新色值。图片 `alt` 用 `cardName`。
- 一次性验证（`ruleGuide.test.ts`，保留在仓库，后续改动破坏内容会红）：
  - 每条 `example.tiles` 同牌面 ≤ 4 张；`highlight ⊆ tiles`；
  - 牌型类：用示例牌构造 `PlayerState`，断言 `getPlayerPatterns()` 含对应 `Pattern`；`dan_diao` 用 4 组碰牌 + 手牌一对构造；`di_long` 断言 `isDiLong()` 为真；
  - 天胡 / 地胡 / 报听胡 / 杀报胡 由事件标记决定，只断言示例牌构成合法胡牌（`isValidHu14` 为真），测试注释写明这一点。
- **运行时约束**：`RulesGuidePanel.tsx` 不得 import 任何牌型判定函数（`canHu`/`getPlayerPatterns`/`isDiLong` 等），只允许 import 类型、`cardName`、`tileImage`、`tileBack`。测试断言该文件不含这些 import。

### REQ-RULES-5 分值来源与联机透传（P0）

- 分值不写死在文案里，一律取「实际生效的计分配置」：
  - 单机：`useGameEngine().scoringRules` / `chickenRules`。
  - 联机：服务端经 `RoomStateView` 透传的 `scoringRules` / `chickenRules`（老板 2026-11-30 裁定）。
- 服务端实现（单一来源，禁止前端与后端各取一份默认值）：
  - `GameRoom` 持有 `scoringRules`、`chickenRules` 两个只读字段（当前值 `DEFAULT_SCORING_RULES` / `DEFAULT_CHICKEN_RULES`），启动牌局时传给 `GameSession` → `GameEngine`（`GameEngineOptions` 已支持这两个字段，`Engine/engine.ts:166-185`）。
  - `broadcastRoomState()` 广播的 `RoomStateView` 带出同一份字段值。
  - 协议只加字段、不改语义，`ONLINE_PROTOCOL_VERSION` 不升版（前后端同窗口发布）。
- 顶栏标注：单机显示预设名（如「见杠五」）；联机显示「房间规则」。
- 牌型分值经 `getPatternScore()`（`Engine/config/scoring.ts:234-241`）取，禁止在 `ruleGuide.ts` 维护第二套映射：单吊→清一色、天胡/地胡→`tian_di_hu`、报听胡/杀报胡→`bao_ting_hu`、地龙→`long_qi_dui`。
- 展示格式：详细计分模式显示「N 分」；简要计分模式显示「N 阶 · M 分」（阶数取 `Engine/core/settlement.ts:40-52` 的 `PATTERN_TIERS`，分取 `tierScores[N]`）。鸡显示「N 分」或「×N 倍」；杠显示「明 N / 暗 M / 补 K 分」；特殊胡显示「×N」。

### REQ-RULES-6 可见性过滤（P0）

未启用的规则整条不展示，不做灰色、不做「未启用」标签。

| 条目 | 可见条件 |
|---|---|
| `basic.exchange` 开局换牌 | `openingExchange` 不为 null |
| `pattern.di_long` 地龙 | `scoringRules.enabledPatterns.diLong === true` |
| `special.sea_bottom` 海底捞月 | `gameRules.seaBottom` 存在 |
| `chicken.chang_ji` 常鸡 | `chickenRules.enabled.changJi` |
| `chicken.fan_pai_ji` 翻牌鸡 | `enabled.fanPaiJi` |
| `chicken.jin_ji` 金鸡 | `enabled.jinJi && enabled.changJi && enabled.fanPaiJi` |
| `chicken.chong_feng_ji` 冲锋鸡 | `enabled.chongFengJi && enabled.changJi` |
| `chicken.responsibility_ji` 责任鸡 | `enabled.chongFengJi && enabled.changJi` |
| 其余 21 条 | 始终可见 |

- 分组可见条目为 0 时，该 tab 不渲染；当前分组若因规则变化不可见，关闭重开后回落到「牌型」。
- 联机态：可见性用 `RoomStateView` 的 `gameRules` 与透传的 `scoringRules`/`chickenRules`，与结算口径同源。
- 默认预设（见杠五）下可见 28 条：基础 5 / 牌型 11 / 捉鸡 5 / 特殊 7（仅开局换牌未启用）。关闭海底后 27 条（特殊 6）。

### REQ-RULES-7 简略 / 详细切换与记忆（P0）

- 位置：面板顶部、关闭按钮左侧；沿用 `SnapshotPanel.tsx:51-63` 的 `viewSwitch` 写法，两个按钮「简略」「详细」，`aria-pressed` 标注当前档。
- 默认：简略。**记忆**（老板 2026-11-30 裁定）：选择写入 `localStorage`，键 `rz-mahjong-rule-guide-density`，值 `'brief' | 'detail'`；读到缺省或非法值回落 `'brief'`；存储不可用时本次选择仍生效、不报错。
- 简略：标题 + 一句话 + 示例牌（含示例说明）+ 分值。详细：追加附录 B 细则（1–4 条，`aria-label="细则"`）。
- 切换保持当前分组，滚动回顶部；不触发请求或规则重算。
- 该键是面板唯一的存储写入，不读写其他键。

### REQ-RULES-8 响应式与可访问性（P0）

- 三档视口（1440×900、844×390、390×844）无横向滚动：`document.documentElement.scrollWidth === clientWidth`，面板内无元素 `rect.right > 视口宽`。
- **牌面单行不换行**：每条示例牌面必须是 flex 单行（`display: flex; flex-wrap: nowrap`），**任意条目在任意视口下不得折行**——14 张牌的条目在 390 宽也必须一行放下。
  - 单张宽度：`flex: 1 1 0; min-width: 18px; max-width: 40px; aspect-ratio: 10 / 13`，牌行 `gap: 2px`；390 宽下 14 张 ≈ 22px/张，320 宽下 ≈ 18px/张，均在一行内。
  - 判定：同一示例内所有 `<img>` 的 `offsetTop` 相等（误差 0），且牌行 `scrollWidth <= clientWidth`。
- 牌面宽高比 ∈ [0.74, 0.78]；`object-fit: contain`；`alt` 用 `cardName`。
- 首屏可见条目数：1440×900 ≥ 5 条；390×844 ≥ 3 条（list 单列后重定阈值，取代 v3.1 的 6/3）。
- 触控目标 ≥ 44×44px（tab、切换、关闭、入口按钮）；正文对比度 ≥ 4.5:1；`prefers-reduced-motion` 下无动画。

### REQ-RULES-9 只读约束（P0）

老板 2026-11-30：「不许编辑规则」。

- 面板内不出现任何输入、开关、保存、导入导出控件；不渲染「去规则编辑」按钮或链接。
- `RulesGuidePanel.tsx` 与 `ruleGuide.ts` 不得 import `ruleProfileStorage`、`RulesEditorScreen`、`ScoringRulesEditor`、`ChickenRulesEditor`、`ExchangeRulesEditor`、`GameRulesEditor`；测试断言文件内容不含这些模块名。
- 不写 `rz-mahjong-rule-profile` 或任何规则相关存储键；唯一允许的写入是 REQ-7 的密度键。

## 5. 异常与边界

| 场景 | 期望行为 |
|---|---|
| 规则配置读取失败 / 缺失 | 回落引擎默认配置渲染，不出现空白面板 |
| 某分组全部条目被过滤 | 该 tab 不显示；若当前分组被过滤则回落到「牌型」 |
| 关闭常鸡后再关翻牌鸡 | 捉鸡组剩 0 条 → tab 消失；基础、牌型不受影响 |
| 服务端为旧版本、`RoomStateView` 无计分字段 | 回落 `DEFAULT_SCORING_RULES`/`DEFAULT_CHICKEN_RULES`，顶栏标「默认计分」，不白屏、不报错 |
| localStorage 不可用（隐私模式/配额满） | 密度切换本次生效，不抛错；下次打开回落简略 |
| 联机中房主切换模式（2/3/4 人） | 面板内容不随人数变化 |
| 联机断线 | 面板照常可开（纯本地数据） |
| 320px 窄屏 | 14 张牌单行缩放，每张至少 18px，牌行无横向滚动 |
| 快速连点入口 | 只打开一个实例，不叠加 |
| 面板打开时对局推进 | 面板不关闭、内容不刷新 |

## 6. 验收标准

**AC1（REQ-1）** 首页、牌桌（单机/联机）各有 1 个入口；`aria-label` 均为「打开规则速查」；联机态按钮可见。

**AC2（修订）** tab 顺序 基础/牌型/捉鸡/特殊，默认「牌型」；切 tab 后 `scrollTop === 0`；Esc 关闭且 `document.activeElement` 为触发按钮；Tab 连按 20 次焦点不逃出面板；←/→ 可切组；**面板为居中模态：三档视口下左右留白差 ≤ 2px，上下留白 ≥ 12px**。

**AC3（REQ-3）** 条目总数 29；标题 ≤ 6、一句话 ≤ 40、示例说明 ≤ 20、细则 ≤ 30（单测遍历断言）；牌型 `id` 集合与 `PATTERN_NAMES` 键集完全相等、标题逐字符相同；特殊条目含 `SPECIAL_NAMES` 四键；面板文本不含「docs/」「详见」「报叫」。

**AC4（REQ-4）** 每条渲染 `<img>` ≥ 1（示例牌 1–14 张），`src` 均来自 `/tiles/mahjong_tiles/`；单测：12 条牌型示例全部通过引擎判定，同牌面 ≤ 4 张，`highlight ⊆ tiles`；`RulesGuidePanel.tsx` 不含牌型判定函数 import；面板打开期间无引擎调用（以 import 断言为准）。

**AC5（REQ-5）** 单机默认预设「大对子」显示值 === `getPatternScore(scoringRules,'da_dui_zi')`；切见杠三后重开随之变化；简要计分模式显示「N 阶 · M 分」且 M === `tierScores[N]`；联机顶部显示「房间规则」，显示值 === 该房间 `RoomStateView.scoringRules` 对应字段（测试用非默认配置构造房间状态，面板数值随之变化）。

**AC6（REQ-6）** 默认预设可见 28 条（5/11/5/7，海底默认开启）；关闭海底后 27 条（5/11/5/6）；切见杠三后地龙消失（牌型 10 条）；开启开局换牌后基础 6 条；关闭常鸡+翻牌鸡后「捉鸡」tab 不存在且页面无报错。

**AC7（REQ-7）** 首次打开为「简略」且无细则列表；点「详细」后每条出现 `aria-label="细则"` 列表且条数 = 附录 B；关闭重开保持「详细」，`localStorage['rz-mahjong-rule-guide-density'] === 'detail'`；写入非法值后重开回落「简略」；切换后分组不变、`scrollTop === 0`。

**AC8（重写）** 符合 REQ-RULES-8 全部条款；另：1440×900 下条目为单列（相邻 `li` 的 `offsetLeft` 相等），不得出现两列。

**AC9（不回归）** `npm test` 全绿、`npm run build` 通过；首页「规则编辑」与牌桌其余工具行为不变；`openPopup` 互斥（同时只开一个面板）；按 `AGENTS.md` 执行 `bash ./deploy.sh restart` 后本地可访问，两个入口都能打开面板。 结算面板抽取共享外壳后的视觉与行为保持一致，既有结算测试通过，AC11 的七项样式在抽取前后相等。

**AC10（REQ-9）** 面板内不存在 `input`、`textarea`、`select`（密度切换与关闭、tab 除外）；面板可见文本不含「保存」「导入」「导出」「编辑规则」；源码断言不 import `ruleProfileStorage` 与四个规则编辑器组件；开合面板后 `localStorage` 除密度键外无新增或变更键。

**AC11（新增，REQ-RULES-2/8）** 美术风格同源，逐项比对规则面板与结算面板的运行时计算样式，7 项必须相等：
1. 面板 `background-color`
2. 面板 `border-width` / `border-style` / `border-color`
3. 面板四个角的 `border-radius`（左上/右上/右下/左下）
4. 面板 `box-shadow`
5. 标题 `font-family` / `font-size` / `font-weight` / `letter-spacing`
6. 标题栏 `padding` 与 `border-bottom`（宽度/样式/颜色）
7. 遮罩背景色与 `backdrop-filter`
另附三档视口截图（结算面板与规则面板各一张，同视口）。

## 7. 优先级

全部 P0。理由：本需求是「只读展示 + 一次协议加字段」，没有可选部分——拆成 P1/P2 只会把同一次验收拆散。若时间吃紧，许可顺序是：先 REQ-1/2/3/5/6/7/9（面板完整可用、只读、带记忆），REQ-4 的牌面示例与 REQ-8 的对比度细节在同一 PR 内用后续 commit 补齐；不得拆 PR、不得砍 AC。

注：REQ-5 涉及 `Server/` 改动，测试需覆盖「房间状态下发计分字段」这一条，不能只在前端 mock。

## 8. 待确认项

老板 2026-11-30 已就三项裁定，v3 按裁定执行，无遗留待确认：

| # | 议题 | 裁定 | 落地位置 |
|---|---|---|---|
| 1 | 联机分值来源 | **透传计分**：服务端把实际使用的 `scoringRules`/`chickenRules` 随房间状态下发 | REQ-RULES-5、AC5 |
| 2 | 简略/详细是否记忆 | **记忆，默认简略** | REQ-RULES-7、AC7 |
| 3 | 面板是否可编辑规则 | **不许编辑**：无编辑控件、无跳转、不写规则存储 | REQ-RULES-9、AC10 |

新增待确认（若开发过程中出现，按右列默认处理，不等我）：

| 议题 | 默认处理 |
|---|---|
| 服务端是否要升 `ONLINE_PROTOCOL_VERSION` | 不升。仅加字段、前后端同窗口发布；升版会连带影响回归面 |
| 旧客户端连新服务端 | 忽略新字段，沿用旧逻辑；不做兼容层 |
| 联机房间将来支持房主自定义计分 | 不在本期；本期只保证「透传的值 === 结算的值」这一条成立 |

**开发回执提出的口径问题（2026-11-30 已裁决，见 v3.1 修订表）**：默认 28 条而非 27；示例牌 1–14 张；报听/流局示例单听 5 条、报听胡补一张成 14 张；「摸打」摘要改写；通行证补第四张。

## 9. 追溯矩阵

| REQ-ID | 验收项 | 测试用例 | 文档来源 |
|---|---|---|---|
| REQ-RULES-1 | AC1 | TC-RULES-01 入口可达、TC-RULES-02 联机可见 | 4.1；`GameStartPanel.tsx:93-99`、`GameTable.tsx:330-357` |
| REQ-RULES-2 | AC2 | TC-RULES-03 面板结构、TC-RULES-04 键盘与回焦、v3.2 TC-RULES-14 居中模态 | 4.2；`RulesEditorScreen.tsx` |
| REQ-RULES-3 | AC3 | TC-RULES-05 条目与字数、TC-RULES-06 术语一致 | 附录 A、B；`SettlementModal.tsx:19,25` |
| REQ-RULES-4 | AC4 | TC-RULES-07 示例牌引擎自证、TC-RULES-08 渲染与 import 约束 | 附录 A；`Engine/core/rules.ts`、`tileMap.ts:6` |
| REQ-RULES-5 | AC5 | TC-RULES-09 预设切换与简要模式、TC-RULES-14 联机透传 | 4.5；`Engine/engine.ts:166-185`、`Server/protocol.ts` |
| REQ-RULES-6 | AC6 | TC-RULES-10 可见性矩阵（8 条） | 4.6 |
| REQ-RULES-7 | AC7 | TC-RULES-11 简略/详细切换与记忆 | 4.7；附录 B |
| REQ-RULES-8 | AC8 | TC-RULES-12 三档视口与比例、v3.2 TC-RULES-15 单列与 TC-RULES-16 牌图单行 | 4.8 |
| REQ-RULES-2/8 | AC11 | v3.2 TC-RULES-17 七项样式与三档截图 | 4.2、4.8 |
| REQ-RULES-9 | AC10 | TC-RULES-15 只读约束 | 4.9 |
| 全部 | AC9 | TC-RULES-13 回归与本地部署 | 项目根 `AGENTS.md` |

## 附录 A：内容清单（30 条，文案照抄）

分组：基础 6 / 牌型 11 / 捉鸡 5 / 特殊 7。默认预设（见杠五，海底默认开启）下仅「开局换牌」不可见，默认展示 28 条（5/11/5/7）；关闭海底为 27 条（5/11/5/6）。示例牌 1–14 张。
牌面记号：`1万`=万 1，`3条`=条 3，`8筒`=筒 8；`【】`为描边牌。

### A1 基础（6）

| id | 标题 | 一句话（≤40） | 示例牌（tiles） | 示例说明（≤20） | 分值 | 可见性 |
|---|---|---|---|---|---|---|
| basic.draw_discard | 摸打 | 轮到自己：手牌十三张时先摸一张；手里多一张时先打出一张。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2条 3条 4条 5条 【6条】 | 摸到 6 条，再打出一张 | — | 始终 |
| basic.peng | 碰 | 别人打出的牌配上自己两张相同牌即为碰，碰完立即打出一张。 | 3条 3条 【3条】 | 手里一对，碰别人打出的 3 条 | — | 始终 |
| basic.gang | 杠 | 四张相同成杠，分明杠、暗杠、补杠；杠后从牌墙尾部补摸一张。 | 7筒 7筒 7筒 7筒 | 四张 7 筒成杠 | gangScores | 始终 |
| basic.hu | 胡 | 四组面子加一对将，或七个对子，十四张成牌即为胡。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2条 3条 4条 5条 5条 | 四组面子加一对将 | — | 始终 |
| basic.bao_ting | 报听 | 门清首次出牌，打出一张后就听牌可报听；报听后锁手，只能摸切或胡。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2筒 3筒 4筒 【5条】 | 打出一张后单听 5 条 | — | 始终 |
| basic.exchange | 开局换牌 | 本套规则启用时，开局可与牌墙递补或与他人交换若干张。 | 1万 2万 3万 | 与牌墙或他人交换 | — | openingExchange |

### A2 牌型（11）

| id | 标题 | 一句话（≤40） | 示例牌（tiles） | 示例说明（≤20） | 分值 | 可见性 |
|---|---|---|---|---|---|---|
| pattern.normal | 小牌 | 没有构成大牌的最普通胡牌；点炮胡要有杠形成的通行证。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2条 3条 4条 5条 5条 | 四组面子加一对将 | normal | 始终 |
| pattern.da_dui_zi | 大对子 | 四组刻子（含杠）加一对将，整手没有顺子。 | 1万 1万 1万 2万 2万 2万 3万 3万 3万 4条 4条 4条 5条 5条 | 四组刻子加一对将 | da_dui_zi | 始终 |
| pattern.qing_yi_se | 清一色 | 所有牌（含碰杠）都是同一花色。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2万 3万 4万 5万 5万 | 十四张全是万 | qing_yi_se | 始终 |
| pattern.qi_dui | 七对 | 七个对子，必须门清。 | 1万 1万 3万 3万 5万 5万 2条 2条 4条 4条 7筒 7筒 9筒 9筒 | 七组对子 | qi_dui | 始终 |
| pattern.long_qi_dui | 龙七对 | 七对里有一组四张相同；不再另计七对。 | 1万 1万 1万 1万 2条 2条 3条 3条 4筒 4筒 5筒 5筒 6筒 6筒 | 七对中含四张 1 万 | long_qi_dui | 始终 |
| pattern.dan_diao | 单吊 | 四组面子全部碰或杠，手里只剩一对，以同牌成将；不再计大对子。 | 1万 1万 1万 2条 2条 2条 3筒 3筒 3筒 4万 4万 4万 5条 5条 | 四副全碰，手上一对 | 同清一色 | 始终 |
| pattern.di_long | 地龙 | 碰过一组、没有杠，暗手五个对子，只胡所碰那张的第四张。 | 5万 5万 5万 1万 1万 2条 2条 3条 3条 4筒 4筒 6筒 6筒 【5万】 | 碰 5 万，单听第四张 | 同龙七对 | diLong |
| pattern.tian_hu | 天胡 | 拿到自己的第一张摸牌就胡；庄家开局多的一张算第一摸。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2条 3条 4条 5条 5条 | 第一张摸牌即成胡 | tian_di_hu | 始终 |
| pattern.di_hu | 地胡 | 一张牌都没摸过时，胡别人打出的牌；庄家不会地胡。 | 1万 2万 3万 4条 5条 6条 3条 4条 5条 7筒 8筒 9筒 6筒 6筒 | 未摸牌就胡第一张 | tian_di_hu | 始终 |
| pattern.bao_ting_hu | 报听胡 | 报听之后，自摸或点炮胡都算报听胡。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2筒 3筒 4筒 5条 【5条】 | 报听后胡出听张 | bao_ting_hu | 始终 |
| pattern.shi_san_lan | 十三烂 | 首次摸牌后未碰杠，手牌无重复且同门不相邻，可报十三烂。 | 1万 3万 5万 7万 9万 1条 3条 5条 7条 9条 2筒 4筒 6筒 8筒 | 可任选一张打出，系统再指定听张 | shi_san_lan | 十三烂开启 |
| pattern.sha_bao_hu | 杀报胡 | 胡了已报听玩家打出的牌。 | 1万 2万 3万 4条 5条 6条 3条 4条 5条 7筒 8筒 9筒 6筒 6筒 | 胡报听者打出的牌 | bao_ting_hu | 始终 |

> 牌型分值由 `getPatternScore()` 读取。单吊、地龙可独立设置，缺省时分别取清一色、龙七对。天胡和地胡共用 `tian_di_hu`，报听胡和杀报胡共用 `bao_ting_hu`。关闭报听时，隐藏报听、报听胡和杀报胡。
>
> 特殊胡和鸡牌有固定分时优先显示分数，关闭素瓜豆时隐藏该条。海底范围根据本局配置展示最后一圈或最后一张，旧方案仍显示余三张的示例。

### A3 捉鸡（5）

| id | 标题 | 一句话（≤40） | 示例牌（tiles） | 示例说明（≤20） | 分值 | 可见性 |
|---|---|---|---|---|---|---|
| chicken.chang_ji | 常鸡 | 本套规则指定的固定鸡牌，默认一条和八筒。 | 【1条】 【8筒】 | 一条、八筒是常鸡 | ji.changJiScore | chicken.changJi |
| chicken.fan_pai_ji | 翻牌鸡 | 胡牌时翻一张牌，同花色的下一点为鸡；九之后回到一。 | 【3条】 4条 | 翻出 3 条，4 条是鸡 | ji.fanPaiJiScore | chicken.fanPaiJi |
| chicken.jin_ji | 金鸡 | 翻牌鸡正好是常鸡时，这张常鸡按金鸡规则计。 | 7筒 【8筒】 | 翻 7 筒，八筒升金鸡 | ji.jinJiMultiplier | chicken.jinJi |
| chicken.chong_feng_ji | 冲锋鸡 | 每种常鸡第一次打出且没人碰杠，按冲锋鸡规则计给打出者。 | 【1条】 | 第一条鸡打出去了 | ji.chongFengJiMultiplier | chicken.chongFengJi |
| chicken.responsibility_ji | 责任鸡 | 首张常鸡被碰或杠后归碰杠者，碰杠者按冲锋鸡分与打出者结算。 | 1条 1条 1条 | 第一条鸡被碰走 | ji.chongFengJiMultiplier | chicken.chongFengJi |

### A4 特殊与结算（7）

| id | 标题 | 一句话（≤40） | 示例牌（tiles） | 示例说明（≤20） | 分值 | 可见性 |
|---|---|---|---|---|---|---|
| special.qiang_gang | 抢杠胡 | 补杠的第四张被抢胡；补杠不成立、不计杠分，按当前规则计分。 | 5万 5万 5万 【5万】 | 补杠的第四张被抢 | qiang_gang（×N） | 始终 |
| special.gang_shang_hua | 杠上花 | 杠后补摸的牌直接自摸，按当前规则计分。 | 2条 2条 2条 2条 【9筒】 | 杠后补摸 9 筒自摸 | gang_shang_hua（×N） | 始终 |
| special.gang_shang_pao | 杠上炮 | 杠后补摸的牌打出去被胡，按当前规则计分，点炮者烧鸡烧杠。 | 6万 6万 6万 6万 【3万】 | 杠后打出的 3 万被胡 | gang_shang_pao（×N） | 始终 |
| special.tong_xing_zheng | 通行证 | 有杠的玩家，小牌也能点炮胡；只给资格，不额外加分。 | 6万 6万 6万 【6万】 | 有杠才有通行证 | 无加成 | 始终 |
| special.su_gua_dou | 素瓜豆 | 自摸且一张鸡都没有、又不是大牌，按当前规则计分。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2条 3条 4条 5条 5条 | 自摸、无鸡、非大牌 | suGuaDouMultiplier（×N） | 始终 |
| special.sea_bottom | 海底捞月 | 进入海底后，胡牌按海底规则计分。 | 牌背 牌背 牌背 | 牌墙只剩三张 | seaBottom.multiplier（×N） | seaBottom |
| special.liuju | 流局查叫 | 牌墙摸完没人胡，未听牌者向每名听牌者支付其最高牌型分。 | 1万 2万 3万 4万 5万 6万 7万 8万 9万 2筒 3筒 4筒 【5条】 | 听 5 条，等待查叫 | 取最高牌型分 | 始终 |

## 附录 B：详细模式细则（每条 1–4 条，每条 ≤ 30 字）

`basic.draw_discard`
- 手牌多于十三张时必须先打一张。
- 出牌后可被碰、杠、胡，优先级 胡 > 杠 > 碰。
- 一炮多响时，点炮者对每名胡牌者各付一份。

`basic.peng`
- 碰不形成通行证。
- 碰后不摸牌，直接打出一张。
- 同一张牌可碰可胡时，胡优先。

`basic.gang`
- 明杠、暗杠、补杠分值随本套规则。
- 杠后从牌墙尾部补摸一张。
- 杠分不当场收，牌局结束统一结算。
- 牌墙为空时，不能明杠、暗杠或补杠。

`basic.hu`
- 自摸：其余三家各付一份牌型分。
- 点炮：点炮者独自支付一份。
- 一炮多响：点炮者分别向每名胡牌者支付。

`basic.bao_ting`
- 报听后不能碰、明杠、暗杠或补杠。
- 摸牌后只能胡牌或打出刚摸的那张。
- 响应他人弃牌时只能胡牌或过。
- 报听后小牌点炮胡不受通行证限制。

`basic.exchange`
- 换牌张数与方向由本套规则决定。
- 换牌在发牌后、第一次出牌前完成。

`pattern.normal`
- 点炮胡必须有杠形成的通行证。
- 自摸不受通行证限制。

`pattern.da_dui_zi`
- 杠牌也算刻子。
- 与单吊同时成立时只计单吊。

`pattern.qing_yi_se`
- 碰牌区、杠牌区的牌也算同一花色。
- 可与大对子、七对等叠加计分。

`pattern.qi_dui`
- 必须门清，有碰或杠就不成立。
- 有四张相同牌时按龙七对，不再计七对。

`pattern.long_qi_dui`
- 必须门清。
- 不再另计七对。
- 分值跟随当前规则配置。

`pattern.dan_diao`
- 四组面子必须全部碰或杠后成立。
- 不再另计大对子。
- 分值按当前规则结算。

`pattern.di_long`
- 碰过一组以上，或有过任何杠，都不成立。
- 只听所碰那张牌的第四张。
- 见杠三默认关闭，见杠五默认开启。

`pattern.tian_hu`
- 不分庄闲，拿到自己的第一张摸牌就胡。
- 庄家开局多的一张算第一次摸牌。
- 与地胡同时成立只计一次。

`pattern.di_hu`
- 必须一张牌都没摸过。
- 庄家开局已摸过，所以不会地胡。
- 与天胡同时成立只计一次。

`pattern.bao_ting_hu`
- 报听后自摸或点炮胡都算。
- 分值同报听胡配置项。

`pattern.shi_san_lan`
- 声明后打出任意一张，系统从剩余手牌随机指定一张。
- 全桌知道你报了十三烂，只有你能看到指定牌。
- 锁手后只能胡指定牌，可自摸或点炮胡，不受缺一门限制。
- 单独计分，不再叠加普通报听胡。

`pattern.sha_bao_hu`
- 胡的是报听玩家打出的牌。
- 小牌也无需通行证。
- 分值同报听胡配置项。

`chicken.chang_ji`
- 默认一条、八筒，可在规则编辑器更换。
- 听牌者算手牌与明牌区，未听牌只算明牌区。
- 关闭后冲锋鸡、责任鸡、金鸡一并失效。

`chicken.fan_pai_ji`
- 胡牌时翻一张，取同花色下一点；九之后回到一。
- 「本鸡」开启时翻出的牌本身也算鸡。
- 流局不翻牌鸡，也不结算鸡分。

`chicken.jin_ji`
- 翻牌鸡正好是常鸡时生效。
- 冲锋鸡按倍计时以金鸡分为基数。
- 需同时开启常鸡与翻牌鸡。

`chicken.chong_feng_ji`
- 每种常鸡只算第一次被打出的那张。
- 打出后没人碰或杠才算冲锋鸡。
- 关闭后责任鸡一并失效。

`chicken.responsibility_ji`
- 首张常鸡被碰或杠后，这张鸡归碰杠者。
- 碰杠者与打出者按冲锋鸡分结算。
- 与其他玩家按常鸡分结算。

`special.qiang_gang`
- 只能抢补杠，不能抢明杠或暗杠。
- 被抢后补杠不成立，也不计杠分。
- 按当前规则计分。

`special.gang_shang_hua`
- 杠后补摸的牌直接自摸。
- 按当前规则计分。
- 可与素瓜豆叠加。

`special.gang_shang_pao`
- 杠后补摸的牌打出后被胡。
- 按当前规则计分。
- 点炮者烧鸡烧杠，鸡分与杠分清零。

`special.tong_xing_zheng`
- 只由杠区形成：暗杠、明杠、补杠都算。
- 单独碰牌不算通行证。
- 只给点炮胡资格，不加分。

`special.su_gua_dou`
- 仅自摸适用，点炮胡不触发。
- 必须一张鸡都没有。
- 胡牌必须不是大牌。

`special.sea_bottom`
- 从倒数第四张摸走、余三张时开始。
- 按配置给最终牌型分加分或乘倍。
- 流局不乘倍数。
- 海底必胡开启时只能胡。

`special.liuju`
- 每名未听牌者向每名听牌者付其最高牌型分。
- 流局不结鸡分与杠分。
- 缺门模式下，花猪按天胡基础分赔付。
