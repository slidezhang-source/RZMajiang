import { describe, expect, it } from 'vitest';
import {
  actionLabel,
  actionsMatch,
  canRequestAIHint,
  decisionConfigLabel,
  strategyLabel,
} from './agentHint';

describe('AI 提示展示', () => {
  it('生成玩家可读的建议动作', () => {
    expect(actionLabel({ type: 'discard', card: { suit: 'wan', rank: 4 } })).toBe('建议打出 四万');
    expect(actionLabel({ type: 'hu' })).toBe('建议胡牌');
    expect(actionLabel({ type: 'an_gang', cards: [
      { suit: 'tong', rank: 8 }, { suit: 'tong', rank: 8 },
      { suit: 'tong', rank: 8 }, { suit: 'tong', rank: 8 },
    ] })).toBe('建议暗杠 八筒');
  });

  it('按动作类型和牌面识别建议动作', () => {
    expect(actionsMatch(
      { type: 'discard', card: { suit: 'tiao', rank: 1 } },
      { type: 'discard', card: { suit: 'tiao', rank: 1 } },
    )).toBe(true);
    expect(actionsMatch(
      { type: 'discard', card: { suit: 'tiao', rank: 1 } },
      { type: 'discard', card: { suit: 'tiao', rank: 2 } },
    )).toBe(false);
    expect(actionsMatch({ type: 'hu' }, { type: 'hu' })).toBe(true);
  });

  it('显示玩家可读的策略名称', () => {
    expect(strategyLabel('conservative')).toBe('保守');
    expect(strategyLabel('balanced')).toBe('均衡');
    expect(strategyLabel('high_variance')).toBe('赌狗');
    expect(decisionConfigLabel({
      profile: 'conservative',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
    })).toBe('贵州算法 · 保守 V3');
    expect(decisionConfigLabel({
      profile: 'high_variance',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
    })).toBe('贵州算法 · 赌狗 V2');
  });

  it('出牌和碰杠胡响应阶段都允许请求 AI 提示', () => {
    expect(canRequestAIHint({ playerId: 0, phase: 'discard' })).toBe(true);
    expect(canRequestAIHint({ playerId: 0, phase: 'response' })).toBe(true);
    expect(canRequestAIHint({ playerId: 1, phase: 'response' })).toBe(false);
  });
});
