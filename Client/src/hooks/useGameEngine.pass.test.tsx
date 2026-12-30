// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { GameEngine } from '@engine/engine';
import { fiveWan, preparePassResponses } from '@engine/tests/passResponseFixture';
import { PendingDiscardList, usePendingDiscards } from '../components/PendingDiscardTile';
import { useGameEngine } from './useGameEngine';

it('三家可胡五万时同一轮微任务内全部过，下一家已摸牌且弃牌浮层仍可见', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const start = vi.spyOn(GameEngine.prototype, 'start');
  const play = vi.spyOn(GameEngine.prototype, 'play');
  const container = document.createElement('div');
  const root = createRoot(container);
  let game!: ReturnType<typeof useGameEngine>;
  function Table() {
    game = useGameEngine();
    const { visible } = usePendingDiscards(game.state);
    return <PendingDiscardList discards={visible} selfPlayerId={0} />;
  }
  try {
    await act(async () => { root.render(<Table />); });
    await act(async () => {
      await game.startNewGame({ seed: 7, humanSeat: 1, scoringRules: { gangScores: { an: 500 } }, chickenRules: {} });
      await vi.advanceTimersByTimeAsync(4000);
    });
    const engine = start.mock.contexts[0];
    if (!(engine instanceof GameEngine)) throw new Error("牌局未启动");
    // 本用例验证连续过牌的时序，显式选择允许放弃负收益胡牌的旧策略。
    act(() => {
      for (const id of [1, 2, 3] as const) {
        game.setPlayerDecisionConfig(id, { profile: 'balanced', decisionMode: 'algorithm', algorithmRuleSet: 'guizhou' });
      }
    });
    preparePassResponses(engine);
    const before = Date.now();
    await act(async () => {
      expect(engine.play(0, { type: 'discard', card: fiveWan }).accepted).toBe(true);
    });
    expect(play.mock.calls.filter(([, a]) => a.type === 'pass').map(([id]) => id)).toEqual([1, 2, 3]);
    expect(Date.now()).toBe(before);
    expect(engine.getContext().table).toMatchObject({ currentPlayer: 1, currentPhase: 'discard' });
    await act(async () => { await vi.advanceTimersByTimeAsync(999); });
    expect(container.querySelector('[data-pending-discard="waiting"] [data-tile-src]')?.getAttribute('aria-label')).toBe('刚打出的五万');
  } finally {
    act(() => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
