import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import { buildPlayerMeldGroups } from './playerMeldGroups';

const wan7: Card = { suit: 'wan', rank: 7 };
const tong9: Card = { suit: 'tong', rank: 9 };

describe('buildPlayerMeldGroups', () => {
  it('把碰牌按三张分组并完整保留杠牌的四张牌', () => {
    const groups = buildPlayerMeldGroups(
      [wan7, wan7, wan7],
      [{ type: 'ming', cards: [tong9, tong9, tong9, tong9], fromPlayer: 2 }],
    );

    expect(groups).toEqual([
      { kind: 'peng', cards: [wan7, wan7, wan7] },
      {
        kind: 'gang',
        gangType: 'ming',
        cards: [tong9, tong9, tong9, tong9],
        fromPlayer: 2,
      },
    ]);
  });

  it('没有碰杠时不生成展示组', () => {
    expect(buildPlayerMeldGroups([], [])).toEqual([]);
  });
});
