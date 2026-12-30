import { exchangeCandidates } from '../exchange';
import { preferMissingSuitActions } from '../missingSuit';
import { EXPERT_VERSION } from '../types';
import { createSeededRandom, shuffle } from '../../core/table';
import { cardName } from '../../types/card';
import type { ExchangeAction } from '../../types/action';
import type { DecisionAction, DecisionSnapshot } from '../../types/snapshot';
import { countsOf, distance, tileId, tiles } from './shape';
import { search } from './search';
import { readTable, unseenCounts } from './table';

// 只复用上游协议列出的合法换牌组合。共用同批未知牌样本，比较换后距离与退步风险。
export function expertExchange(s: DecisionSnapshot, actions: ExchangeAction[] = exchangeCandidates(s)) {
  const pool = unseenCounts(s).flatMap((n, i) => Array<number>(n).fill(i));
  const random = createSeededRandom(5349);
  const samples = Array.from({ length: 32 }, () => shuffle(pool, random));
  const rule = { fixed: 0, fixedSuits: 0, missingSuit: Boolean(s.gameRules?.missingSuit), dragon: -1 };
  const ranked = actions.map(action => {
    const kept = countsOf(s.self.hand);
    for (const c of action.cards) kept[tileId(c)]--;
    let score = 0;
    for (const sample of samples) {
      const hand = kept.slice();
      for (let j = 0; j < action.cards.length; j++) hand[sample[j]]++;
      const d = distance(hand, rule);
      score += (d < 0 ? 12 : d === 0 ? 2 : -d - 0.15 * d * d) - action.cards.length * 0.018;
    }
    return { action, score };
  });
  ranked.sort((a, b) => b.score - a.score);
  if (!ranked.length) throw new Error('没有合法换牌组合');
  return ranked[0].action;
}

export function decideExpert(s: DecisionSnapshot, choices?: DecisionAction[]) {
  const actions = choices ?? (s.phase === 'exchange' ? exchangeCandidates(s) : s.availableActions);
  if (!actions.length) throw new Error('专家决策需要合法动作');
  function result(action: DecisionAction, reasonCode: string, rationale: string, confidence: number) {
    const index = actions.indexOf(action);
    if (index < 0) throw new Error('专家决策超出合法候选');
    return { index, action, reasonCode, model: EXPERT_VERSION, confidence, rationale: '专家 · ' + rationale };
  }
  if (s.phase === 'exchange') {
    const action = expertExchange(s, actions.filter((a): a is ExchangeAction => a.type === 'exchange'));
    return result(action, 'EXPERT_EXCHANGE', '按 32 组未知牌样本比较换牌后的向听数和退步风险。', 0.6);
  }
  const hu = actions.find(a => a.type === 'hu');
  if (hu) {
    const source = hu.source === 'self_draw' ? '自摸' : hu.robbingKong ? '抢杠胡' : '接炮';
    return result(hu, 'EXPERT_WIN', source + cardName(hu.card) + '，立即胡牌。', 1);
  }
  if (actions.length === 1) return result(actions[0], 'EXPERT_FORCED', '当前只有一个合法动作。', 1);
  // 十三烂的听张由引擎从余牌抽定，声明前只比较各张的杀报风险。
  const declarations = actions.filter(a => a.type === 'bao_ting' && a.shiSanLan);
  if (declarations.length) {
    const table = readTable(s);
    const risk = (action: DecisionAction) => action.type === 'bao_ting'
      ? table.loss(tileId(action.card), 'declare') : Infinity;
    const best = declarations.reduce((a, b) => risk(a) <= risk(b) ? a : b);
    return result(best, 'EXPERT_SHI_SAN_LAN', '首摸十三烂，选择杀报风险较低的牌报听。', 0.9);
  }
  const legal = preferMissingSuitActions(s, actions, a => a);
  const [best, ...rest] = search(readTable(s), legal);
  const alt = rest.find(line => line.action !== best.action);
  const confidence = alt ? 0.5 + 0.45 * (1 - Math.exp((alt.score - best.score) / 5)) : 1;
  const prefix = best.action.type === 'peng' ? '碰后打' + cardName(tiles[best.cut]) + '，'
    : best.action.type.endsWith('gang') ? '杠后补摸前，' : '';
  const status = best.distance === 0
    ? '听牌，未见 ' + best.live + ' 张，其中常规可接炮 ' + best.ron + ' 张'
    : best.distance + ' 向听，有效进张 ' + best.live + ' 张';
  return result(best.action, 'EXPERT_' + best.action.type.toUpperCase(),
    prefix + status + '。估计风险 ' + best.risk.toFixed(1) + ' 分。', confidence);
}
