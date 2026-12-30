import { JIAN_GANG_FIVE } from '../../config/jianGangFive';
import { seaBottomActive } from '../../config/game';
import { applySeaBottom, calcPatternScore } from '../../core/settlement';
import type { DecisionSnapshot, PublicPlayerSnapshot } from '../../types/snapshot';
import type { Pattern } from '../../types/game';
import { countsOf, tileId, tiles } from './shape';

export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);

export function unseenCounts(s: DecisionSnapshot) {
  const seen = countsOf(s.self.hand);
  const unclaimed = s.discardRecords
    ? countsOf(s.discardRecords.filter(r => !r.claimType).map(r => r.card))
    : countsOf(Object.values(s.discardsByPlayer).flat());
  for (const p of [s.self, ...s.opponents]) {
    for (const c of p.pengArea) seen[tileId(c)]++;
    for (const g of p.gangArea) for (const c of g.cards) seen[tileId(c)]++;
    // 旧快照的弃牌历史含被认领的牌。碰、明杠和补杠各有一张来自牌河。
    if (!s.discardRecords) {
      for (let i = 0; i < p.pengArea.length; i += 3) unclaimed[tileId(p.pengArea[i])]--;
      for (const g of p.gangArea) if (g.type !== 'an') unclaimed[tileId(g.cards[0])]--;
    }
  }
  for (let i = 0; i < 27; i++) seen[i] += Math.max(0, unclaimed[i]);
  if (s.decisionContext.kind === 'discard_response' && s.decisionContext.robbingKong) {
    seen[tileId(s.decisionContext.discard.card)]++;
  }
  return seen.map((n, i) => s.gameRules && !s.gameRules.allowedSuits.includes(tiles[i].suit)
    ? 0 : clamp(4 - n, 0, 4));
}

// 对手可能以单张、对子或相邻两张牌接和。无振听，打过的牌只降权。
function exposure(left: number[], i: number, single: boolean) {
  if (single) return left[i];
  const r = i % 9;
  let sequences = 0;
  if (r >= 2) sequences += left[i - 2] * left[i - 1];
  if (r >= 1 && r <= 7) sequences += left[i - 1] * left[i + 1];
  if (r <= 6) sequences += left[i + 1] * left[i + 2];
  return left[i] * (left[i] + 1) * 0.35 + sequences * 0.4;
}

function threat(s: DecisionSnapshot, p: PublicPlayerSnapshot, left: number[], elapsed: number) {
  const melds = p.pengArea.length / 3 + p.gangArea.length;
  const river = s.discardsByPlayer[p.id];
  const singles = melds === 4;
  const ready = singles || p.isBaoTing ? 1
    : clamp(0.015 + 0.77 * elapsed ** 1.65 + 0.09 * melds + 0.06 * (melds >= 3 ? 1 : 0), 0, 0.95);
  const exposed = [...p.pengArea, ...p.gangArea.flatMap(g => g.cards)];
  const suit = exposed[0]?.suit;
  const flush = suit && exposed.every(c => c.suit === suit) && melds >= 2
    && river.filter(c => c.suit === suit).length <= river.length / 4;
  const weights = tiles.map((card, i) => {
    let last = river.length - 1;
    while (last >= 0 && tileId(river[last]) !== i) last--;
    const discount = last < 0 ? 1 : p.isBaoTing || last === river.length - 1 ? 0.14 : 0.55;
    const focus = !flush ? 1 : card.suit === suit ? 2.1 : 0.42;
    return exposure(left, i, singles) * discount * focus;
  });
  const total = sum(weights);
  const danger = weights.map(w => total ? clamp(ready * w * (singles ? 1 : 1.85) / total, 0, 0.85) : 0);
  const ordinaryRon = p.hasTongXingZheng || p.isBaoTing || singles ? 1
    : flush ? 0.74 : [0.13, 0.16, 0.25, 0.52][melds];
  const pattern: Pattern = p.shiSanLan ? 'shi_san_lan' : singles ? 'dan_diao' : p.isBaoTing ? 'bao_ting_hu'
    : flush ? 'qing_yi_se' : p.hasTongXingZheng ? 'normal' : 'da_dui_zi';
  return { danger, ordinaryRon, pattern, ready };
}

export function readTable(s: DecisionSnapshot) {
  const scoring = s.scoringRules ?? JIAN_GANG_FIVE.scoringRules;
  const chicken = s.chickenRules ?? JIAN_GANG_FIVE.chickenRules;
  const left = unseenCounts(s);
  const unseen = sum(left);
  const others = s.opponents.length;
  const seats = others + 1;
  const initial = (s.gameRules?.allowedSuits.length ?? 3) * 36 - seats * 13 - 1;
  const elapsed = clamp(1 - s.wallRemaining / initial);
  const rivals = s.opponents.map(p => threat(s, p, left, elapsed));
  const ready = sum(rivals.map(o => o.ready));
  const declared = s.opponents.filter(p => p.isBaoTing).length;
  const river = countsOf(Object.values(s.discardsByPlayer).flat());
  const common = countsOf(chicken.enabled.changJi ? chicken.changJiCards : []);
  const sea = seaBottomActive(s.gameRules, s.wallRemaining)
    ? s.gameRules!.seaBottom!.multiplier : undefined;
  function loss(i: number, event: 'discard' | 'rob' | 'kong' | 'declare') {
    let loss = 0;
    for (const r of rivals) {
      const patterns: Pattern[] = [r.pattern];
      if (event === 'declare') {
        if (r.pattern === 'normal') patterns.pop();
        patterns.push('sha_bao_hu');
      }
      const points = calcPatternScore(patterns,
        event === 'rob' ? ['qiang_gang'] : event === 'kong' ? ['gang_shang_pao'] : [], false, scoring);
      const amount = applySeaBottom(points, scoring, sea);
      loss += r.danger[i] * (event === 'discard' ? r.ordinaryRon : 1) * (amount + 6);
    }
    return loss;
  }
  return { s, scoring, chicken, common, left, unseen, river, others, seats, elapsed,
    declared, ready, loss, sea, rules: { enabledPatterns: s.enabledPatterns ?? scoring.enabledPatterns } };
}
export type Table = ReturnType<typeof readTable>;
