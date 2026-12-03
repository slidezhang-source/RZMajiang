import { describe, expect, it } from 'vitest';
import type { LocalGameStartOptions } from '../types/localGame';
import { localRematchOptions } from './localRematch';

describe('单机再来一局', () => {
  it('沿用座次和规则、替换种子，并复制规则对象', () => {
    const previous = {
      humanSeat: 1,
      seed: 12,
      scoringRules: { baseScore: 2 },
      chickenRules: { enableBenJi: true },
      noShuffle: true,
    } as unknown as LocalGameStartOptions;
    const next = localRematchOptions(previous, 99);
    expect(next).toMatchObject({ humanSeat: 1, seed: 99, scoringRules: { baseScore: 2 }, chickenRules: { enableBenJi: true }, noShuffle: true });
    expect(next.scoringRules).not.toBe(previous.scoringRules);
    expect(next.chickenRules).not.toBe(previous.chickenRules);
  });
});
