# Web 人机对局交互与桌面布局修复实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 修复 Web 客户端纯过牌死锁、阶段误判和事件错序，并将 1280×720 桌面牌桌改造成无裁切、无操作遮挡的四向布局。

**架构：** 在客户端新增纯交互判定模块，统一生成提示模式、自动过牌和合法动作解析；Hook 负责按事件顺序驱动 reducer，组件只根据显式提示模式渲染。布局保持现有 React 组件边界，通过座位方向 CSS 和中央区域内定位完成四向牌桌。

**技术栈：** TypeScript、React 18、CSS Modules、Vite 5、Vitest 2

---

## 文件结构

- 创建 `Client/src/state/interaction.ts`：纯函数形式的提示模式、自动过牌和合法动作解析。
- 创建 `Client/src/state/interaction.test.ts`：交互判定回归测试。
- 创建 `Client/src/state/gameReducer.test.ts`：提示状态和碰杠展示状态回归测试。
- 修改 `vitest.config.ts`：收集 Client 纯逻辑测试。
- 修改 `Client/src/state/gameReducer.ts`：保存显式提示模式，修正杠牌状态同步。
- 修改 `Client/src/hooks/useGameEngine.ts`：自动过牌、顺序化动作请求、动作校验和定时器清理。
- 修改 `Client/src/components/ActionBar.tsx`：按提示模式渲染动作。
- 修改 `Client/src/components/PlayerHand.tsx`：只允许合法单击出牌。
- 修改 `Client/src/components/PlayerHand.module.css`：合法、禁用手牌反馈。
- 修改 `Client/src/components/GameTable.tsx`：四向布局装配和中央日志挂载。
- 修改 `Client/src/components/GameTable.module.css`：三列三行桌面骨架。
- 修改 `Client/src/components/OpponentArea.tsx`：添加座位方向类。
- 修改 `Client/src/components/OpponentArea.module.css`：左右手牌竖排与副露布局。
- 修改 `Client/src/components/DiscardPool.module.css`：固定当前弃牌尺寸。
- 修改 `Client/src/components/LogPanel.tsx`：默认折叠。
- 修改 `Client/src/components/LogPanel.module.css`：中央区域内右上角定位。

### 任务 1：建立客户端交互判定边界

**文件：**
- 创建：`Client/src/state/interaction.ts`
- 创建：`Client/src/state/interaction.test.ts`
- 修改：`vitest.config.ts`

- [ ] **步骤 1：编写失败的交互判定测试**

```ts
import { describe, expect, it } from 'vitest';
import type { Action } from '@engine/types/action';
import { getPromptMode, shouldAutoPass, resolveLegalAction } from './interaction';

describe('interaction', () => {
  it('只有 pass 时自动跳过', () => {
    expect(shouldAutoPass([{ type: 'pass' }])).toBe(true);
    expect(getPromptMode([{ type: 'pass' }])).toBe('response');
  });

  it('碰和过属于响应提示', () => {
    const actions: Action[] = [
      { type: 'peng', discard: { suit: 'wan', rank: 3 } },
      { type: 'pass' },
    ];
    expect(shouldAutoPass(actions)).toBe(false);
    expect(getPromptMode(actions)).toBe('response');
  });

  it('自摸胡和弃牌属于出牌提示', () => {
    expect(getPromptMode([
      { type: 'hu' },
      { type: 'discard', card: { suit: 'tong', rank: 9 } },
    ])).toBe('discard');
  });

  it('只解析合法且牌面一致的弃牌', () => {
    const available: Action[] = [
      { type: 'discard', card: { suit: 'tiao', rank: 6 } },
    ];
    expect(resolveLegalAction(available, {
      type: 'discard', card: { suit: 'tiao', rank: 6 },
    })).toEqual(available[0]);
    expect(resolveLegalAction(available, {
      type: 'discard', card: { suit: 'tiao', rank: 7 },
    })).toBeUndefined();
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npm test -- Client/src/state/interaction.test.ts`

预期：FAIL，提示无法解析 `./interaction` 或 Vitest 尚未收集 Client 测试。

- [ ] **步骤 3：配置测试收集并实现最小交互模块**

```ts
// Client/src/state/interaction.ts
import { cardEq } from '@engine/types/card';
import type { Action } from '@engine/types/action';

export type HumanPromptMode = 'discard' | 'response' | null;

export function getPromptMode(actions: Action[]): Exclude<HumanPromptMode, null> {
  return actions.some(action => action.type === 'pass') ? 'response' : 'discard';
}

export function shouldAutoPass(actions: Action[]): boolean {
  return actions.length === 1 && actions[0].type === 'pass';
}

export function resolveLegalAction(
  available: Action[],
  requested: Action,
): Action | undefined {
  return available.find(action => {
    if (action.type !== requested.type) return false;
    if (action.type === 'discard' && requested.type === 'discard') {
      return cardEq(action.card, requested.card);
    }
    if (action.type === 'bu_gang' && requested.type === 'bu_gang') {
      return cardEq(action.card, requested.card);
    }
    if (action.type === 'an_gang' && requested.type === 'an_gang') {
      return cardEq(action.cards[0], requested.cards[0]);
    }
    return true;
  });
}
```

将 `vitest.config.ts` 的 include 改为：

```ts
include: ['Engine/tests/**/*.test.ts', 'Client/src/**/*.test.ts'],
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npm test -- Client/src/state/interaction.test.ts`

预期：4 个测试全部 PASS。

- [ ] **步骤 5：提交交互判定边界**

```bash
git add vitest.config.ts Client/src/state/interaction.ts Client/src/state/interaction.test.ts
git commit -m "让客户端以合法动作集合驱动交互" -m "Constraint: 不新增测试依赖" -m "Rejected: 继续由组件猜测阶段 | 已导致纯过牌死锁" -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: pass 只能来自响应提示" -m "Tested: interaction.test.ts" -m "Not-tested: 浏览器完整对局" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 2：让 reducer 显式保存提示模式并正确同步杠牌

**文件：**
- 创建：`Client/src/state/gameReducer.test.ts`
- 修改：`Client/src/state/gameReducer.ts`

- [ ] **步骤 1：编写失败的 reducer 测试**

测试必须覆盖：

```ts
it('ACTION_REQUEST 保存 response 模式，ACTION_DONE 清理模式', () => {
  const requested = gameReducer(createInitialState(), {
    type: 'ACTION_REQUEST', player: 0,
    available: [{ type: 'pass' }], mode: 'response',
  });
  expect(requested.promptMode).toBe('response');
  expect(gameReducer(requested, { type: 'ACTION_DONE' }).promptMode).toBeNull();
});

it('明杠从手牌扣三张并加入杠区', () => {
  const state = makePlayingStateWithHumanCards(wan3, wan3, wan3, wan7);
  const next = gameReducer(state, {
    type: 'GANG', player: 0, card: wan3, gangType: 'ming',
  });
  expect(next.players[0].handCount).toBe(1);
  expect(next.players[0].hand).toEqual([wan7]);
  expect(next.players[0].gangEntries[0].type).toBe('ming');
});

it('补杠移除一张手牌和原碰牌组', () => {
  const state = makePlayingStateWithPengAndHand(wan3, wan3);
  const next = gameReducer(state, {
    type: 'GANG', player: 0, card: wan3, gangType: 'bu',
  });
  expect(next.players[0].handCount).toBe(0);
  expect(next.players[0].pengCards).toHaveLength(0);
  expect(next.players[0].gangEntries[0].type).toBe('bu');
});
```

- [ ] **步骤 2：运行测试确认失败**

运行：`npm test -- Client/src/state/gameReducer.test.ts`

预期：FAIL，缺少 `promptMode`，且明杠/补杠断言不成立。

- [ ] **步骤 3：实现提示模式与精确删牌**

- `UIState` 增加 `promptMode: HumanPromptMode`。
- `ACTION_REQUEST` 增加 `mode: Exclude<HumanPromptMode, null>`。
- `ACTION_DONE`、`SETTLE`、`RESET` 清理提示模式。
- 新增文件内私有函数 `removeMatchingCards(hand, card, count)`，暗杠删 4、明杠删 3、补杠删 1。
- 补杠从 `pengCards` 中删除对应三张牌。

- [ ] **步骤 4：运行 reducer 和交互测试**

运行：`npm test -- Client/src/state/gameReducer.test.ts Client/src/state/interaction.test.ts`

预期：全部 PASS。

- [ ] **步骤 5：提交 reducer 修复**

```bash
git add Client/src/state/gameReducer.ts Client/src/state/gameReducer.test.ts
git commit -m "保持客户端提示与副露状态一致" -m "Constraint: reducer 继续保持纯函数" -m "Rejected: 在组件内修正手牌数 | 会形成第二份状态规则" -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: 明杠扣三张，补杠替换原碰牌组" -m "Tested: gameReducer.test.ts; interaction.test.ts" -m "Not-tested: 浏览器副露布局" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 3：修复 Hook 的自动过牌、事件时序与动作校验

**文件：**
- 修改：`Client/src/hooks/useGameEngine.ts`
- 修改：`Client/src/state/interaction.test.ts`

- [ ] **步骤 1：补充失败测试锁定非法响应**

在 `interaction.test.ts` 增加：响应动作集合不能解析 `discard`，出牌动作集合不能解析 `pass`；暗杠和补杠必须牌面一致。

- [ ] **步骤 2：运行测试确认新增断言失败或暴露比较缺口**

运行：`npm test -- Client/src/state/interaction.test.ts`

预期：新增断言在比较逻辑不完整时 FAIL。

- [ ] **步骤 3：实现 Hook 数据流**

```ts
engine.on('action:request', e => {
  if (e.player !== 0) return;
  if (shouldAutoPass(e.available)) {
    engine.play(0, { type: 'pass' });
    return;
  }
  enqueue({
    type: 'ACTION_REQUEST',
    player: e.player,
    available: e.available,
    mode: getPromptMode(e.available),
  });
});
```

`performAction` 使用 `resolveLegalAction(state.availableActions, action)`；找不到合法动作时直接返回。成功时 dispatch `ACTION_DONE`，再把解析出的引擎原始动作传给 `engine.play`。

使用 `useEffect` 在卸载时清除 timer 和 queue。返回值中移除 `selectCard`。

- [ ] **步骤 4：运行客户端纯逻辑测试和 TypeScript 构建**

运行：`npm test -- Client/src/state/interaction.test.ts Client/src/state/gameReducer.test.ts`

运行：`npm run build --prefix Client`

预期：测试 PASS，客户端构建暂时可能因组件仍使用旧 Hook 接口而 FAIL；失败位置应仅限 `GameTable`/`PlayerHand` 接口，作为下一任务的预期红灯。

- [ ] **步骤 5：暂不提交跨组件红灯状态**

保持修改，任务 4 完成组件接口后一起提交，避免提交无法构建的中间态。

### 任务 4：实现阶段明确的操作条与单击合法出牌

**文件：**
- 修改：`Client/src/components/ActionBar.tsx`
- 修改：`Client/src/components/PlayerHand.tsx`
- 修改：`Client/src/components/PlayerHand.module.css`
- 修改：`Client/src/components/GameTable.tsx`
- 修改：`Client/src/hooks/useGameEngine.ts`

- [ ] **步骤 1：修改 `ActionBar` 接口与渲染分支**

接口增加 `promptMode: HumanPromptMode`。`response` 分支渲染胡、碰、明杠和固定“过”；`discard` 分支渲染胡、暗杠、补杠、报听，不显示“过”。动作按钮直接使用 `availableActions` 中的原动作对象。

- [ ] **步骤 2：修改 `PlayerHand` 为合法单击出牌**

组件接口改为：

```ts
interface Props {
  hand: Card[];
  lastDrawnIndex: number | null;
  canDiscard: boolean;
  legalDiscards: DiscardAction[];
  onDiscard: (action: DiscardAction) => void;
}
```

仅当牌面存在于 `legalDiscards` 时绑定点击；不可用时添加 `disabled` 类并移除 hover/指针反馈。

- [ ] **步骤 3：更新 `GameTable` 装配**

- 移除 `selectCard` 和 `selectedCardIndex` 相关分支。
- `canDiscard = state.waitingForHuman && state.promptMode === 'discard'`。
- 从 `availableActions` 过滤 `DiscardAction[]` 传入手牌。
- 响应模式中点击手牌不执行任何动作。

- [ ] **步骤 4：运行测试与客户端构建**

运行：`npm test -- Client/src/state/interaction.test.ts Client/src/state/gameReducer.test.ts`

运行：`npm run build --prefix Client`

预期：全部 PASS，TypeScript 和 Vite 构建成功。

- [ ] **步骤 5：提交完整交互修复**

```bash
git add Client/src/hooks/useGameEngine.ts Client/src/components/ActionBar.tsx Client/src/components/PlayerHand.tsx Client/src/components/PlayerHand.module.css Client/src/components/GameTable.tsx Client/src/state/interaction.test.ts
git commit -m "让人类操作只在正确桌面状态出现" -m "Constraint: 保留单击合法手牌立即出牌" -m "Rejected: 所有响应都暂停玩家 | 纯 pass 会造成无意义打断" -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: 动作请求必须与前序视觉事件使用同一队列" -m "Tested: client state tests; Client production build" -m "Not-tested: 1280x720 完整对局" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 5：实现四向桌面布局与无覆盖日志

**文件：**
- 修改：`Client/src/components/GameTable.tsx`
- 修改：`Client/src/components/GameTable.module.css`
- 修改：`Client/src/components/OpponentArea.tsx`
- 修改：`Client/src/components/OpponentArea.module.css`
- 修改：`Client/src/components/DiscardPool.module.css`
- 修改：`Client/src/components/LogPanel.tsx`
- 修改：`Client/src/components/LogPanel.module.css`

- [ ] **步骤 1：重组中央区域**

将 `wallCount`、`DiscardPool` 和 `LogPanel` 放入 `.center`；删除独立 `.poolArea` Grid 区域。

- [ ] **步骤 2：实现三列三行牌桌骨架**

```css
.table {
  display: grid;
  grid-template-columns: clamp(88px, 9vw, 116px) minmax(0, 1fr) clamp(88px, 9vw, 116px);
  grid-template-rows: 76px minmax(0, 1fr) 132px;
  grid-template-areas:
    ". top ."
    "left center right"
    "hand hand hand";
}
```

`.center` 设置 `position:relative; min-width:0; min-height:0`，人类操作区固定底部且预留按钮高度。

- [ ] **步骤 3：实现座位方向样式**

`OpponentArea` 根元素同时添加 `top/left/right` 类。上家横排；左右玩家改为纵向布局，牌背以负 margin 轻微叠放，副露向中央侧展开，全部内容限制在侧边 Grid 轨道内。

- [ ] **步骤 4：稳定弃牌池与日志**

- `.current` 与 `.tile` 使用相同宽高，当前牌只增加 outline 和 glow。
- 日志默认 `expanded=false`。
- 日志改为 `.center` 内 `position:absolute; top:8px; right:8px`，展开后限制 `max-height` 并内部滚动。

- [ ] **步骤 5：客户端构建验证**

运行：`npm run build --prefix Client`

预期：TypeScript 和 Vite 生产构建成功。

- [ ] **步骤 6：提交布局修复**

```bash
git add Client/src/components/GameTable.tsx Client/src/components/GameTable.module.css Client/src/components/OpponentArea.tsx Client/src/components/OpponentArea.module.css Client/src/components/DiscardPool.module.css Client/src/components/LogPanel.tsx Client/src/components/LogPanel.module.css
git commit -m "让四个座位在桌面横屏中保持清晰可见" -m "Constraint: 优先保证 1280x720 及更大桌面横屏" -m "Rejected: 缩小横排侧家 | 碰杠后仍可能溢出" -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: 中央列必须保持 minmax(0, 1fr)" -m "Tested: Client production build" -m "Not-tested: 浏览器完整对局" -m "Co-authored-by: OmX <omx@oh-my-codex.dev>"
```

### 任务 6：完整验证与收尾

**文件：**
- 仅在验证发现回归时修改对应任务文件。

- [ ] **步骤 1：运行全量自动化验证**

运行：`npm test`

运行：`npm run build`

运行：`npm run build --prefix Client`

预期：全部成功；测试数量包含现有 29 个引擎测试和新增客户端测试。

- [ ] **步骤 2：在 1280×720 浏览器完成一整局**

验收记录：

- AI 出牌后只有 pass 时自动继续。
- 人类回合单击合法牌立即出牌。
- 出现碰、杠、胡时先看到对应弃牌，再看到操作按钮。
- 响应状态点击手牌无效果。
- 左右玩家牌背、副露与最近弃牌无视口外元素。
- 日志折叠/展开不覆盖人类手牌和操作条。
- 当前弃牌高亮不改变网格尺寸。
- 结算弹窗和“再来一局”可用。

- [ ] **步骤 3：检查浏览器和工作区**

读取浏览器 error/warn 日志，预期为空。运行 `git diff --check` 和 `git status --short`，恢复测试产生的缓存文件，只保留预期源码修改或干净工作区。

- [ ] **步骤 4：必要时提交验证期修复**

若浏览器验证发现问题，先增加最小回归测试，再修复并用 Lore 消息提交；没有修复则不创建空提交。

- [ ] **步骤 5：最终报告**

报告实际完成的对局结果、浏览器视口、测试数量、三项构建结果、修改文件和已知剩余风险。
