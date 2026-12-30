import { seaBottomActive } from '../../config/game';
import { calcOwnedJiScore, calcResponsibilityJiAdjustments, getFanPaiJiCards, getPlayerPatterns, getPlayerTingCards, hasBigHandPattern } from '../../core/rules';
import { applySeaBottom, calcPatternScore } from '../../core/settlement';
import type { DecisionAction } from '../../types/snapshot';
import type { DiscardRecord, GangEntry, PlayerState } from '../../types/game';
import { cardsOf, countsOf, distance, tileId, tiles, type ShapeRules } from './shape';
import { clamp, sum, type Table } from './table';

interface Position {
  hand: number[];
  rules: ShapeRules;
  player: PlayerState;
  cut: number;
  kong: boolean;
  claim: boolean;
  declare: boolean;
}

// 统一投影为出牌后或杠后尚未补摸的 13 - 3m 张暗手。碰有一次强制弃牌。
function positions(t: Table, a: DecisionAction): Position[] {
  const { self, gameRules, discardsByPlayer } = t.s;
  const hand = countsOf(self.hand);
  let pengArea = self.pengArea;
  let gangArea = self.gangArea;
  let cut = -1;
  if (a.type === 'peng') {
    hand[tileId(a.discard)] -= 2;
    pengArea = [...pengArea, a.discard, a.discard, a.discard];
  } else if (a.type === 'discard' || a.type === 'bao_ting') {
    cut = tileId(a.card);
    hand[cut]--;
  } else if (a.type === 'ming_gang' || a.type === 'an_gang' || a.type === 'bu_gang') {
    const card = a.type === 'ming_gang' ? a.discard : a.type === 'an_gang' ? a.cards[0] : a.card;
    hand[tileId(card)] -= a.type === 'ming_gang' ? 3 : a.type === 'an_gang' ? 4 : 1;
    if (a.type === 'bu_gang') pengArea = pengArea.filter(c => tileId(c) !== tileId(card));
    const entry: GangEntry = { cards: [card, card, card, card],
      type: a.type === 'ming_gang' ? 'ming' : a.type === 'an_gang' ? 'an' : 'bu',
      ...(a.type === 'ming_gang' ? { fromPlayer: a.respondingTo.playerId } : {}) };
    gangArea = [...gangArea, entry];
  }
  const fixedSuits = [...pengArea, ...gangArea.map(g => g.cards[0])]
    .reduce((mask, c) => mask | (1 << Math.floor(tileId(c) / 9)), 0);
  const rules = { fixed: pengArea.length / 3 + gangArea.length, fixedSuits,
    missingSuit: Boolean(gameRules?.missingSuit),
    dragon: t.rules.enabledPatterns.diLong && !gangArea.length && pengArea.length === 3 ? tileId(pengArea[0]) : -1 };
  const declare = a.type === 'bao_ting';
  const player = { ...self, gameRules, pengArea, gangArea, isBaoTing: declare || self.isBaoTing,
    isTing: false, discardHistory: discardsByPlayer[self.id] };
  const base = { player, rules, hand, cut, kong: gangArea !== self.gangArea,
    claim: a.type === 'peng' || a.type === 'ming_gang', declare };
  if (a.type !== 'peng') return [base];
  const results: Position[] = [];
  for (let i = 0; i < 27; i++) {
    if (!hand[i]) continue;
    const next = hand.slice();
    next[i]--;
    results.push({ ...base, hand: next, cut: i });
  }
  return results;
}

function potential(t: Table, p: Position, d: number) {
  const suits = [0, 0, 0];
  let pairs = 0, trips = 0, doubles = 0;
  for (let i = 0; i < 27; i++) {
    const n = p.hand[i];
    suits[Math.floor(i / 9)] += n;
    pairs += n >> 1;
    if (n >= 3) trips++;
    if (n === 2 && t.left[i] > 0) doubles++;
  }
  const { fixed, fixedSuits, dragon } = p.rules;
  const flush = Math.max(...suits.map((n, s) => fixedSuits & ~(1 << s) ? 0 : n + fixed * 3));
  const seven = !fixed ? clamp((pairs - 2) / 4) ** 2 : 0;
  const allTrips = clamp((2 * (trips + fixed) + doubles - 4) / 4) ** 2;
  const diLong = dragon >= 0 && t.left[dragon] ? clamp((pairs - 2) / 3) ** 2 : 0;
  const pure = clamp((flush - 8) / 5) ** 2;
  const scores = t.scoring.patternScores;
  const route = pure * scores.qing_yi_se + Math.max(seven * scores.qi_dui,
    allTrips * scores.da_dui_zi, diLong * scores.long_qi_dui * 0.4);
  return Math.min(6, route * (0.15 + 0.07 * Math.min(2, d))) * (1 - 0.6 * t.elapsed);
}

// 后继节点只展开能降低向听数的摸牌。在每个分支重新选舍牌，扣除已摸的一张。
function followUp(t: Table, p: Position, d: number, drawn: number) {
  const h = p.hand;
  let best = 0;
  for (let cut = 0; cut < 27; cut++) {
    if (!h[cut] || cut === drawn) continue;
    h[cut]--;
    if (distance(h, p.rules) === d - 1) {
      let outs = 0;
      const ready = d === 1 ? { ...p.player, hand: cardsOf(h) } : null;
      const dragon = p.rules.dragon >= 0 && h.every(n => !(n & 1)) ? p.rules.dragon : -1;
      for (let i = 0; i < 27; i++) {
        const n = t.left[i] - Number(i === drawn);
        if (n <= 0) continue;
        h[i]++;
        if (distance(h, p.rules) < d - 1 || (ready && i === dragon)) {
          outs += n;
          if (ready) {
            const patterns = getPlayerPatterns(ready, tiles[i], { scoringRules: t.rules });
            if (hasBigHandPattern(patterns)) {
              const points = calcPatternScore(patterns, [], false, t.scoring);
              outs += n * Math.min(2, points / 15);
            }
          }
        }
        h[i]--;
      }
      best = Math.max(best, outs - 0.5 * t.loss(cut, 'discard'));
    }
    h[cut]++;
  }
  return best;
}

function improvements(t: Table, p: Position, d: number, deep: boolean) {
  let live = 0, next = 0, calls = 0;
  for (let i = 0; i < 27; i++) {
    const n = t.left[i];
    if (!n) continue;
    p.hand[i]++;
    if (distance(p.hand, p.rules) < d) {
      live += n;
      if (p.hand[i] === 3) calls += n;
      if (deep) next += n * followUp(t, p, d, i);
    }
    p.hand[i]--;
  }
  return { live, next: live ? next / live : 0, calls };
}

// 在当前公开信息下，条件于先摸到 winning，再从剩余未知牌翻鸡。
function plainChance(t: Table, p: Position, winning: number) {
  if (t.s.wallRemaining <= 1 || !t.chicken.enabled.fanPaiJi || t.unseen < 2) return 1;
  const own = p.hand.slice();
  own[winning]++;
  if (p.cut >= 0) own[p.cut]++;
  for (const c of p.player.pengArea) own[tileId(c)]++;
  for (const g of p.player.gangArea) own[tileId(g.cards[0])]++;
  if (t.s.discardRecords) {
    for (const r of t.s.discardRecords) if (!r.claimType && r.playerId === t.s.playerId) own[tileId(r.card)]++;
  } else {
    for (const c of p.player.discardHistory) own[tileId(c)]++;
  }
  let clean = 0;
  for (let i = 0; i < 27; i++) {
    const n = t.left[i] - Number(i === winning);
    if (n > 0 && !getFanPaiJiCards(tiles[i], t.chicken).some(c => own[tileId(c)])) clean += n;
  }
  return clean / (t.unseen - 1);
}

function readyValue(t: Table, p: Position, chickenCount: number) {
  const player = { ...p.player, hand: cardsOf(p.hand) };
  const waits = getPlayerTingCards(player, t.rules);
  if (!waits.length) return null;
  let live = 0, ron = 0, drawPoints = 0, ronPoints = 0, max = 0;
  for (const card of waits) {
    const i = tileId(card);
    const n = t.left[i];
    const patterns = getPlayerPatterns(player, card, { scoringRules: t.rules });
    const base = calcPatternScore(patterns, [], false, t.scoring);
    max = Math.max(max, base);
    if (n === 0) continue;
    live += n;
    const big = hasBigHandPattern(patterns);
    const plain = !big && !chickenCount && !t.common[i];
    const zimo = calcPatternScore(patterns, [], plain, t.scoring);
    const draw = plain ? base + plainChance(t, p, i) * (zimo - base) : zimo;
    drawPoints += n * applySeaBottom(draw, t.scoring, t.sea);
    if (big || player.gangArea.length) {
      ron += n;
      ronPoints += n * applySeaBottom(base, t.scoring, t.sea);
    }
    if (t.declared) {
      const kill = calcPatternScore([...patterns.filter(x => x !== 'normal'), 'sha_bao_hu'], [], false, t.scoring);
      const extra = kill - (big || player.gangArea.length ? base : 0);
      ronPoints += n * (t.scoring.fixedScores?.seaBottom === undefined ? extra * (t.sea ?? 1) : extra)
        * t.declared / t.others;
    }
  }
  // 多家可能抢先结束。剩余未知牌含对手暗手，不能把活张全算成墙内牌。
  const turns = t.s.wallRemaining / t.seats;
  const draws = Math.min(turns, 5.5 - 0.7 * t.declared);
  const mass = live + 0.54 * (ron * t.others + (live - ron) * t.declared);
  const hit = 1 - Math.exp(-mass * draws / Math.max(1, t.unseen));
  const reward = mass ? hit * t.others * (drawPoints + 0.54 * ronPoints) / mass : 0;
  const drawChance = Math.exp(-t.s.wallRemaining / (2 * t.seats));
  const audit = drawChance * Math.max(0.15, t.others - t.ready) * max;
  const lock = p.declare ? (live ? 2.6 + 2 / live : 12) : 0;
  const score = t.s.wallRemaining === 0 ? 18 + audit : 5 + 0.68 * reward + 0.58 * audit + Math.min(7, live * 0.8)
    + 0.25 * ron - lock + 4 * t.elapsed;
  return { live, ron, score };
}

function assets(t: Table, p: Position) {
  const { scoring, chicken, s } = t;
  const gang = sum(p.player.gangArea.map(g => scoring.gangScores[g.type] * (g.type === 'ming' ? 1 : t.others)));
  const records: DiscardRecord[] = s.discardRecords?.slice() ?? [];
  if (p.claim && records.length) {
    const last = records.length - 1;
    records[last] = { ...records[last], claimedBy: s.playerId, claimType: p.kong ? 'ming_gang' : 'peng' };
  }
  const discardHistory = [...p.player.discardHistory];
  if (p.cut >= 0) {
    const card = tiles[p.cut];
    discardHistory.push(card);
    records.push({ playerId: s.playerId, card, afterMeld: p.claim || s.afterKong });
  }
  const player = { ...p.player, hand: [], discardHistory };
  const visible = calcOwnedJiScore(player, records, false, undefined, scoring, chicken).score;
  const responsibility = calcResponsibilityJiAdjustments(records, undefined, scoring, chicken);
  const bonus = sum(Object.values(responsibility[s.playerId] ?? {}));
  const hidden = sum(p.hand.map((count, i) => count * t.common[i])) * scoring.ji.changJiScore;
  return { gang, hidden: hidden * t.others, open: visible * t.others + bonus, count: visible + hidden };
}

// 枚举杠尾补摸。胡牌分支按杠上花结算，其余分支允许从所有暗牌中择安全牌打出。
// 只计相对补摸前的增量，已有杠分与听牌收益由外层统一计算。
function replacement(t: Table, p: Position, d: number, chickens: number, burn: number) {
  const h = p.hand;
  const sea = seaBottomActive(t.s.gameRules, t.s.wallRemaining - 1)
    ? t.s.gameRules!.seaBottom!.multiplier : undefined;
  const danger = tiles.map((_, i) => t.loss(i, 'kong') * burn);
  let improvement = 0, risk = 0;
  for (let i = 0; i < 27; i++) {
    if (!t.left[i]) continue;
    const prob = t.left[i] / Math.max(1, t.unseen);
    h[i]++;
    if (distance(h, p.rules) === -1) {
      const player = { ...p.player, hand: cardsOf(h) };
      const patterns = getPlayerPatterns(player, tiles[i], { handIncludesHuCard: true, scoringRules: t.rules });
      const plain = !hasBigHandPattern(patterns) && !chickens && !t.common[i];
      const base = calcPatternScore(patterns, ['gang_shang_hua'], false, t.scoring);
      const clean = calcPatternScore(patterns, ['gang_shang_hua'], plain, t.scoring);
      const value = plain ? base + plainChance(t, p, i) * (clean - base) : base;
      improvement += prob * t.others * applySeaBottom(value, t.scoring, sea);
    } else {
      let gain = 0, loss = danger[i];
      for (let j = 0; j < 27; j++) {
        if (j === i || !h[j]) continue;
        h[j]--;
        const delta = (d - distance(h, p.rules)) * (d === 1 ? 15 : 9);
        h[j]++;
        if (delta - danger[j] > gain - loss) {
          gain = delta;
          loss = danger[j];
        }
      }
      improvement += prob * gain;
      risk += prob * loss;
    }
    h[i]--;
  }
  return { improvement, risk };
}

export interface Line {
  action: DecisionAction;
  cut: number;
  distance: number;
  live: number;
  ron: number;
  next: number;
  risk: number;
  score: number;
}

function evaluate(t: Table, a: DecisionAction, p: Position, deep: boolean): Line {
  const owned = assets(t, p);
  let d = Math.max(0, distance(p.hand, p.rules));
  const ready = d === 0 ? readyValue(t, p, owned.count) : null;
  if (!ready && !d) d = 1;
  const { live, next, calls } = ready ? { live: ready.live, next: 0, calls: 0 }
    : improvements(t, p, d, deep && d <= 2);
  const turns = t.s.wallRemaining / t.seats;
  const progress = (live + calls * 1.35) / Math.max(1, t.unseen);
  const speed = 1 - Math.exp(-progress * Math.min(6, turns));
  const chance = ready ? 1 : clamp((speed + 0.27 * (1 - t.elapsed)) ** (0.72 * d) * 0.91);
  const stake = chance * (owned.open + owned.gang + owned.hidden)
    - (1 - chance) * (owned.open + owned.gang) * (0.26 + t.ready / (2 * t.others));
  // 先比较能否及时听牌，再用后续进张数和成牌分值区分同向听的打法。
  let score = ready?.score ?? (-11.5 * d + 7.5 * speed + Math.min(7, (live + calls * 1.3) * 0.16)
    + (d === 1 ? Math.min(6, next * 0.83) : Math.min(4, next * 0.2))
    + potential(t, p, d));
  if (!t.s.wallRemaining && !ready) score = 0;
  score += stake * 0.63 * (1 - Math.exp(-t.s.wallRemaining / 6));
  const loss = p.cut < 0 ? 0 : t.loss(p.cut, t.s.afterKong ? 'kong' : p.declare ? 'declare' : 'discard');
  let risk = loss * (t.s.afterKong ? 1 + (owned.gang + owned.open) / 28 : 1);
  if (p.cut >= 0 && t.common[p.cut] && t.left[p.cut] >= 2) {
    risk += (t.river[p.cut] ? 0.24 : 0.7) * t.left[p.cut] * (1 - t.elapsed);
  }
  if (p.claim && !p.kong) score -= 0.65 + (p.rules.fixed === 1 ? 0.35 : 0);
  if (p.kong) {
    const burn = 1 + (owned.gang + owned.open) / 28;
    const draw = replacement(t, p, d, owned.count, burn);
    risk += draw.risk;
    if (a.type === 'bu_gang') risk += t.loss(tileId(a.card), 'rob') * burn;
    score += draw.improvement + (p.player.gangArea.length === 1 ? 2.5 : 0.5);
  }
  score -= risk * (ready ? 1.2 : 1.55 + t.elapsed + 0.4 * t.declared);
  return { action: a, cut: p.cut, distance: d, live, ron: ready?.ron ?? 0, next, risk, score };
}

export function search(t: Table, actions: DecisionAction[]): Line[] {
  const candidates = actions.flatMap(a => positions(t, a).map(p => ({ a, p, d: distance(p.hand, p.rules) })));
  const best = Math.min(...candidates.map(c => c.d));
  return candidates.map(({ a, p, d }) => evaluate(t, a, p, d === best && t.s.wallRemaining > 0))
    .sort((a, b) => b.score - a.score || a.risk - b.risk || a.cut - b.cut);
}
