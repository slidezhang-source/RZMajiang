// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { GameEngine } from '@engine/engine';
import { useGameEngine } from './useGameEngine';

it('pauseBeforeDeal 在 BEGIN_DEAL 后暂停发牌并在 resumeDeal 后继续，且支持续局定庄', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const startSpy = vi.spyOn(GameEngine.prototype, 'start');
  const container = document.createElement('div');
  const root = createRoot(container);
  let game!: ReturnType<typeof useGameEngine>;

  function Harness() {
    game = useGameEngine({ pauseBeforeDeal: true });
    return null;
  }

  try {
    await act(async () => { root.render(<Harness />); });
    await act(async () => {
      await game.startNewGame(
        { seed: 123, humanSeat: 1, scoringRules: {}, chickenRules: {} },
        0,
      );
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(startSpy).toHaveBeenCalledWith(expect.objectContaining({ seed: 123, dealer: 0 }));
    expect(game.state.phase).toBe('dealing');
    expect(game.state.opening).toEqual({ dealer: 0, seed: 123 });
    expect(game.state.players.every((p) => p.handCount === 0)).toBe(true);

    await act(async () => {
      game.resumeDeal();
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(game.state.phase).toBe('playing');
    expect(game.state.players[0].handCount).toBe(14);

    await act(async () => {
      await game.rematchLocalGame(3);
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(startSpy).toHaveBeenLastCalledWith(expect.objectContaining({ dealer: 3 }));
    expect(game.state.phase).toBe('dealing');
    expect(game.state.opening?.dealer).toBe(3);
    expect(game.state.players.every((p) => p.handCount === 0)).toBe(true);
  } finally {
    act(() => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
