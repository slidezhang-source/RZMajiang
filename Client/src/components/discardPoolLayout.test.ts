import { describe, expect, it } from 'vitest';
import { DEFAULT_DISCARD_LAYOUT, landscapeDiscardLayout } from './discardPoolLayout';

describe('横屏弃牌排列', () => {
  it('按弃牌区宽高预留固定牌位', () => {
    expect(landscapeDiscardLayout(600, 50, true)).toEqual({ perLine: 21, reservedLines: 1 });
    expect(landscapeDiscardLayout(300, 90, true)).toEqual({ perLine: 11, reservedLines: 2 });
    expect(landscapeDiscardLayout(160, 100, true)).toEqual({ perLine: 7, reservedLines: 3 });
  });
  it('左右牌池以高度为每列的可用长度', () => {
    expect(landscapeDiscardLayout(90, 300, false)).toEqual({ perLine: 11, reservedLines: 2 });
  });
  it('上下牌池达到尺寸上限时仍利用整行空间', () => {
    expect(landscapeDiscardLayout(276, 260, true)).toEqual({ perLine: 7, reservedLines: 3 });
  });
  it('容器尚未布局时使用默认行列', () => {
    expect(landscapeDiscardLayout(0, 0, false)).toBe(DEFAULT_DISCARD_LAYOUT);
  });
});
