import { seaBottomActive } from '../config/game';
import type { ChickenRules } from '../config/chicken';
import type { ScoringRules } from '../config/scoring';
import { calcGangScore, calcGangScoresByOpponent, calcOwnedJiScore, calcResponsibilityJiAdjustments,
  getPlayerPatterns, getPlayerTingCards, isSuGuaDou } from '../core/rules';
import { applySeaBottom, calcPatternScore, settlePairs } from '../core/settlement';
import { cardEq } from '../types/card';
import type { GameContext, Pattern, PlayerId, SpecialHu } from '../types/game';
import type { DecisionSnapshot } from '../types/snapshot';
import type { AgentStrategyProfile } from './types';

export interface WinEstimate {
  patternScore: number;
  visibleScores: { player: PlayerId; chicken: number; gang: number }[];
  winNet: number;
  drawNet: number;
  continuationNet: number;
}

/** Estimate only from the caller's hand, public melds/discards and the remaining wall count. */
export function estimateWin(context: GameContext, self: PlayerId, patterns: Pattern[], special: SpecialHu[],
  scoring: ScoringRules, chicken: ChickenRules): WinEstimate {
  const { table } = context;
  const selfDraw = table.currentPhase === 'discard';
  const source = selfDraw ? undefined : table.currentPlayer;
  const card = selfDraw ? table.lastDrawn! : table.lastDiscard!;
  const robbed = special.includes('qiang_gang');
  const burned = robbed || special.includes('gang_shang_pao') ? source : undefined;
  const players = context.players.map(player => ({
    id: player.id, hand: player.id === self ? [...player.hand] : [], gameRules: table.gameRules,
    shiSanLanWait: player.id === self ? player.shiSanLanWait : undefined,
    pengArea: player.pengArea, gangArea: player.gangArea, discardHistory: player.discardHistory,
    isBaoTing: player.isBaoTing, hasBaoTing: player.hasBaoTing, isTing: player.id === self || player.isBaoTing,
  }));
  const records = table.discardRecords.slice();
  if (robbed) players[self].hand.push(card);
  else if (source !== undefined && records.length) {
    const last = records.length - 1;
    records[last] = { ...records[last], claimedBy: self, claimType: 'hu' };
  }
  const ji = {0:0, 1:0, 2:0, 3:0}, gang = {...ji};
  const visibleScores = players.map(p => {
    ji[p.id] = p.id === burned ? 0 : calcOwnedJiScore(p, records, p.id === self, undefined, scoring, chicken).score;
    gang[p.id] = p.id === burned ? 0 : calcGangScore(p, scoring);
    return { player: p.id, chicken: ji[p.id], gang: gang[p.id] };
  });
  const payment = selfDraw ? 'zimo' : 'dianpao';
  const patternScore = applySeaBottom(
    calcPatternScore(patterns, special, isSuGuaDou(patterns, ji[self], payment), scoring), scoring,
    seaBottomActive(table.gameRules, table.wall.length) ? table.gameRules!.seaBottom!.multiplier : undefined,
  );
  const byOpponent = calcGangScoresByOpponent(players, gang, scoring);
  const responsibility = calcResponsibilityJiAdjustments(records, undefined, scoring, chicken);
  const ready = { ...players[self], hand: [...context.players[self].hand] };
  if (selfDraw) ready.hand.splice(ready.hand.findIndex(item => cardEq(item, card)), 1);
  const drawScore = Math.max(0, ...getPlayerTingCards(ready, scoring).map(wait =>
    calcPatternScore(getPlayerPatterns(ready, wait, { scoringRules: scoring }), [], false, scoring)));
  let winNet = 0, drawNet = 0;
  for (const opponent of players.filter(p => p.id !== self)) {
    // Declared readiness is public. Undeclared opponents become likelier to be ready late.
    const readyChance = opponent.isBaoTing ? 1 : 0.35 + 0.55 / (1 + table.wall.length / 12);
    for (const isReady of [false, true]) {
      const weight = isReady ? readyChance : 1 - readyChance;
      const ting = {0:false, 1:false, 2:false, 3:false, [self]: true, [opponent.id]: isReady};
      const [pair] = settlePairs([players[self], opponent], self, payment, source, patternScore,
        ji, gang, ting, responsibility, byOpponent);
      if (pair) winNet += weight * pair.amount * (pair.to === self ? 1 : -1);
      if (!isReady) drawNet += weight * drawScore;
    }
  }
  // Passing retains the wait, but each remaining draw gives another player a chance to win.
  const drawChance = Math.exp(-table.wall.length / (players.length * 2));
  const continuationNet = drawChance * drawNet - (1 - drawChance) * scoring.patternScores.normal;
  return { patternScore, visibleScores, winNet, drawNet, continuationNet };
}

export function winChoice(snapshot: DecisionSnapshot, profile: AgentStrategyProfile) {
  const hu = snapshot.availableActions.find(a => a.type === 'hu');
  if (!hu) return undefined;
  const value = snapshot.winEstimate;
  if (profile === 'expert' || !value || snapshot.availableActions.length === 1) return hu;
  const riskBudget = { conservative: 0, balanced: 0.5, high_variance: 3 }[profile] * value.patternScore;
  if (value.winNet + riskBudget >= value.continuationNet) return hu;
  // Discarding the drawn tile retains the wait used for the draw estimate.
  return snapshot.availableActions.find(a => a.type === 'pass' ||
    (a.type === 'discard' && cardEq(a.card, hu.card))) ?? hu;
}
