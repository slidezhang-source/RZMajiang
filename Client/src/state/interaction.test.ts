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

  it('只解析牌面一致的碰和明杠', () => {
    const available: Action[] = [
      { type: 'peng', discard: { suit: 'wan', rank: 3 } },
      { type: 'ming_gang', discard: { suit: 'tong', rank: 8 } },
    ];
    expect(resolveLegalAction(available, {
      type: 'peng', discard: { suit: 'wan', rank: 4 },
    })).toBeUndefined();
    expect(resolveLegalAction(available, {
      type: 'ming_gang', discard: { suit: 'tong', rank: 9 },
    })).toBeUndefined();
  });

  it('不会将响应阶段的弃牌或出牌阶段的过牌当作合法动作', () => {
    expect(resolveLegalAction([{ type: 'pass' }], {
      type: 'discard',
      card: { suit: 'wan', rank: 3 },
    })).toBeUndefined();
    expect(resolveLegalAction([{ type: 'discard', card: { suit: 'wan', rank: 3 } }], {
      type: 'pass',
    })).toBeUndefined();
  });

  it('只解析四张牌面完全一致的暗杠原动作', () => {
    const available: Action[] = [{
      type: 'an_gang',
      cards: [
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
      ],
    }];

    expect(resolveLegalAction(available, {
      type: 'an_gang',
      cards: [
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
      ],
    })).toBe(available[0]);
    expect(resolveLegalAction(available, {
      type: 'an_gang',
      cards: [
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 9 },
      ],
    })).toBeUndefined();
  });

  it('只解析牌面一致的补杠原动作', () => {
    const available: Action[] = [{ type: 'bu_gang', card: { suit: 'tiao', rank: 2 } }];
    expect(resolveLegalAction(available, {
      type: 'bu_gang',
      card: { suit: 'tiao', rank: 2 },
    })).toBe(available[0]);
    expect(resolveLegalAction(available, {
      type: 'bu_gang',
      card: { suit: 'tiao', rank: 3 },
    })).toBeUndefined();
  });
});
