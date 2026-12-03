import { describe, expect, it } from 'vitest';
import type { SettlementResult } from '@engine/types/game';
import { settlementEffects } from './settlementEffects';
const card = (rank: number) => ({ suit: 'wan' as const, rank });
const base = { huPlayer: 0, huPlayers: [0], winningCard: card(3), patterns: ['normal'], paymentType: 'zimo', flippedCard: card(3), fanPaiJiCards: [card(4), card(5), card(4)], changJiCards: [card(5), card(9)], jinJiEnabled: true } as unknown as SettlementResult;
const reveals = (result: SettlementResult) => settlementEffects(result).filter(e => e.kind === 'fan_ji');
describe('翻牌与翻牌鸡揭示顺序', () => {
  it('先原牌，再全部不同翻牌鸡，每张独立判金鸡', () => {
    const [effect] = reveals(base);
    expect(effect.fanJiStage).toBe('sequence');
    expect(effect.card).toEqual(card(3));
    expect(effect.relatedCards).toEqual([card(4), card(5)]);
    expect(effect.goldCards).toEqual([card(5)]);
  });
  it('常鸡不额外揭示，关闭金鸡后重合常鸡也不揭示', () => {
    expect(reveals({ ...base, jinJiEnabled: false }).flatMap(e => [e.card.rank, ...(e.relatedCards ?? []).map(c => c.rank)])).toEqual([3, 4]);
  });
  it('翻到的原牌同时为翻牌鸡时，两个阶段仍分别展示', () => {
    expect(reveals({ ...base, fanPaiJiCards: [card(3)] }).flatMap(e => [e.card.rank, ...(e.relatedCards ?? []).map(c => c.rank)])).toEqual([3, 3]);
  });
  it('无原牌不揭示；所有揭示完成后才捉鸡', () => {
    expect(reveals({ ...base, flippedCard: undefined })).toEqual([]);
    const queue = settlementEffects(base).map(e => e.kind);
    expect(queue.indexOf('catch_ji')).toBeGreaterThan(queue.lastIndexOf('fan_ji'));
  });
});
