import type { PlayerId, SettlementResult } from '@engine/types/game';

export type SummaryCategory = 'pattern' | 'ji' | 'gang';
export interface ScoreSummary {
  uniform?: number;
  entries: { playerId: PlayerId; value: number }[];
}
const IDS: PlayerId[] = [0,1,2,3];
/** 自己针对指定对手的鸡/杠牌值，不抵扣对手的牌值。 */
export function ownScoreValue(r: SettlementResult, id: PlayerId, opponent: PlayerId, kind: 'ji'|'gang'): number {
  if (r.paymentType === 'liuju') return 0;
  if (kind === 'gang' && r.gangScoresByOpponent) return r.gangScoresByOpponent[id][opponent] ?? 0;
  if (kind === 'ji' && r.responsibilityJi) return r.jiScores[id] + (r.responsibilityJi[id]?.[opponent] ?? 0);
  const pair = r.pairResults.find(p => p.from===id&&p.to===opponent || p.from===opponent&&p.to===id);
  if (pair) return pair.breakdown[`${pair.from===id?'from':'to'}${kind==='ji'?'Ji':'Gang'}`];
  return kind==='ji' ? r.jiScores[id] : r.gangScores[id];
}
function collapse(entries: ScoreSummary['entries']): ScoreSummary {
  if (!entries.length) return {uniform:0,entries:[]};
  if (entries.every(e=>e.value===entries[0].value)) return {uniform:entries[0].value || 0,entries:[]};
  return {entries:entries.filter(e=>e.value!==0)};
}
export function settlementScoreSummary(r: SettlementResult, id: PlayerId, kind: SummaryCategory): ScoreSummary {
  const opponents=(r.activePlayerIds ?? IDS).filter(other=>other!==id);
  if (kind==='pattern') {
    if (r.paymentType!=='liuju') {
      const winners=r.huPlayers??(r.huPlayer===null?[]:[r.huPlayer]);
      return {uniform:winners.includes(id) ? r.huDetails?.[id]?.finalPatternScore??r.finalPatternScore : 0, entries:[]};
    }
    if (r.tingStatus[id]) return {uniform:0,entries:[]};
    return collapse(opponents.filter(other=>r.tingStatus[other]).map(other=>({playerId:other,value:-(r.pairResults.find(p=>p.from===id&&p.to===other)?.breakdown.patternPay ?? r.liujuPatternScores?.[other] ?? 0)})));
  }
  if (r.paymentType==='liuju') return {uniform:0,entries:[]};
  return collapse(opponents.filter(other=>r.tingStatus[id]||r.tingStatus[other]).map(other=>({
    playerId:other,value:ownScoreValue(r,id,other,kind)*(r.tingStatus[id]?1:-1),
  })));
}
