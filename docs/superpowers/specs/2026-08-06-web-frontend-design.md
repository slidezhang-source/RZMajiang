# RZMaJiang Web 前端架构设计

## 概述

基于已有 `Engine/` 层（事件驱动麻将引擎），构建单人对战 AI 的 Web 前端。人类玩家（player 0）在底部操作，3 个 AI 对手分布在上/左/右。

---

## 技术选型

| 层 | 选型 | 理由 |
|---|---|---|
| 框架 | React 18 + TypeScript | 生态成熟，与引擎同为 TS，类型复用 |
| 构建 | Vite | 快，HMR，零配置 |
| 状态 | Context + useReducer | 状态层级浅，无需 Redux/Zustand |
| 样式 | CSS Modules | 组件级隔离，无运行时开销 |
| 牌面 | PNG 单张图片 (192×256) | 已有 27 张牌面素材；按 Card 映射文件名 |

---

## 目录结构

```
Client/
├── public/
│   └── tiles/mahjong_tiles/
│       ├── 1wan.png ... 9tong.png   # 27 张牌面（已有）
│       └── back.png                  # 牌背面（待生成）
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── GameTable.tsx             # 牌桌 CSS Grid 布局
│   │   ├── PlayerHand.tsx            # 人类手牌（可点击选牌）
│   │   ├── OpponentArea.tsx          # AI 玩家区域（复用 3 次）
│   │   ├── DiscardPool.tsx           # 中央弃牌堆
│   │   ├── ActionBar.tsx             # 操作按钮条
│   │   └── SettlementModal.tsx       # 结算弹窗
│   ├── hooks/
│   │   └── useGameEngine.ts          # 引擎 ↔ React 桥接
│   ├── state/
│   │   └── gameReducer.ts            # UI 状态 reducer
│   └── utils/
│       └── tileMap.ts                # Card → PNG 文件名
```

---

## 组件树 & 布局

```
App
└── GameTable                    (CSS Grid, 牌桌背景)
    ├── OpponentArea(上)          player=1
    ├── OpponentArea(左)          player=2
    ├── OpponentArea(右)          player=3
    ├── DiscardPool              中央
    ├── 剩余牌数                  中央
    ├── ActionBar                底部操作区
    ├── PlayerHand(底部)          player=0，人类玩家
    └── SettlementModal           条件渲染，遮罩层
```

### 各组件职责

**GameTable** — CSS Grid 牌桌容器，4 个位置 + 中央。无业务逻辑。

**PlayerHand** — 渲染人类玩家手牌，牌面朝自己撑开排列，悬停牌上扬，点击选中（黄色边框高亮），再次点击取消。`isBaoTing` 时只允许出刚摸的牌。

**OpponentArea** — 渲染单个 AI 玩家：手牌以背面图重叠排列（只显示张数），碰/杠区以正面小图展示，最近出牌短暂显示后移入弃牌堆。

**DiscardPool** — 中央弃牌区。当前弃牌高亮显示（大尺寸），历史弃牌小尺寸排列。

**ActionBar** — 阶段感知：
- `discard` 阶段：出牌确认按钮（手牌未选中时禁用），暗杠/补杠按钮（条件可用）
- `response` 阶段：胡/碰/明杠/过按钮，按钮文字含关键信息（如"碰 三万"）

**SettlementModal** — 遮罩弹窗。展示：胡牌者、牌型、特殊胡、基础分→最终分、每人鸡分/杠分/听牌状态、逐对收付明细。按钮：再来一局。

---

## 状态管理

### 状态结构

```typescript
interface UIState {
  phase: 'idle' | 'dealing' | 'playing' | 'settlement';

  // 4 个玩家的展示数据
  players: PlayerView[];

  // 人类玩家操作相关
  selectedCardIndex: number | null;    // 当前选中的手牌下标
  availableActions: Action[];          // 引擎传来的可选动作
  waitingForHuman: boolean;            // 是否等待人类输入

  // 弃牌堆展示
  discardPool: Card[];

  // 牌墙剩余
  wallRemaining: number;

  // 结算结果
  settlement: SettlementResult | null;
}

interface PlayerView {
  id: PlayerId;
  name: string;
  handCount: number;          // AI 只显示张数
  hand: Card[] | null;        // 人类满手牌详情
  pengCards: Card[];          // 碰区牌
  gangEntries: GangEntry[];   // 杠区牌
  lastDiscard: Card | null;   // 最近出牌（动画用）
  isHuman: boolean;
}
```

### Reducer 动作

```
INIT_GAME        → 设置初始手牌、庄家
DRAW             → 往指定玩家加牌
DISCARD          → 从玩家手牌移除，加入弃牌池
PENG / GANG      → 更新碰/杠区，清除 lastDiscard
ACTION_REQUEST   → 设置 availableActions，若人类则 waitingForHuman=true
ACTION_DONE      → waitingForHuman=false，selectedCardIndex=null
SETTLE           → 记录 settlement，phase=settlement
```

---

## 引擎桥接 Hook

```typescript
function useGameEngine(): {
  state: UIState;
  selectCard: (index: number) => void;
  performAction: (action: Action) => void;
  startNewGame: () => void;
}
```

**内部逻辑：**

1. 创建 `GameEngine` 实例（useRef 持有，不随渲染重建）
2. 为 player 1/2/3 注册 `RandomAI`
3. player 0 不注册 AI → 引擎对其发射 `action:request` 事件
4. 监听全部事件，dispatch 到 reducer 更新 state
5. `performAction` 调用 `engine.play(0, action)` 把人类输入送回引擎

**事件映射表：**

| 引擎事件 | Reducer dispatch | 附加处理 |
|---|---|---|
| `game:start` | INIT_GAME | 设置 hands |
| `draw` | DRAW | — |
| `discard` | DISCARD | — |
| `peng` | PENG | — |
| `gang` | GANG | — |
| `action:request`(p=0) | ACTION_REQUEST | 等待用户 |
| `action:request`(p≠0) | — | AI 自动处理（引擎内） |
| `settlement` | SETTLE | — |

---

## 牌面映射 （tileMap.ts）

```
Card { suit: 'wan' | 'tiao' | 'tong', rank: 1..9 }
    → `/tiles/mahjong_tiles/{rank}{suit}.png`

示例: { suit: 'wan', rank: 1 } → /tiles/mahjong_tiles/1wan.png
      { suit: 'tiao', rank: 7 } → /tiles/mahjong_tiles/7tiao.png

背面: /tiles/mahjong_tiles/back.png
```

---

## 待解决问题

1. **牌背面图** — zip 中无 `back.png`，需生成或补充一张 192×256 的背面图
2. **动画** — 摸牌滑入、出牌飞出、碰杠牌飞入，第一版可省略，用瞬间切换代替
3. **报听** — 当前 RandomAI 不报听，人类报听按钮在第一轮 discard 阶段显示
4. **音效** — 第一版不做
