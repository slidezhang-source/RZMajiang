# 玩家独立牌河与当前出牌箭头实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 将聚合在中央的弃牌按玩家归属显示在四个座位面前，并用中央四向箭头标识当前出牌者。

**架构：** reducer 在每个 `PlayerView` 中保存独立牌河，并用 `currentPlayer` 保存出牌权；碰和明杠通过 `lastDiscard` 找到来源玩家并撤回被取得的牌。组件层在中央区域装配四个定向 `DiscardPool` 和一个纯展示 `TurnIndicator`，Hook 只补充开局庄家数据，不改引擎规则。

**技术栈：** TypeScript、React 18、CSS Modules、Vite 5、Vitest 2

---

## 文件结构

- 修改 `Client/src/state/gameReducer.ts`：保存玩家牌河、当前出牌者及碰杠撤牌规则。
- 修改 `Client/src/state/gameReducer.test.ts`：锁定四家牌河、碰明杠撤牌和出牌权迁移。
- 修改 `Client/src/hooks/useGameEngine.ts`：把 `game:start.dealer` 传入 reducer。
- 创建 `Client/src/components/TurnIndicator.tsx`：根据玩家编号渲染旋转箭头。
- 创建 `Client/src/components/TurnIndicator.module.css`：箭头方向与脉冲样式。
- 修改 `Client/src/components/DiscardPool.tsx`：支持座位方向和最新牌高亮。
- 修改 `Client/src/components/DiscardPool.module.css`：横向和侧向紧凑牌河。
- 修改 `Client/src/components/GameTable.tsx`：装配四家牌河与中央箭头。
- 修改 `Client/src/components/GameTable.module.css`：定位四个牌河与中央核心。
- 修改 `Client/src/components/OpponentArea.tsx`：移除重复的放大最近弃牌。
- 修改 `Client/src/components/OpponentArea.module.css`：删除废弃样式。

### 任务 1：让 reducer 保存四家牌河和当前出牌者

**文件：**
- 修改：`Client/src/state/gameReducer.test.ts`
- 修改：`Client/src/state/gameReducer.ts`
- 修改：`Client/src/hooks/useGameEngine.ts`

先把测试中的 game 类型 import 扩展为：

```ts
import type { PlayerId, SettlementResult } from '@engine/types/game';
```

并新增完整测试辅助函数：

```ts
function makeStartedState({ dealer = 0 }: { dealer?: PlayerId } = {}): UIState {
  return gameReducer(createInitialState(), {
    type: 'INIT_GAME',
    hands: {
      0: [wan3, wan3, wan3, wan3],
      1: [wan3, wan7],
      2: [wan3, wan7],
      3: [wan3, wan7],
    },
    wallRemaining: 90,
    dealer,
  });
}

function makeDiscardedState({
  discarder,
  card,
}: {
  discarder: PlayerId;
  card: Card;
}): UIState {
  return gameReducer(makeStartedState(), {
    type: 'DISCARD',
    player: discarder,
    card,
  });
}
```

- [ ] **步骤 1：编写失败的牌河归属测试**

```ts
it('把弃牌追加到对应玩家牌河并只高亮最新弃牌者', () => {
  const started = gameReducer(createInitialState(), {
    type: 'INIT_GAME',
    hands: { 0: [wan3], 1: [wan7], 2: [], 3: [] },
    wallRemaining: 90,
    dealer: 1,
  });
  const first = gameReducer(started, { type: 'DISCARD', player: 1, card: wan7 });
  const second = gameReducer(first, { type: 'DISCARD', player: 0, card: wan3 });
  expect(second.players[1].discards).toEqual([wan7]);
  expect(second.players[0].discards).toEqual([wan3]);
  expect(second.players[1].lastDiscard).toBeNull();
  expect(second.players[0].lastDiscard).toEqual(wan3);
});
```

- [ ] **步骤 2：编写失败的碰与明杠撤牌测试**

```ts
it('碰只从原弃牌者牌河撤回最后一张牌', () => {
  const discarded = makeDiscardedState({ discarder: 3, card: wan3 });
  const next = gameReducer(discarded, { type: 'PENG', player: 0, card: wan3 });
  expect(next.players[3].discards).toEqual([]);
  expect(next.players[3].lastDiscard).toBeNull();
  expect(next.currentPlayer).toBe(0);
});

it('只有明杠撤回来源弃牌，暗杠和补杠保留牌河', () => {
  const discarded = makeDiscardedState({ discarder: 2, card: wan3 });
  const ming = gameReducer(discarded, {
    type: 'GANG', player: 0, card: wan3, gangType: 'ming',
  });
  expect(ming.players[2].discards).toEqual([]);
  expect(ming.currentPlayer).toBe(0);
  const an = gameReducer(discarded, {
    type: 'GANG', player: 0, card: wan3, gangType: 'an',
  });
  expect(an.players[2].discards).toEqual([wan3]);
  expect(an.currentPlayer).toBe(0);
});
```

- [ ] **步骤 3：编写失败的当前出牌者迁移测试**

```ts
it('按庄家、摸牌、碰杠迁移当前出牌者并在结算时清空', () => {
  const started = makeStartedState({ dealer: 2 });
  expect(started.currentPlayer).toBe(2);
  const drawn = gameReducer(started, { type: 'DRAW', player: 1, card: wan7 });
  expect(drawn.currentPlayer).toBe(1);
  const peng = gameReducer(makeDiscardedState({ discarder: 3, card: wan3 }), {
    type: 'PENG', player: 0, card: wan3,
  });
  expect(peng.currentPlayer).toBe(0);
  const settled = gameReducer(drawn, {
    type: 'SETTLE', result: {} as SettlementResult,
  });
  expect(settled.currentPlayer).toBeNull();
});
```

- [ ] **步骤 4：运行测试并确认 RED**

运行：`npm test -- Client/src/state/gameReducer.test.ts`

预期：类型或断言失败，明确缺少 `dealer`、`discards` 或 `currentPlayer`。

- [ ] **步骤 5：实现最小状态模型**

新增字段：

```ts
export interface PlayerView {
  // 现有字段保持不变
  discards: Card[];
}

export interface UIState {
  // 现有字段保持不变
  currentPlayer: PlayerId | null;
}
```

将 `INIT_GAME` action 增加 `dealer: PlayerId`。新增来源撤牌纯函数：

```ts
function removeClaimedDiscard(players: PlayerView[]): PlayerView[] {
  return players.map(player => player.lastDiscard
    ? { ...player, discards: player.discards.slice(0, -1), lastDiscard: null }
    : player
  );
}
```

具体规则：

- 初始状态：每位玩家 `discards: []`，`currentPlayer: null`。
- `INIT_GAME`：清空牌河，`currentPlayer: action.dealer`。
- `DRAW`：`currentPlayer: action.player`。
- `DISCARD`：向 action.player 的 `discards` 追加牌；其他玩家清除 `lastDiscard`。
- `PENG`：完成现有手牌/副露更新后撤回来源弃牌，并设 `currentPlayer: action.player`。
- `GANG`：仅 `ming` 撤回来源弃牌；三种杠都设 `currentPlayer: action.player`。
- `SETTLE`：`currentPlayer: null`；`RESET` 返回初始状态。

- [ ] **步骤 6：把庄家传入 reducer**

```ts
enqueue({
  type: 'INIT_GAME',
  hands: e.hands,
  wallRemaining: e.wallRemaining,
  dealer: e.dealer,
});
```

- [ ] **步骤 7：验证 GREEN**

运行：`npm test -- Client/src/state/gameReducer.test.ts`

运行：`npm run build --prefix Client`

预期：reducer 测试全部 PASS，Client 构建成功。

- [ ] **步骤 8：提交状态模型**

```bash
git add Client/src/state/gameReducer.ts Client/src/state/gameReducer.test.ts Client/src/hooks/useGameEngine.ts
git commit -m "让牌河归属和出牌权成为显式状态" -m "Constraint: 不修改引擎事件协议" -m "Rejected: 从日志反推牌河 | 碰杠撤牌容易产生双份状态" -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: 明杠和碰必须撤回来源玩家的末张弃牌" -m "Tested: gameReducer.test.ts; Client build" -m "Not-tested: 浏览器四向牌河" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 2：渲染四向牌河与中央出牌箭头

**文件：**
- 创建：`Client/src/components/TurnIndicator.tsx`
- 创建：`Client/src/components/TurnIndicator.module.css`
- 修改：`Client/src/components/DiscardPool.tsx`
- 修改：`Client/src/components/DiscardPool.module.css`
- 修改：`Client/src/components/GameTable.tsx`
- 修改：`Client/src/components/GameTable.module.css`
- 修改：`Client/src/components/OpponentArea.tsx`
- 修改：`Client/src/components/OpponentArea.module.css`

- [ ] **步骤 1：创建纯展示箭头组件**

```tsx
import type { PlayerId } from '@engine/types/game';
import styles from './TurnIndicator.module.css';

const LABELS: Record<PlayerId, string> = {
  0: '你正在出牌', 1: '玩家B正在出牌',
  2: '玩家C正在出牌', 3: '玩家D正在出牌',
};

export default function TurnIndicator({ player }: { player: PlayerId | null }) {
  if (player === null) return null;
  return (
    <div className={styles.indicator} aria-label={LABELS[player]}>
      <span className={`${styles.arrow} ${styles[`player${player}`]}`}>➤</span>
    </div>
  );
}
```

CSS 用同一个右向箭头旋转：玩家 0 `90deg`、玩家 1 `0deg`、玩家 2 `-90deg`、玩家 3 `180deg`。箭头用金黄色、text-shadow 和 opacity 脉冲，且 `pointer-events: none`。

- [ ] **步骤 2：让 DiscardPool 支持方向与最新牌高亮**

```ts
interface Props {
  cards: Card[];
  position: 'top' | 'right' | 'bottom' | 'left';
  highlightLast: boolean;
}
```

根节点组合 `styles.pool` 与 `styles[position]`。仅 `highlightLast && i === cards.length - 1` 使用 `styles.current`。

```css
.pool { display: grid; gap: 3px; padding: 6px; }
.top, .bottom { grid-template-columns: repeat(9, 32px); }
.left, .right { grid-template-columns: repeat(3, 32px); }
```

牌面保持 `32px × 43px`，不旋转；最新牌 outline 不改变尺寸。

- [ ] **步骤 3：在 GameTable 装配四家牌河**

```tsx
<div className={styles.center}>
  <div className={styles.discardTop}>
    <DiscardPool cards={top.discards} position="top" highlightLast={Boolean(top.lastDiscard)} />
  </div>
  <div className={styles.discardRight}>
    <DiscardPool cards={right.discards} position="right" highlightLast={Boolean(right.lastDiscard)} />
  </div>
  <div className={styles.discardBottom}>
    <DiscardPool cards={human.discards} position="bottom" highlightLast={Boolean(human.lastDiscard)} />
  </div>
  <div className={styles.discardLeft}>
    <DiscardPool cards={left.discards} position="left" highlightLast={Boolean(left.lastDiscard)} />
  </div>
  <div className={styles.turnCore}>
    <span className={styles.wallCount}>剩余 {state.wallRemaining} 张</span>
    <TurnIndicator player={state.currentPlayer} />
  </div>
  <LogPanel entries={state.logEntries} />
</div>
```

CSS 定位：top `top:8px; left:50%`，bottom `bottom:8px; left:50%`，left `left:12px; top:52%`，right `right:12px; top:52%`。四个牌河只用 translate 居中，不缩放；`.turnCore` 绝对居中并纵向排列剩余牌数与箭头；日志 z-index 高于牌河。

- [ ] **步骤 4：移除重复最近弃牌**

删除 `OpponentArea.tsx` 的 `player.lastDiscard` 图片，并删除 `.lastDiscard` 及左右覆盖样式；副露和手牌布局保持不变。

- [ ] **步骤 5：验证与提交界面**

运行：`npm run build --prefix Client`

运行：`npm test`

运行：`git diff --check`

预期：Client 构建成功，全部测试通过，diff 无空白错误。

```bash
git add Client/src/components/TurnIndicator.tsx Client/src/components/TurnIndicator.module.css Client/src/components/DiscardPool.tsx Client/src/components/DiscardPool.module.css Client/src/components/GameTable.tsx Client/src/components/GameTable.module.css Client/src/components/OpponentArea.tsx Client/src/components/OpponentArea.module.css
git commit -m "让四家牌河围绕当前出牌方向展开" -m "Constraint: 维持 1280x720 桌面横屏与现有牌面尺寸" -m "Rejected: 把侧家牌河塞进手牌轨道 | 会重新造成横屏裁切" -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: 四个牌河必须限制在中央 grid 轨道内" -m "Tested: Client build; npm test" -m "Not-tested: 浏览器完整对局" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 3：浏览器完整对局与视觉收尾

**文件：**
- 仅在验证发现问题时修改任务 1 或任务 2 已列文件。

- [ ] **步骤 1：运行最终自动化验证**

运行：`npm test`

运行：`npm run build`

运行：`npm run build --prefix Client`

预期：42 项现有测试加新增 reducer 测试全部通过，两套构建成功。

- [ ] **步骤 2：在 1280×720 实际跑完整一局**

确认庄家开局箭头、摸牌/碰/杠后的箭头、四家牌河归属、最新牌高亮、碰/明杠撤牌、日志展开避让、页面无滚动溢出、结算与“再来一局”。

- [ ] **步骤 3：检查浏览器与工作区**

读取浏览器 warning/error，预期无应用错误。运行 `git diff --check` 和 `git status --short`，恢复 Vitest 缓存等测试生成文件。

- [ ] **步骤 4：必要时以 TDD 修复回归**

状态问题先在 `gameReducer.test.ts` 增加失败用例再修复；纯 CSS 几何问题记录失败截图和元素尺寸后做最小修改。每次修复后重跑 Client build 和对应浏览器检查，并使用 Lore 提交。

- [ ] **步骤 5：最终审查**

审查从本计划基线提交到最终 HEAD，要求 Critical 和 Important 为零；处理阻塞问题后重新运行任务 3 步骤 1 的三条验证命令。
