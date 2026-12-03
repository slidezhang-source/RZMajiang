import { ownScoreValue } from './settlementScoreSummary';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import type { GameEffect } from '../state/gameReducer';
import { SCORE_STAGE_DURATION_MS } from './gameEffectConfig';

export const SCORE_STEP_MS = 425;
export const SCORE_ARRIVE_MS = 300;
export const SCORE_END_MS = 350;
export function parallelPatternCollection(effect: GameEffect): boolean {
  return effect.kind === 'score_pattern_pair' && effect.settlement?.paymentType !== 'liuju';
}
export function scoreTransferStart(effect: GameEffect, index: number): number {
  return parallelPatternCollection(effect) ? 0 : index * SCORE_STEP_MS;
}
export const settlementSeats = (r: SettlementResult): PlayerId[] => r.activePlayerIds ?? [0,1,2,3];
export const seatOrder = (start: PlayerId, ids: PlayerId[] = [0,1,2,3]): PlayerId[] => ids.map((_, offset) => ids[(ids.indexOf(start) + offset + ids.length) % ids.length]);
export const scoreWinners = (r: SettlementResult) => r.huPlayers ?? (r.huPlayer === null ? [] : [r.huPlayer]);
export function scorePairs(start: PlayerId, activeIds: PlayerId[] = [0,1,2,3]): [PlayerId, PlayerId][] {
  const ids = seatOrder(start, activeIds);
  return ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b] as [PlayerId, PlayerId]));
}
export function displayedPattern(r: SettlementResult, id: PlayerId): number {
  if (r.paymentType === 'liuju') return r.tingStatus[id] ? r.liujuPatternScores?.[id]
    ?? Math.max(0, ...r.pairResults.filter(p => p.to === id).map(p => p.breakdown.patternPay)) : 0;
  return scoreWinners(r).includes(id) ? r.huDetails?.[id]?.finalPatternScore ?? r.finalPatternScore : 0;
}
export interface ScoreTransfer { a: PlayerId; b: PlayerId; from: PlayerId; to: PlayerId; amount: number; ji: number; gang: number; }
function transfer(a: PlayerId, b: PlayerId, delta: number, ji = 0, gang = 0): ScoreTransfer {
  return { a, b, from: delta >= 0 ? b : a, to: delta >= 0 ? a : b, amount: Math.abs(delta), ji, gang };
}
export function patternTransfers(r: SettlementResult, winner: PlayerId): ScoreTransfer[] {
  if (r.paymentType === 'liuju') return scorePairs(r.dealer ?? 0, settlementSeats(r)).map(([a,b]) => {
    const pair = r.pairResults.find(p => p.from === a && p.to === b || p.from === b && p.to === a);
    const delta = pair ? (pair.to === a ? 1 : -1) * pair.breakdown.patternPay : 0;
    return transfer(a,b,delta);
  });
  return seatOrder(winner, settlementSeats(r)).slice(1).filter(id => r.paymentType === 'zimo' || id === r.dianPaoPlayer)
    .map(id => transfer(winner,id,displayedPattern(r,winner)));
}
function category(a: number, b: number, aTing: boolean, bTing: boolean) {
  return aTing ? bTing ? a-b : a+b : bTing ? -(a+b) : 0;
}
export function chickenTransfers(r: SettlementResult): ScoreTransfer[] {
  return scorePairs(scoreWinners(r)[0] ?? r.dealer ?? 0, settlementSeats(r)).map(([a,b]) => {
    const value = (id: PlayerId, opponent: PlayerId, kind: 'Ji'|'Gang') => ownScoreValue(r,id,opponent,kind==='Ji'?'ji':'gang');
    const ji = category(value(a,b,'Ji'),value(b,a,'Ji'),r.tingStatus[a],r.tingStatus[b]);
    const gang = category(value(a,b,'Gang'),value(b,a,'Gang'),r.tingStatus[a],r.tingStatus[b]);
    return transfer(a,b,ji+gang,ji,gang);
  });
}
export function scoreTransfers(effect: GameEffect): ScoreTransfer[] {
  const r=effect.settlement!;
  return effect.kind === 'score_pattern_pair' ? patternTransfers(r,effect.player) : effect.kind === 'score_pair' ? chickenTransfers(r) : [];
}
export function scoreDuration(effect: GameEffect): number {
  if (effect.settlement && (effect.kind === 'score_pattern_pair' || effect.kind === 'score_pair')) return (parallelPatternCollection(effect) ? 1 : Math.max(1,scoreTransfers(effect).length))*SCORE_STEP_MS+SCORE_END_MS;
  return SCORE_STAGE_DURATION_MS;
}
export function initialScoreTotals(effect: GameEffect): Record<PlayerId,number> {
  const r=effect.settlement!;
  const totals: Record<PlayerId,number> = {0:0,1:0,2:0,3:0};
  const winners=scoreWinners(r);
  const completed = effect.kind === 'score_pair' ? winners : winners.slice(0,winners.indexOf(effect.player));
  for(const winner of completed) for(const step of patternTransfers(r,winner)) {
    totals[step.from]-=step.amount; totals[step.to]+=step.amount;
  }
  return totals;
}
