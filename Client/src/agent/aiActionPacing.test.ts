import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AI_ACTION_INTERVAL_MS,
  nextAIActionTime,
  normalizeAIActionInterval,
} from './aiActionPacing';

describe('人机动作节拍', () => {
  it('默认间隔为 0.5 秒，并限制在 0 到 5 秒', () => {
    expect(DEFAULT_AI_ACTION_INTERVAL_MS).toBe(500);
    expect(normalizeAIActionInterval(Number.NaN)).toBe(500);
    expect(normalizeAIActionInterval(-100)).toBe(0);
    expect(normalizeAIActionInterval(6000)).toBe(5000);
  });

  it('同时完成的多个响应逐个排队', () => {
    const first = nextAIActionTime(1000, 0, 500);
    const second = nextAIActionTime(1000, first, 500);
    expect(first).toBe(1500);
    expect(second).toBe(2000);
  });
});
