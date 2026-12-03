import { describe, expect, it } from 'vitest';
import {
  discardExitDuration, finishDiscardExit, hiddenDiscardIndexes, startDiscardExit,
  type VisibleDiscard,
} from './discardHandoff';

const card = { suit: 'wan', rank: 7 } as const;
const waiting: VisibleDiscard = { id: 1, playerId: 0, card, poolIndex: 0, shownAt: 0, status: 'waiting' };

describe('弃牌交接', () => {
  it('从等待到归位一直隐藏池槽，完成时才释放', () => {
    expect([...hiddenDiscardIndexes([waiting], 0, [card], null)]).toEqual([0]);
    const flying = startDiscardExit([waiting], 1, false);
    expect(flying[0].status).toBe('returning');
    expect([...hiddenDiscardIndexes(flying, 0, [card], null)]).toEqual([0]);
    expect([...hiddenDiscardIndexes(finishDiscardExit(flying, 1), 0, [card], null)]).toEqual([]);
  });

  it('响应状态先于日志抵达时保护最后一张的槽位', () => {
    expect([...hiddenDiscardIndexes([], 0, [card], { playerId: 0, card, status: 'waiting' })]).toEqual([0]);
  });

  it('减少动态效果时 1ms 切换，并在切换前继续占用池槽', () => {
    expect(discardExitDuration(true)).toBe(1);
    expect(discardExitDuration(false)).toBeGreaterThanOrEqual(220);
    const flying = startDiscardExit([waiting], 1, false);
    expect(hiddenDiscardIndexes(flying, 0, [card], null).has(0)).toBe(true);
    expect(hiddenDiscardIndexes(finishDiscardExit(flying, 1), 0, [card], null).has(0)).toBe(false);
  });

  it('按事件和槽位分别交接同名牌与不同座位的牌', () => {
    const next = { ...waiting, id: 2, poolIndex: 1 };
    const other = { ...waiting, id: 3, playerId: 1 as const };
    const flying = startDiscardExit([waiting, next, other], 1, false);
    expect([...hiddenDiscardIndexes(flying, 0, [card, card], null)]).toEqual([0, 1]);
    const remaining = finishDiscardExit(flying, 1);
    expect(remaining).toEqual([next, other]);
    expect([...hiddenDiscardIndexes(remaining, 0, [card, card], null)]).toEqual([1]);
    expect([...hiddenDiscardIndexes(remaining, 1, [card], null)]).toEqual([0]);
  });

  it('吃走的牌即使继续显示也不占用被后续弃牌复用的槽位', () => {
    const claimed = startDiscardExit([waiting], 1, true);
    expect(hiddenDiscardIndexes(claimed, 0, [card], null).size).toBe(0);
    expect(hiddenDiscardIndexes([waiting], 0, [card], null, new Set([1])).size).toBe(0);
  });
});
