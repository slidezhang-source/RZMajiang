import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import { recommendedDiscardIndex } from './playerHandRecommendation';

const wan1: Card = { suit: 'wan', rank: 1 };
const wan2: Card = { suit: 'wan', rank: 2 };

describe('AI 建议牌高亮位置', () => {
  it('同名牌包含刚摸牌时只选择刚摸到的那一张', () => {
    expect(recommendedDiscardIndex(
      [wan1, wan2, wan1],
      2,
      { type: 'discard', card: wan1 },
    )).toBe(2);
  });

  it('刚摸牌不匹配时只选择最左边的同名牌', () => {
    expect(recommendedDiscardIndex(
      [wan1, wan1, wan2],
      2,
      { type: 'discard', card: wan1 },
    )).toBe(0);
  });

  it('没有建议或手牌中无匹配牌时不选择', () => {
    expect(recommendedDiscardIndex([wan1], null, null)).toBeNull();
    expect(recommendedDiscardIndex(
      [wan1],
      null,
      { type: 'discard', card: wan2 },
    )).toBeNull();
  });

  it('报听建议也高亮其同时打出的牌', () => {
    expect(recommendedDiscardIndex(
      [wan1, wan2],
      null,
      { type: 'bao_ting', card: wan2 },
    )).toBe(1);
  });
});
