import type { GameContext, PlayerId, SettlementResult } from '../Engine/types/game';
import type { ScoringRules } from '../Engine/config/scoring';
import type { ChickenRules } from '../Engine/config/chicken';
import { cardEq } from '../Engine/types/card';
import { calcResponsibilityJiAdjustments } from '../Engine/core/rules';

/** Additive type decomposition; not-ting payment is a separate, overlapping viewpoint. */
export function chickenMetrics(result: SettlementResult, context: GameContext,
  target: PlayerId, scoring: ScoringRules, rules: ChickenRules) {
  const zero = { ordinaryNet: 0, chargeNet: 0, responsibilityNet: 0,
    chargeReceived: 0, chargePaid: 0, responsibilityReceived: 0, responsibilityPaid: 0,
    notTingPaid: 0, notTingOwnChickenPaid: 0, notTingOpponentChickenPaid: 0,
    receivedFromNotTing: 0, responsibilityHolderCount: 0, responsibilitySourceCount: 0,
    reconciled: true };
  const adjustments = result.paymentType === 'liuju' ? {}
    : calcResponsibilityJiAdjustments(context.table.discardRecords, result.fanPaiJiCards, scoring, rules);
  const first = new Set<string>();
  for (const record of context.table.discardRecords) {
    if (!rules.enabled.changJi || !rules.enabled.chongFengJi
      || !rules.changJiCards.some(c => cardEq(c, record.card))) continue;
    const key = `${record.card.suit}:${record.card.rank}`;
    if (first.has(key)) continue;
    first.add(key);
    if (record.claimedBy === undefined) continue;
    if (record.claimedBy === target) zero.responsibilityHolderCount++;
    if (record.playerId === target) zero.responsibilitySourceCount++;
  }
  if (result.paymentType === 'liuju') return zero;
  const burned = Object.values(result.huDetails ?? {}).some(d =>
    d?.specialHu.some(s => s === 'qiang_gang' || s === 'gang_shang_pao'))
    ? result.dianPaoPlayer : undefined;
  const charge = (id: PlayerId) => id === burned ? 0
    : result.playerCards[id].revealedJi.filter(j => j.isChongFengJi).reduce((sum, j) => {
      const gold = rules.enabled.fanPaiJi && rules.enabled.jinJi
        && result.fanPaiJiCards?.some(c => cardEq(c, j.card));
      return sum + scoring.ji.changJiScore * (gold ? scoring.ji.jinJiMultiplier : 1)
        * scoring.ji.chongFengJiMultiplier;
    }, 0);
  let reconstructed = 0;
  for (const other of [0, 1, 2, 3] as PlayerId[]) {
    if (other === target) continue;
    const mine = result.tingStatus[target];
    const theirs = result.tingStatus[other];
    const ownSign = mine ? 1 : theirs ? -1 : 0;
    const otherSign = theirs ? -1 : mine ? 1 : 0;
    const ownBonus = adjustments[target]?.[other] ?? 0;
    const otherBonus = adjustments[other]?.[target] ?? 0;
    const own = result.jiScores[target] + ownBonus;
    const opp = result.jiScores[other] + otherBonus;
    reconstructed += ownSign * own + otherSign * opp;
    const ch = ownSign * charge(target) + otherSign * charge(other);
    const resp = ownSign * ownBonus + otherSign * otherBonus;
    zero.chargeNet += ch;
    zero.chargeReceived += Math.max(0, ch);
    zero.chargePaid += Math.max(0, -ch);
    zero.responsibilityNet += resp;
    zero.responsibilityReceived += Math.max(0, resp);
    zero.responsibilityPaid += Math.max(0, -resp);
    zero.ordinaryNet += ownSign * (result.jiScores[target] - charge(target))
      + otherSign * (result.jiScores[other] - charge(other));
    if (!mine && theirs) {
      zero.notTingPaid += own + opp;
      zero.notTingOwnChickenPaid += own;
      zero.notTingOpponentChickenPaid += opp;
    }
    if (mine && !theirs) zero.receivedFromNotTing += own + opp;
  }
  zero.reconciled = Math.abs(reconstructed - result.scoreBreakdowns[target].ji) < 1e-8;
  return zero;
}
