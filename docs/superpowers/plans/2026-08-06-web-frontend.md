# Web 前端实现计划

> **面向 AI 代理的工作者：** 使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 构建单人对战 AI 的麻将牌桌 Web 前端，React + Vite + TypeScript，PNG 牌面渲染。

**架构：** `useGameEngine` Hook 桥接 `Engine/GameEngine` 事件到 React 状态，GameTable 组件布局 4 人牌桌，PlayerHand 接受人类输入，ActionBar 发送动作回引擎。

**技术栈：** React 18 + TypeScript + Vite + CSS Modules

---

### 任务 1：初始化 Vite + React 项目骨架

**文件：**
- 创建：`Client/package.json`
- 创建：`Client/tsconfig.json`
- 创建：`Client/tsconfig.node.json`
- 创建：`Client/vite.config.ts`
- 创建：`Client/index.html`
- 创建：`Client/src/main.tsx`
- 创建：`Client/src/App.tsx`

**说明：** 在 `Client/` 下初始化独立 Vite 项目，使得 Engine 和 Client 各自独立可构建。需要特别注意 `Engine/` 的引用方式——通过 tsconfig paths 指向上级目录。

- [ ] **步骤 1：创建 Client/package.json**

```json
{
  "name": "rzmajiang-client",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.4.0",
    "vite": "^5.4.0"
  }
}
```

- [ ] **步骤 2：创建 Client/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "jsx": "react-jsx",
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "paths": {
      "@engine/*": ["../Engine/*"]
    },
    "baseUrl": "."
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **步骤 3：创建 Client/tsconfig.node.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "skipLibCheck": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **步骤 4：创建 Client/vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, '../Engine'),
    },
  },
});
```

- [ ] **步骤 5：创建 Client/index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>贵州捉鸡麻将</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **步骤 6：创建 Client/src/main.tsx**

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **步骤 7：创建 Client/src/App.tsx**（占位）

```typescript
export default function App() {
  return (
    <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
      <h1>🀄 贵州捉鸡麻将</h1>
      <p>加载中...</p>
    </div>
  );
}
```

- [ ] **步骤 8：安装依赖并验证**

```bash
cd Client && npm install && npm run dev
```

验证：浏览器打开 localhost 能看到 "🀄 贵州捉鸡麻将" 标题。

---

### 任务 2：生成牌背面图

**文件：**
- 创建：`Client/public/tiles/mahjong_tiles/back.png`
- 创建：`Client/scripts/generate-back.mjs`（临时脚本，用完可删）

- [ ] **步骤 1：创建 Canvas 生成脚本**

```javascript
// Client/scripts/generate-back.mjs
import { createCanvas } from 'canvas';

const w = 192, h = 256;
const canvas = createCanvas(w, h);
const ctx = canvas.getContext('2d');

// 牌底色（深绿色）
ctx.fillStyle = '#1a5c2a';
ctx.fillRect(0, 0, w, h);

// 边框
ctx.strokeStyle = '#ffd700';
ctx.lineWidth = 4;
ctx.strokeRect(4, 4, w - 8, h - 8);

// 内框
ctx.strokeStyle = '#ffd700';
ctx.lineWidth = 2;
ctx.strokeRect(12, 12, w - 24, h - 24);

// 中心文字
ctx.fillStyle = '#ffd700';
ctx.font = 'bold 28px sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('麻', w / 2, h / 2 - 16);
ctx.fillText('将', w / 2, h / 2 + 20);

import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, '..', 'public', 'tiles', 'mahjong_tiles', 'back.png');
writeFileSync(outPath, canvas.toBuffer('image/png'));
console.log('Generated back.png');
```

- [ ] **步骤 2：安装 canvas 依赖并运行脚本**

```bash
cd Client && npm install --save-dev canvas && node scripts/generate-back.mjs
```

验证：`ls -la Client/public/tiles/mahjong_tiles/back.png` 文件存在。

---

### 任务 3：tileMap.ts 工具函数

**文件：**
- 创建：`Client/src/utils/tileMap.ts`

- [ ] **步骤 1：创建 Client/src/utils/tileMap.ts**

```typescript
import type { Card } from '@engine/types/card';

const BASE = '/tiles/mahjong_tiles';

/** Card → PNG 文件名 */
export function tileImage(card: Card): string {
  return `${BASE}/${card.rank}${card.suit}.png`;
}

/** 牌背面图 */
export function tileBack(): string {
  return `${BASE}/back.png`;
}
```

---

### 任务 4：gameReducer.ts 状态管理

**文件：**
- 创建：`Client/src/state/gameReducer.ts`

- [ ] **步骤 1：创建 Client/src/state/gameReducer.ts**

```typescript
import type { Card } from '@engine/types/card';
import type { Action } from '@engine/types/action';
import type { PlayerId, GangEntry, SettlementResult } from '@engine/types/game';

export interface PlayerView {
  id: PlayerId;
  name: string;
  handCount: number;
  hand: Card[] | null;
  pengCards: Card[];
  gangEntries: GangEntry[];
  lastDiscard: Card | null;
  isHuman: boolean;
}

export interface UIState {
  phase: 'idle' | 'dealing' | 'playing' | 'settlement';
  players: PlayerView[];
  selectedCardIndex: number | null;
  availableActions: Action[];
  waitingForHuman: boolean;
  discardPool: Card[];
  wallRemaining: number;
  settlement: SettlementResult | null;
}

export type UIAction =
  | { type: 'INIT_GAME'; hands: Record<PlayerId, Card[]>; wallRemaining: number }
  | { type: 'DRAW'; player: PlayerId; card: Card }
  | { type: 'DISCARD'; player: PlayerId; card: Card }
  | { type: 'PENG'; player: PlayerId; card: Card }
  | { type: 'GANG'; player: PlayerId; card: Card; gangType: string }
  | { type: 'ACTION_REQUEST'; player: PlayerId; available: Action[] }
  | { type: 'SELECT_CARD'; index: number | null }
  | { type: 'ACTION_DONE' }
  | { type: 'SETTLE'; result: SettlementResult };

export function createInitialState(): UIState {
  const names = ['你', '玩家B', '玩家C', '玩家D'];
  return {
    phase: 'idle',
    players: [0, 1, 2, 3].map(id => ({
      id: id as PlayerId,
      name: names[id],
      handCount: 0,
      hand: null,
      pengCards: [],
      gangEntries: [],
      lastDiscard: null,
      isHuman: id === 0,
    })),
    selectedCardIndex: null,
    availableActions: [],
    waitingForHuman: false,
    discardPool: [],
    wallRemaining: 108,
    settlement: null,
  };
}

export function gameReducer(state: UIState, action: UIAction): UIState {
  switch (action.type) {
    case 'INIT_GAME': {
      const players = state.players.map(p => {
        const hand = action.hands[p.id];
        return {
          ...p,
          handCount: hand.length,
          hand: p.isHuman ? [...hand] : null,
          pengCards: [],
          gangEntries: [],
          lastDiscard: null,
        };
      });
      return {
        ...state,
        phase: 'playing',
        players,
        wallRemaining: action.wallRemaining,
        discardPool: [],
        selectedCardIndex: null,
        waitingForHuman: false,
        settlement: null,
      };
    }

    case 'DRAW': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return p;
        const newHand = p.hand ? [...p.hand, action.card] : null;
        return { ...p, handCount: p.handCount + 1, hand: newHand };
      });
      return { ...state, players, wallRemaining: state.wallRemaining - 1 };
    }

    case 'DISCARD': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return { ...p, lastDiscard: null };
        let newHand: Card[] | null = null;
        if (p.hand) {
          const idx = p.hand.findIndex(
            c => c.suit === action.card.suit && c.rank === action.card.rank
          );
          if (idx >= 0) {
            newHand = [...p.hand.slice(0, idx), ...p.hand.slice(idx + 1)];
          }
        }
        return {
          ...p,
          handCount: p.handCount - 1,
          hand: newHand,
          lastDiscard: action.card,
        };
      });
      return {
        ...state,
        players,
        discardPool: [...state.discardPool, action.card],
      };
    }

    case 'PENG': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return p;
        let newHand: Card[] | null = null;
        if (p.hand) {
          let removed = 0;
          newHand = p.hand.filter(c => {
            if (removed < 2 && c.suit === action.card.suit && c.rank === action.card.rank) {
              removed++;
              return false;
            }
            return true;
          });
        }
        return {
          ...p,
          handCount: p.handCount - 2,
          hand: newHand,
          pengCards: [...p.pengCards, action.card, action.card, action.card],
        };
      });
      return {
        ...state,
        players,
        discardPool: state.discardPool.slice(0, -1),
      };
    }

    case 'GANG': {
      const players = state.players.map(p => {
        if (p.id !== action.player) return p;
        const isAnGang = action.gangType === 'an';
        let newHand: Card[] | null = null;
        if (p.hand) {
          if (isAnGang) {
            let removed = 0;
            newHand = p.hand.filter(c => {
              if (removed < 4 && c.suit === action.card.suit && c.rank === action.card.rank) {
                removed++;
                return false;
              }
              return true;
            });
          } else {
            let removed = 0;
            newHand = p.hand.filter(c => {
              if (removed < 1 && c.suit === action.card.suit && c.rank === action.card.rank) {
                removed++;
                return false;
              }
              return true;
            });
          }
        }
        const count = isAnGang ? 4 : 1;
        return {
          ...p,
          handCount: p.handCount - count,
          hand: newHand,
          gangEntries: [
            ...p.gangEntries,
            { cards: [action.card, action.card, action.card, action.card], type: action.gangType as any },
          ],
        };
      });
      return {
        ...state,
        players,
        ...(action.gangType !== 'an' ? { discardPool: state.discardPool.slice(0, -1) } : {}),
      };
    }

    case 'ACTION_REQUEST': {
      return {
        ...state,
        availableActions: action.player === 0 ? action.available : [],
        waitingForHuman: action.player === 0,
      };
    }

    case 'SELECT_CARD': {
      return { ...state, selectedCardIndex: action.index };
    }

    case 'ACTION_DONE': {
      return { ...state, waitingForHuman: false, availableActions: [], selectedCardIndex: null };
    }

    case 'SETTLE': {
      return { ...state, phase: 'settlement', settlement: action.result, waitingForHuman: false };
    }

    default:
      return state;
  }
}
```

---

### 任务 5：useGameEngine Hook

**文件：**
- 创建：`Client/src/hooks/useGameEngine.ts`

- [ ] **步骤 1：创建 Client/src/hooks/useGameEngine.ts**

```typescript
import { useRef, useReducer, useCallback } from 'react';
import { GameEngine, RandomAI } from '@engine/engine';
import type { AIController } from '@engine/engine';
import type { PlayerId } from '@engine/types/game';
import type { Action } from '@engine/types/action';
import type { GameEvent } from '@engine/types/event';
import { gameReducer, createInitialState, type UIState } from '../state/gameReducer';

export function useGameEngine(): {
  state: UIState;
  selectCard: (index: number | null) => void;
  performAction: (action: Action) => void;
  startNewGame: () => void;
} {
  const engineRef = useRef<GameEngine | null>(null);
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);

  const initEngine = useCallback(() => {
    const engine = new GameEngine();
    engineRef.current = engine;

    // 注册 3 个 AI
    for (let i = 1; i < 4; i++) {
      engine.setAI(i as PlayerId, new RandomAI());
    }

    // 监听事件
    engine.on('game:start', (e: GameEvent & { type: 'game:start' }) => {
      dispatch({ type: 'INIT_GAME', hands: e.hands, wallRemaining: e.wallRemaining });
    });

    engine.on('draw', (e: GameEvent & { type: 'draw' }) => {
      dispatch({ type: 'DRAW', player: e.player, card: e.card });
    });

    engine.on('discard', (e: GameEvent & { type: 'discard' }) => {
      dispatch({ type: 'DISCARD', player: e.player, card: e.card });
    });

    engine.on('peng', (e: GameEvent & { type: 'peng' }) => {
      dispatch({ type: 'PENG', player: e.player, card: e.card });
    });

    engine.on('gang', (e: GameEvent & { type: 'gang' }) => {
      dispatch({ type: 'GANG', player: e.player, card: e.card, gangType: e.gangType });
    });

    engine.on('action:request', (e: GameEvent & { type: 'action:request' }) => {
      dispatch({ type: 'ACTION_REQUEST', player: e.player, available: e.available });
    });

    engine.on('game:over', (e: GameEvent & { type: 'game:over' }) => {
      dispatch({ type: 'SETTLE', result: e.result });
    });

    return engine;
  }, []);

  const startNewGame = useCallback(() => {
    const engine = engineRef.current ?? initEngine();
    dispatch(createInitialState());
    engine.start();
  }, [initEngine]);

  const selectCard = useCallback((index: number | null) => {
    dispatch({ type: 'SELECT_CARD', index });
  }, []);

  const performAction = useCallback((action: Action) => {
    const engine = engineRef.current;
    if (!engine) return;
    dispatch({ type: 'ACTION_DONE' });
    engine.play(0 as PlayerId, action);
  }, []);

  return { state, selectCard, performAction, startNewGame };
}
```

---

### 任务 6：PlayerHand 组件

**文件：**
- 创建：`Client/src/components/PlayerHand.tsx`
- 创建：`Client/src/components/PlayerHand.module.css`

- [ ] **步骤 1：创建 Client/src/components/PlayerHand.module.css**

```css
.hand {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 2px;
  padding: 8px 0;
}

.tile {
  width: 56px;
  height: 75px;
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.15s;
  border: 2px solid transparent;
  user-select: none;
}

.tile:hover {
  transform: translateY(-8px);
}

.selected {
  transform: translateY(-12px) !important;
  border-color: #ffd700;
  box-shadow: 0 4px 16px rgba(255, 215, 0, 0.5);
}
```

- [ ] **步骤 2：创建 Client/src/components/PlayerHand.tsx**

```typescript
import { tileImage } from '../utils/tileMap';
import type { Card } from '@engine/types/card';
import styles from './PlayerHand.module.css';

interface Props {
  hand: Card[];
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
}

export default function PlayerHand({ hand, selectedIndex, onSelect }: Props) {
  return (
    <div className={styles.hand}>
      {hand.map((card, i) => (
        <img
          key={`${card.suit}${card.rank}-${i}`}
          src={tileImage(card)}
          alt={`${card.rank}${card.suit}`}
          className={`${styles.tile} ${selectedIndex === i ? styles.selected : ''}`}
          onClick={() => onSelect(selectedIndex === i ? null : i)}
          draggable={false}
        />
      ))}
    </div>
  );
}
```

---

### 任务 7：OpponentArea 组件

**文件：**
- 创建：`Client/src/components/OpponentArea.tsx`
- 创建：`Client/src/components/OpponentArea.module.css`

- [ ] **步骤 1：创建 Client/src/components/OpponentArea.module.css**

```css
.opponent {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
}

.name {
  font-size: 14px;
  color: #ccc;
  min-width: 48px;
  text-align: center;
}

.handBacks {
  display: flex;
  gap: 1px;
}

.backTile {
  width: 32px;
  height: 43px;
  border-radius: 2px;
}

.melds {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.meldTile {
  width: 32px;
  height: 43px;
  border-radius: 2px;
}

.lastDiscard {
  width: 48px;
  height: 64px;
  border-radius: 4px;
  border: 2px solid #ff6600;
}
```

- [ ] **步骤 2：创建 Client/src/components/OpponentArea.tsx**

```typescript
import { tileImage, tileBack } from '../utils/tileMap';
import type { PlayerView } from '../state/gameReducer';
import styles from './OpponentArea.module.css';

interface Props {
  player: PlayerView;
  position: 'top' | 'left' | 'right';
}

export default function OpponentArea({ player, position }: Props) {
  return (
    <div className={styles.opponent}>
      <span className={styles.name}>{player.name}</span>
      <div className={styles.handBacks}>
        {Array.from({ length: player.handCount }).map((_, i) => (
          <img key={i} src={tileBack()} className={styles.backTile} draggable={false} />
        ))}
      </div>
      <div className={styles.melds}>
        {player.pengCards.map((c, i) => (
          <img key={`p-${i}`} src={tileImage(c)} className={styles.meldTile} draggable={false} />
        ))}
        {player.gangEntries.map((g, gi) =>
          g.cards.slice(0, 1).map((c, ci) => (
            <img key={`g-${gi}-${ci}`} src={tileImage(c)} className={styles.meldTile} draggable={false} />
          ))
        )}
      </div>
      {player.lastDiscard && (
        <img src={tileImage(player.lastDiscard)} className={styles.lastDiscard} draggable={false} />
      )}
    </div>
  );
}
```

---

### 任务 8：DiscardPool + ActionBar 组件

**文件：**
- 创建：`Client/src/components/DiscardPool.tsx`
- 创建：`Client/src/components/DiscardPool.module.css`
- 创建：`Client/src/components/ActionBar.tsx`
- 创建：`Client/src/components/ActionBar.module.css`

- [ ] **步骤 1：DiscardPool.tsx + CSS**

```css
/* DiscardPool.module.css */
.pool {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 3px;
  padding: 8px;
  max-width: 320px;
  min-height: 60px;
}

.tile {
  width: 32px;
  height: 43px;
  border-radius: 2px;
}

.current {
  width: 52px;
  height: 69px;
  border-radius: 4px;
  border: 2px solid #fff;
  animation: pulse 0.6s infinite alternate;
}

@keyframes pulse {
  from { box-shadow: 0 0 4px rgba(255,255,255,0.3); }
  to { box-shadow: 0 0 12px rgba(255,255,255,0.6); }
}
```

```typescript
// DiscardPool.tsx
import { tileImage } from '../utils/tileMap';
import type { Card } from '@engine/types/card';
import styles from './DiscardPool.module.css';

interface Props {
  cards: Card[];
}

export default function DiscardPool({ cards }: Props) {
  return (
    <div className={styles.pool}>
      {cards.map((card, i) => {
        const isLast = i === cards.length - 1;
        return (
          <img
            key={i}
            src={tileImage(card)}
            className={isLast ? styles.current : styles.tile}
            draggable={false}
          />
        );
      })}
    </div>
  );
}
```

- [ ] **步骤 2：ActionBar.tsx + CSS**

```css
/* ActionBar.module.css */
.bar {
  display: flex;
  gap: 12px;
  justify-content: center;
  padding: 12px 0;
}

.btn {
  padding: 10px 28px;
  font-size: 16px;
  font-weight: bold;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.confirm {
  background: #4caf50;
  color: #fff;
}

.confirm:disabled {
  background: #555;
  cursor: not-allowed;
}

.action {
  background: #ff9800;
  color: #fff;
}

.pass {
  background: #666;
  color: #fff;
}
```

```typescript
// ActionBar.tsx
import type { Action } from '@engine/types/action';
import { cardName } from '@engine/types/card';
import styles from './ActionBar.module.css';

interface Props {
  availableActions: Action[];
  waitingForHuman: boolean;
  selectedCardIndex: number | null;
  onAction: (action: Action) => void;
  onConfirmDiscard: (cardIndex: number) => void;
}

export default function ActionBar({
  availableActions,
  waitingForHuman,
  selectedCardIndex,
  onAction,
  onConfirmDiscard,
}: Props) {
  if (!waitingForHuman) return null;

  const hasHu = availableActions.some(a => a.type === 'hu');
  const hasPeng = availableActions.some(a => a.type === 'peng');
  const hasMingGang = availableActions.some(a => a.type === 'ming_gang');

  // 响应阶段：显示胡/碰/杠/过
  if (hasHu || hasPeng || hasMingGang) {
    return (
      <div className={styles.bar}>
        {hasHu && (
          <button className={`${styles.btn} ${styles.action}`} onClick={() => onAction({ type: 'hu' })}>
            胡
          </button>
        )}
        {hasPeng && (
          <button
            className={`${styles.btn} ${styles.action}`}
            onClick={() => {
              const pa = availableActions.find(a => a.type === 'peng');
              if (pa) onAction(pa);
            }}
          >
            碰
          </button>
        )}
        {hasMingGang && (
          <button
            className={`${styles.btn} ${styles.action}`}
            onClick={() => {
              const ga = availableActions.find(a => a.type === 'ming_gang');
              if (ga) onAction(ga);
            }}
          >
            杠
          </button>
        )}
        <button className={`${styles.btn} ${styles.pass}`} onClick={() => onAction({ type: 'pass' })}>
          过
        </button>
      </div>
    );
  }

  // 出牌阶段：确认出牌 + 暗杠/补杠
  const hasAnGang = availableActions.some(a => a.type === 'an_gang');
  const hasBuGang = availableActions.some(a => a.type === 'bu_gang');

  return (
    <div className={styles.bar}>
      <button
        className={`${styles.btn} ${styles.confirm}`}
        disabled={selectedCardIndex === null}
        onClick={() => selectedCardIndex !== null && onConfirmDiscard(selectedCardIndex)}
      >
        出牌
      </button>
      {hasAnGang && (
        <button
          className={`${styles.btn} ${styles.action}`}
          onClick={() => {
            const ag = availableActions.find(a => a.type === 'an_gang');
            if (ag) onAction(ag);
          }}
        >
          暗杠
        </button>
      )}
      {hasBuGang && (
        <button
          className={`${styles.btn} ${styles.action}`}
          onClick={() => {
            const bg = availableActions.find(a => a.type === 'bu_gang');
            if (bg) onAction(bg);
          }}
        >
          补杠
        </button>
      )}
    </div>
  );
}
```

---

### 任务 9：SettlementModal 组件

**文件：**
- 创建：`Client/src/components/SettlementModal.tsx`
- 创建：`Client/src/components/SettlementModal.module.css`

- [ ] **步骤 1：SettlementModal.module.css**

```css
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal {
  background: #1a1a2e;
  border: 2px solid #ffd700;
  border-radius: 16px;
  padding: 32px;
  max-width: 480px;
  width: 90%;
  color: #fff;
  font-size: 15px;
  line-height: 1.8;
}

.title {
  text-align: center;
  font-size: 24px;
  margin-bottom: 16px;
  color: #ffd700;
}

.section {
  margin: 12px 0;
  padding: 8px 0;
  border-top: 1px solid #333;
}

.row {
  display: flex;
  justify-content: space-between;
}

.btn {
  display: block;
  margin: 20px auto 0;
  padding: 12px 48px;
  font-size: 18px;
  background: #4caf50;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
```

- [ ] **步骤 2：SettlementModal.tsx**

```typescript
import type { SettlementResult } from '@engine/types/game';
import type { PlayerId } from '@engine/types/game';
import styles from './SettlementModal.module.css';

const PATTERN_NAMES: Record<string, string> = {
  normal: '小牌', da_dui_zi: '大对子', qing_yi_se: '清一色',
  qi_dui: '七对', long_qi_dui: '龙七对', tian_hu: '天胡',
  di_hu: '地胡', bao_ting_hu: '报听胡', sha_bao_hu: '杀报胡',
};

const SPECIAL_NAMES: Record<string, string> = {
  qiang_gang: '抢杠胡', gang_shang_hua: '杠上花',
  gang_shang_pao: '杠上炮', tong_xing_zheng: '通行证',
};

const PLAYER_NAME = ['你', '玩家B', '玩家C', '玩家D'];

interface Props {
  result: SettlementResult;
  onNewGame: () => void;
}

export default function SettlementModal({ result, onNewGame }: Props) {
  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.title}>
          {result.huPlayer !== null ? '🎉 胡牌！' : '流局'}
        </div>

        {result.huPlayer !== null && (
          <>
            <div className={styles.section}>
              <div>胡牌者：{PLAYER_NAME[result.huPlayer]}</div>
              <div>方式：{result.paymentType === 'zimo' ? '自摸' : '点炮'}</div>
              {result.dianPaoPlayer !== undefined && (
                <div>点炮：{PLAYER_NAME[result.dianPaoPlayer]}</div>
              )}
              <div>牌型：{result.patterns.map(p => PATTERN_NAMES[p] ?? p).join(' + ')}</div>
              {result.specialHu.length > 0 && (
                <div>特殊：{result.specialHu.map(s => SPECIAL_NAMES[s] ?? s).join(' + ')}</div>
              )}
              <div>牌型分：{result.finalPatternScore}</div>
            </div>
          </>
        )}

        <div className={styles.section}>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>玩家明细：</div>
          {([0, 1, 2, 3] as PlayerId[]).map(id => {
            const ji = result.jiScores[id];
            const gang = result.gangScores[id];
            const total = result.totals[id];
            const ting = result.tingStatus[id] ? '听牌' : '未听';
            return (
              <div key={id} className={styles.row}>
                <span>{PLAYER_NAME[id]}</span>
                <span>鸡{ji >= 0 ? '+' : ''}{ji} 杠{gang >= 0 ? '+' : ''}{gang} {ting} 净额 {total >= 0 ? '+' : ''}{total}</span>
              </div>
            );
          })}
        </div>

        <div className={styles.section}>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>收付明细：</div>
          {result.pairResults.filter(p => p.amount !== 0).map((p, i) => (
            <div key={i} className={styles.row}>
              <span>{PLAYER_NAME[p.from]} → {PLAYER_NAME[p.to]}</span>
              <span>{p.amount}分</span>
            </div>
          ))}
          {result.pairResults.every(p => p.amount === 0) && <div>无</div>}
        </div>

        <button className={styles.btn} onClick={onNewGame}>再来一局</button>
      </div>
    </div>
  );
}
```

---

### 任务 10：GameTable + App 组装

**文件：**
- 修改：`Client/src/App.tsx`（覆盖占位）
- 创建：`Client/src/components/GameTable.tsx`
- 创建：`Client/src/components/GameTable.module.css`
- 创建：`Client/src/App.module.css`

- [ ] **步骤 1：GameTable.module.css**

```css
.table {
  width: 100vw;
  height: 100vh;
  background: radial-gradient(ellipse at center, #2d5a27 0%, #1a3a16 100%);
  display: grid;
  grid-template-rows: auto 1fr auto auto;
  grid-template-columns: auto 1fr auto;
  grid-template-areas:
    ".    top    ."
    "left center right"
    ".    pool   ."
    "hand  hand   hand";
  overflow: hidden;
  user-select: none;
}

.top { grid-area: top; justify-self: center; }
.left { grid-area: left; align-self: center; }
.right { grid-area: right; align-self: center; }
.center { grid-area: center; display: flex; align-items: center; justify-content: center; flex-direction: column; }
.poolArea { grid-area: pool; display: flex; flex-direction: column; align-items: center; }
.handArea { grid-area: hand; display: flex; flex-direction: column; align-items: center; padding-bottom: 8px; }

.wallCount {
  color: #aaa;
  font-size: 14px;
  margin-bottom: 4px;
}
```

- [ ] **步骤 2：GameTable.tsx**

```typescript
import { useGameEngine } from '../hooks/useGameEngine';
import type { Action, DiscardAction } from '@engine/types/action';
import type { Card } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import PlayerHand from './PlayerHand';
import OpponentArea from './OpponentArea';
import DiscardPool from './DiscardPool';
import ActionBar from './ActionBar';
import SettlementModal from './SettlementModal';
import styles from './GameTable.module.css';

export default function GameTable() {
  const { state, selectCard, performAction, startNewGame } = useGameEngine();

  if (state.phase === 'idle') {
    return (
      <div className={styles.table} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <button
          onClick={startNewGame}
          style={{ padding: '20px 60px', fontSize: 24, background: '#4caf50', color: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer' }}
        >
          开始游戏
        </button>
      </div>
    );
  }

  const human = state.players[0];
  const top = state.players[1];
  const left = state.players[2];
  const right = state.players[3];

  return (
    <div className={styles.table}>
      <div className={styles.top}>
        <OpponentArea player={top} position="top" />
      </div>
      <div className={styles.left}>
        <OpponentArea player={left} position="left" />
      </div>
      <div className={styles.right}>
        <OpponentArea player={right} position="right" />
      </div>

      <div className={styles.center}>
        <span className={styles.wallCount}>剩余 {state.wallRemaining} 张</span>
      </div>

      <div className={styles.poolArea}>
        <DiscardPool cards={state.discardPool} />
      </div>

      <div className={styles.handArea}>
        <ActionBar
          availableActions={state.availableActions}
          waitingForHuman={state.waitingForHuman}
          selectedCardIndex={state.selectedCardIndex}
          onAction={performAction}
          onConfirmDiscard={(index) => {
            if (human.hand && human.hand[index]) {
              const card = human.hand[index];
              performAction({ type: 'discard', card } as DiscardAction);
            }
          }}
        />
        {human.hand && (
          <PlayerHand
            hand={human.hand}
            selectedIndex={state.selectedCardIndex}
            onSelect={selectCard}
          />
        )}
      </div>

      {state.settlement && (
        <SettlementModal result={state.settlement} onNewGame={startNewGame} />
      )}
    </div>
  );
}
```

- [ ] **步骤 3：App.module.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  overflow: hidden;
  background: #1a3a16;
}
```

- [ ] **步骤 4：修改 App.tsx**

```typescript
import GameTable from './components/GameTable';
import './App.module.css';

export default function App() {
  return <GameTable />;
}
```

---

### 任务 11：构建验证

- [ ] **步骤 1：安装 Client 依赖**

```bash
cd Client && npm install
```

- [ ] **步骤 2：TypeScript 编译检查**

```bash
cd Client && npx tsc --noEmit
```

修复所有类型错误。

- [ ] **步骤 3：Vite 构建**

```bash
cd Client && npm run build
```

预期：dist 目录生成 index.html + JS/CSS bundle。

- [ ] **步骤 4：运行 dev server**

```bash
cd Client && npm run dev
```

打开浏览器，点击"开始游戏"，验证：
- 牌桌正常渲染，4 个玩家位置正确
- 人类手牌在底部，可点击选中/取消
- 出牌/碰/杠事件正确更新 UI
- 结算弹窗正常显示
