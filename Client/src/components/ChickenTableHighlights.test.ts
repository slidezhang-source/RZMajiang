import { describe, expect, it } from 'vitest';
import {
  contiguousHighlightRuns,
  highlightInterval,
  highlightSequenceDuration,
  HIGHLIGHT_START_DELAY_MS,
  MAX_HIGHLIGHT_INTERVAL_MS,
  TABLE_GOLD_PARTICLE_COUNT,
  shuffledHighlightOrder,
} from './ChickenTableHighlights';

describe('ChickenTableHighlights', () => {
  it('以随机顺序逐张高亮且不会重复或遗漏', () => {
    const values = ['a', 'b', 'c', 'd'];
    const randomValues = [0.1, 0.8, 0.3];
    let call = 0;
    const shuffled = shuffledHighlightOrder(values, () => randomValues[call++] ?? 0);

    expect(shuffled).not.toEqual(values);
    expect([...shuffled].sort()).toEqual(values);
    expect(new Set(shuffled)).toHaveLength(values.length);
  });

  it('普通牌量使用短间隔，大量鸡牌也会在预算内依次完成', () => {
    expect(highlightInterval(1)).toBe(0);
    expect(highlightInterval(12)).toBe(MAX_HIGHLIGHT_INTERVAL_MS);
    expect(highlightInterval(100) * 99).toBeLessThanOrEqual(2000);
  });

  it('先完整展示鸡牌清单，再延迟启动逐张高亮', () => {
    expect(HIGHLIGHT_START_DELAY_MS).toBe(500);
    expect(highlightSequenceDuration(1)).toBe(HIGHLIGHT_START_DELAY_MS);
    expect(highlightSequenceDuration(12)).toBeGreaterThan(HIGHLIGHT_START_DELAY_MS);
    expect(highlightSequenceDuration(100)).toBeLessThanOrEqual(2500);
  });

  it('牌桌金鸡每轮生成足够数量的小粒子', () => {
    expect(TABLE_GOLD_PARTICLE_COUNT).toBe(12);
  });

  it('把相邻且同类的鸡牌合并成一个特效区域', () => {
    const items = [
      { id: 1, status: 'fan' as const },
      { id: 2, status: 'fan' as const },
      { id: 3, status: null },
      { id: 4, status: 'chang' as const },
      { id: 5, status: 'chang' as const },
      { id: 6, status: 'gold' as const },
      { id: 7, status: 'gold' as const },
    ];

    const runs = contiguousHighlightRuns(items, item => item.status);

    expect(runs.map(run => run.status)).toEqual(['fan', 'chang', 'gold']);
    expect(runs.map(run => run.items.map(item => item.id))).toEqual([[1, 2], [4, 5], [6, 7]]);
  });
});
