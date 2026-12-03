import { describe, expect, it } from 'vitest';
import type { Action } from '@engine/types/action';
import type { PlayerView } from '../state/gameReducer';
import { buildResponsePrompt } from './responsePrompt';

const players = [
  { id: 0, name: '你', lastDiscard: null },
  { id: 1, name: '玩家B', lastDiscard: { suit: 'tong', rank: 9 } },
] as PlayerView[];

describe('响应操作提示', () => {
  it('同时说明出牌者、牌面和当前可选操作', () => {
    const actions: Action[] = [
      { type: 'peng', discard: { suit: 'tong', rank: 9 } },
      { type: 'pass' },
    ];

    expect(buildResponsePrompt(players, actions)).toBe('玩家B打出九筒，可碰、过');
  });

  it('支持胡与杠等不同操作组合', () => {
    const actions: Action[] = [
      { type: 'hu' },
      { type: 'ming_gang', discard: { suit: 'tong', rank: 9 } },
      { type: 'pass' },
    ];

    expect(buildResponsePrompt(players, actions)).toBe('玩家B打出九筒，可胡、杠、过');
  });
});
