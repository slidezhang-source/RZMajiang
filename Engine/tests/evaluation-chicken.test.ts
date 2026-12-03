import { describe, it, expect } from 'vitest';
import { chickenMetrics } from '../../artifacts/evaluation-chicken';
import { fullSettlement } from '../core/settlement';
import { createPlayer } from '../core/table';
import { DEFAULT_SCORING_RULES as scoring } from '../config/scoring';
import { DEFAULT_CHICKEN_RULES as rules } from '../config/chicken';
import type { GameContext, PlayerId } from '../types/game';

describe('实验鸡分分解', () => {
  it.each([true, false])('责任鸡持有者听牌=%s：按实际补差方向结算并对账', holderTing => {
    const card = rules.changJiCards[0];
    const players = ([0, 1, 2, 3] as PlayerId[]).map(createPlayer);
    const records = [{ playerId: 0 as const, card, claimedBy: 1 as const, claimType: 'peng' as const }];
    const ting = { 0: true, 1: holderTing, 2: false, 3: false };
    const ji = { 0: 0, 1: 3, 2: 0, 3: 0 };
    const result = fullSettlement(players, 0, 'zimo', undefined, ['normal'], [], ji,
      { 0: 0, 1: 0, 2: 0, 3: 0 }, ting,
      { winningCard: card, isSelfDraw: true, discardRecords: records }, scoring, rules);
    const context = { players, table: { discardRecords: records } } as GameContext;
    const holder = chickenMetrics(result, context, 1, scoring, rules);
    expect(holder.reconciled).toBe(true);
    expect(holder.responsibilityHolderCount).toBe(1);
    expect(Math.sign(holder.responsibilityNet)).toBe(holderTing ? 1 : -1);
    expect(holder.notTingPaid > 0).toBe(!holderTing);
    expect(holder.notTingPaid).toBe(holder.notTingOwnChickenPaid + holder.notTingOpponentChickenPaid);
    const all = ([0, 1, 2, 3] as PlayerId[]).map(id => chickenMetrics(result, context, id, scoring, rules));
    expect(all.every(m => m.reconciled)).toBe(true);
    expect(all.reduce((sum, m) => sum + m.responsibilityNet, 0)).toBe(0);
  });

  it('冲锋鸡包含基础和倍率，与普通鸡合计对账', () => {
    const card = rules.changJiCards[0];
    const players = ([0, 1, 2, 3] as PlayerId[]).map(createPlayer);
    const records = [{ playerId: 0 as const, card }];
    const chargeScore = scoring.ji.changJiScore * scoring.ji.chongFengJiMultiplier;
    const result = fullSettlement(players, 0, 'zimo', undefined, ['normal'], [],
      { 0: chargeScore, 1: 0, 2: 0, 3: 0 }, { 0: 0, 1: 0, 2: 0, 3: 0 },
      { 0: true, 1: false, 2: false, 3: false },
      { winningCard: card, isSelfDraw: true, discardRecords: records }, scoring, rules);
    const metric = chickenMetrics(result, { players, table: { discardRecords: records } } as GameContext, 0, scoring, rules);
    expect(metric.chargeNet).toBe(chargeScore * 3);
    expect(metric.ordinaryNet).toBe(0);
    expect(metric.reconciled).toBe(true);
  });
});
