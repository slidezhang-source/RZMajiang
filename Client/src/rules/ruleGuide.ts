import { DEFAULT_CHICKEN_RULES, type ChickenRules } from '@engine/config/chicken';
import type { OpeningExchangeRules } from '@engine/config/exchange';
import { activePlayerIds, DEFAULT_GAME_RULES, type GameRules } from '@engine/config/game';
import { DEFAULT_SCORING_RULES, getPatternScore, type ScoringRules } from '@engine/config/scoring';
import { calcPatternTier } from '@engine/core/settlement';
import type { Card } from '@engine/types/card';
import type { Pattern, SpecialHu } from '@engine/types/game';

export type RuleGuideGroupId = 'basic' | 'pattern' | 'chicken' | 'special';
export const RULE_GUIDE_DENSITY_KEY = 'rz-mahjong-rule-guide-density';

type VisibleWhen = 'diLong' | 'seaBottom' | 'openingExchange' | 'shaBao' | 'shiSanLan' | 'baoTing' | 'suGuaDou'
  | 'chicken.changJi' | 'chicken.fanPaiJi' | 'chicken.jinJi' | 'chicken.chongFengJi';

type Score =
  | { kind: 'pattern'; key: Pattern }
  | { kind: 'ji'; key: 'changJiScore' | 'fanPaiJiScore' }
  | { kind: 'jiMultiplier'; key: 'jinJiMultiplier' | 'chongFengJiMultiplier' }
  | { kind: 'huMultiplier'; key: SpecialHu | 'suGuaDouMultiplier' }
  | { kind: 'gang' | 'seaBottom' };

export interface RuleGuideEntry {
  id: string;
  group: RuleGuideGroupId;
  title: string;
  summary: string;
  example: {
    tiles: Card[];
    highlight?: Card[];
    backCount?: number;
    caption: string;
  };
  score?: Score;
  details: string[];
  visibleWhen?: VisibleWhen;
}

export interface RuleContext {
  scoringRules: ScoringRules;
  chickenRules: ChickenRules;
  gameRules: GameRules;
  openingExchange?: OpeningExchangeRules | null;
}

const GROUPS: ReadonlyArray<{ id: RuleGuideGroupId; label: string }> = [
  { id: 'basic', label: '基础' },
  { id: 'pattern', label: '牌型' },
  { id: 'chicken', label: '捉鸡' },
  { id: 'special', label: '特殊' },
];

const W1: Card = { suit: 'wan', rank: 1 };
const W2: Card = { suit: 'wan', rank: 2 };
const W3: Card = { suit: 'wan', rank: 3 };
const W4: Card = { suit: 'wan', rank: 4 };
const W5: Card = { suit: 'wan', rank: 5 };
const W6: Card = { suit: 'wan', rank: 6 };
const W7: Card = { suit: 'wan', rank: 7 };
const W8: Card = { suit: 'wan', rank: 8 };
const W9: Card = { suit: 'wan', rank: 9 };

const T1: Card = { suit: 'tiao', rank: 1 };
const T2: Card = { suit: 'tiao', rank: 2 };
const T3: Card = { suit: 'tiao', rank: 3 };
const T4: Card = { suit: 'tiao', rank: 4 };
const T5: Card = { suit: 'tiao', rank: 5 };
const T6: Card = { suit: 'tiao', rank: 6 };

const P2: Card = { suit: 'tong', rank: 2 };
const P3: Card = { suit: 'tong', rank: 3 };
const P4: Card = { suit: 'tong', rank: 4 };
const P5: Card = { suit: 'tong', rank: 5 };
const P6: Card = { suit: 'tong', rank: 6 };
const P7: Card = { suit: 'tong', rank: 7 };
const P8: Card = { suit: 'tong', rank: 8 };
const P9: Card = { suit: 'tong', rank: 9 };

// 牌图在这里固定，胡牌合法性由 ruleGuide.test.ts 验证。
export const RULE_GUIDE_ENTRIES: readonly RuleGuideEntry[] = [
  {
    id: 'basic.draw_discard', group: 'basic', title: '摸打',
    summary: '轮到自己：手牌十三张时先摸一张；手里多一张时先打出一张。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, T2, T3, T4, T5, T6],
      highlight: [T6],
      caption: '摸到 6 条，再打出一张',
    },
    details: [
      '手牌多于十三张时必须先打一张。',
      '出牌后可被碰、杠、胡，优先级 胡 > 杠 > 碰。',
      '一炮多响时，点炮者对每名胡牌者各付一份。',
    ],
  },
  {
    id: 'basic.peng', group: 'basic', title: '碰',
    summary: '别人打出的牌配上自己两张相同牌即为碰，碰完立即打出一张。',
    example: {
      tiles: [T3, T3, T3],
      highlight: [T3],
      caption: '手里一对，碰别人打出的 3 条',
    },
    details: [
      '碰不形成通行证。',
      '碰后不摸牌，直接打出一张。',
      '同一张牌可碰可胡时，胡优先。',
    ],
  },
  {
    id: 'basic.gang', group: 'basic', title: '杠',
    summary: '四张相同成杠，分明杠、暗杠、补杠；杠后从牌墙尾部补摸一张。',
    example: {
      tiles: [P7, P7, P7, P7],
      caption: '四张 7 筒成杠',
    },
    score: { kind: 'gang' },
    details: [
      '明杠、暗杠、补杠分值随本套规则。',
      '杠后从牌墙尾部补摸一张。',
      '杠分不当场收，牌局结束统一结算。',
      '牌墙为空时，不能明杠、暗杠或补杠。',
    ],
  },
  {
    id: 'basic.hu', group: 'basic', title: '胡',
    summary: '四组面子加一对将，或七个对子，十四张成牌即为胡。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, T2, T3, T4, T5, T5],
      caption: '四组面子加一对将',
    },
    details: [
      '自摸：其余三家各付一份牌型分。',
      '点炮：点炮者独自支付一份。',
      '一炮多响：点炮者分别向每名胡牌者支付。',
    ],
  },
  {
    id: 'basic.bao_ting', group: 'basic', title: '报听',
    visibleWhen: 'baoTing',
    summary: '门清首次出牌，打出一张后就听牌可报听；报听后锁手，只能摸切或胡。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, P2, P3, P4, T5],
      highlight: [T5],
      caption: '打出一张后单听 5 条',
    },
    details: [
      '报听后不能碰、明杠、暗杠或补杠。',
      '摸牌后只能胡牌或打出刚摸的那张。',
      '响应他人弃牌时只能胡牌或过。',
      '报听后小牌点炮胡不受通行证限制。',
    ],
  },
  {
    id: 'basic.exchange', group: 'basic', title: '开局换牌',
    summary: '本套规则启用时，开局可与牌墙递补或与他人交换若干张。',
    example: {
      tiles: [W1, W2, W3],
      caption: '与牌墙或他人交换',
    },
    visibleWhen: 'openingExchange',
    details: [
      '换牌张数与方向由本套规则决定。',
      '换牌在发牌后、第一次出牌前完成。',
    ],
  },
  {
    id: 'pattern.normal', group: 'pattern', title: '小牌',
    summary: '没有构成大牌的最普通胡牌；点炮胡要有杠形成的通行证。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, T2, T3, T4, T5, T5],
      caption: '四组面子加一对将',
    },
    score: { kind: 'pattern', key: 'normal' },
    details: [
      '点炮胡必须有杠形成的通行证。',
      '自摸不受通行证限制。',
    ],
  },
  {
    id: 'pattern.da_dui_zi', group: 'pattern', title: '大对子',
    summary: '四组刻子（含杠）加一对将，整手没有顺子。',
    example: {
      tiles: [W1, W1, W1, W2, W2, W2, W3, W3, W3, T4, T4, T4, T5, T5],
      caption: '四组刻子加一对将',
    },
    score: { kind: 'pattern', key: 'da_dui_zi' },
    details: [
      '杠牌也算刻子。',
      '与单吊同时成立时只计单吊。',
    ],
  },
  {
    id: 'pattern.qing_yi_se', group: 'pattern', title: '清一色',
    summary: '所有牌（含碰杠）都是同一花色。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, W2, W3, W4, W5, W5],
      caption: '十四张全是万',
    },
    score: { kind: 'pattern', key: 'qing_yi_se' },
    details: [
      '碰牌区、杠牌区的牌也算同一花色。',
      '可与大对子、七对等叠加计分。',
    ],
  },
  {
    id: 'pattern.qi_dui', group: 'pattern', title: '七对',
    summary: '七个对子，必须门清。',
    example: {
      tiles: [W1, W1, W3, W3, W5, W5, T2, T2, T4, T4, P7, P7, P9, P9],
      caption: '七组对子',
    },
    score: { kind: 'pattern', key: 'qi_dui' },
    details: [
      '必须门清，有碰或杠就不成立。',
      '有四张相同牌时按龙七对，不再计七对。',
    ],
  },
  {
    id: 'pattern.long_qi_dui', group: 'pattern', title: '龙七对',
    summary: '七对里有一组四张相同；不再另计七对。',
    example: {
      tiles: [W1, W1, W1, W1, T2, T2, T3, T3, P4, P4, P5, P5, P6, P6],
      caption: '七对中含四张 1 万',
    },
    score: { kind: 'pattern', key: 'long_qi_dui' },
    details: [
      '必须门清。',
      '不再另计七对。',
      '分值跟随当前规则配置。',
    ],
  },
  {
    id: 'pattern.dan_diao', group: 'pattern', title: '单吊',
    summary: '四组面子全部碰或杠，手里只剩一对，以同牌成将；不再计大对子。',
    example: {
      tiles: [W1, W1, W1, T2, T2, T2, P3, P3, P3, W4, W4, W4, T5, T5],
      caption: '四副全碰，手上一对',
    },
    score: { kind: 'pattern', key: 'dan_diao' },
    details: [
      '四组面子必须全部碰或杠后成立。',
      '不再另计大对子。',
      '分值按当前规则结算。',
    ],
  },
  {
    id: 'pattern.di_long', group: 'pattern', title: '地龙',
    summary: '碰过一组、没有杠，暗手五个对子，只胡所碰那张的第四张。',
    example: {
      tiles: [W5, W5, W5, W1, W1, T2, T2, T3, T3, P4, P4, P6, P6, W5],
      highlight: [W5],
      caption: '碰 5 万，单听第四张',
    },
    score: { kind: 'pattern', key: 'di_long' },
    visibleWhen: 'diLong',
    details: [
      '碰过一组以上，或有过任何杠，都不成立。',
      '只听所碰那张牌的第四张。',
      '见杠三默认关闭，见杠五默认开启。',
    ],
  },
  {
    id: 'pattern.tian_hu', group: 'pattern', title: '天胡',
    summary: '拿到自己的第一张摸牌就胡；庄家开局多的一张算第一摸。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, T2, T3, T4, T5, T5],
      caption: '第一张摸牌即成胡',
    },
    score: { kind: 'pattern', key: 'tian_hu' },
    details: [
      '不分庄闲，拿到自己的第一张摸牌就胡。',
      '庄家开局多的一张算第一次摸牌。',
      '与地胡同时成立只计一次。',
    ],
  },
  {
    id: 'pattern.di_hu', group: 'pattern', title: '地胡',
    summary: '一张牌都没摸过时，胡别人打出的牌；庄家不会地胡。',
    example: {
      tiles: [W1, W2, W3, T4, T5, T6, T3, T4, T5, P7, P8, P9, P6, P6],
      caption: '未摸牌就胡第一张',
    },
    score: { kind: 'pattern', key: 'di_hu' },
    details: [
      '必须一张牌都没摸过。',
      '庄家开局已摸过，所以不会地胡。',
      '与天胡同时成立只计一次。',
    ],
  },
  {
    id: 'pattern.bao_ting_hu', group: 'pattern', title: '报听胡',
    visibleWhen: 'baoTing',
    summary: '报听之后，自摸或点炮胡都算报听胡。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, P2, P3, P4, T5, T5],
      highlight: [T5],
      caption: '报听后胡出听张',
    },
    score: { kind: 'pattern', key: 'bao_ting_hu' },
    details: [
      '报听后自摸或点炮胡都算。',
      '分值同报听胡配置项。',
    ],
  },
  {
    id: 'pattern.shi_san_lan', group: 'pattern', title: '十三烂',
    visibleWhen: 'shiSanLan',
    summary: '首次摸牌后未碰杠，手牌无重复且同门不相邻，可报十三烂。',
    example: {
      tiles: [W1, W3, W5, W7, W9, T1, T3, T5, { suit: 'tiao', rank: 7 }, { suit: 'tiao', rank: 9 }, P2, P4, P6, P8],
      caption: '可任选一张打出，系统再指定听张',
    },
    score: { kind: 'pattern', key: 'shi_san_lan' },
    details: [
      '声明后打出任意一张，系统从剩余手牌随机指定一张。',
      '全桌知道你报了十三烂，只有你能看到指定牌。',
      '锁手后只能胡指定牌，可自摸或点炮胡，不受缺一门限制。',
      '单独计分，不再叠加普通报听胡。',
    ],
  },
  {
    id: 'pattern.sha_bao_hu', group: 'pattern', title: '杀报胡',
    visibleWhen: 'shaBao',
    summary: '胡了已报听玩家打出的牌。',
    example: {
      tiles: [W1, W2, W3, T4, T5, T6, T3, T4, T5, P7, P8, P9, P6, P6],
      caption: '胡报听者打出的牌',
    },
    score: { kind: 'pattern', key: 'sha_bao_hu' },
    details: [
      '胡的是报听玩家打出的牌。',
      '小牌也无需通行证。',
      '分值同报听胡配置项。',
    ],
  },
  {
    id: 'chicken.chang_ji', group: 'chicken', title: '常鸡',
    summary: '本套规则指定的固定鸡牌，默认一条和八筒。',
    example: {
      tiles: [T1, P8],
      highlight: [T1, P8],
      caption: '一条、八筒是常鸡',
    },
    score: { kind: 'ji', key: 'changJiScore' },
    visibleWhen: 'chicken.changJi',
    details: [
      '默认一条、八筒，可在规则编辑器更换。',
      '听牌者算手牌与明牌区，未听牌只算明牌区。',
      '关闭后冲锋鸡、责任鸡、金鸡一并失效。',
    ],
  },
  {
    id: 'chicken.fan_pai_ji', group: 'chicken', title: '翻牌鸡',
    summary: '胡牌时翻一张牌，同花色的下一点为鸡；九之后回到一。',
    example: {
      tiles: [T3, T4],
      highlight: [T3],
      caption: '翻出 3 条，4 条是鸡',
    },
    score: { kind: 'ji', key: 'fanPaiJiScore' },
    visibleWhen: 'chicken.fanPaiJi',
    details: [
      '胡牌时翻一张，取同花色下一点；九之后回到一。',
      '「本鸡」开启时翻出的牌本身也算鸡。',
      '流局不翻牌鸡，也不结算鸡分。',
    ],
  },
  {
    id: 'chicken.jin_ji', group: 'chicken', title: '金鸡',
    summary: '翻牌鸡正好是常鸡时，这张常鸡按金鸡规则计。',
    example: {
      tiles: [P7, P8],
      highlight: [P8],
      caption: '翻 7 筒，八筒升金鸡',
    },
    score: { kind: 'jiMultiplier', key: 'jinJiMultiplier' },
    visibleWhen: 'chicken.jinJi',
    details: [
      '翻牌鸡正好是常鸡时生效。',
      '冲锋鸡按倍计时以金鸡分为基数。',
      '需同时开启常鸡与翻牌鸡。',
    ],
  },
  {
    id: 'chicken.chong_feng_ji', group: 'chicken', title: '冲锋鸡',
    summary: '每种常鸡第一次打出且没人碰杠，按冲锋鸡规则计给打出者。',
    example: {
      tiles: [T1],
      highlight: [T1],
      caption: '第一条鸡打出去了',
    },
    score: { kind: 'jiMultiplier', key: 'chongFengJiMultiplier' },
    visibleWhen: 'chicken.chongFengJi',
    details: [
      '每种常鸡只算第一次被打出的那张。',
      '打出后没人碰或杠才算冲锋鸡。',
      '关闭后责任鸡一并失效。',
    ],
  },
  {
    id: 'chicken.responsibility_ji', group: 'chicken', title: '责任鸡',
    summary: '首张常鸡被碰或杠后归碰杠者，碰杠者按冲锋鸡分与打出者结算。',
    example: {
      tiles: [T1, T1, T1],
      caption: '第一条鸡被碰走',
    },
    score: { kind: 'jiMultiplier', key: 'chongFengJiMultiplier' },
    visibleWhen: 'chicken.chongFengJi',
    details: [
      '首张常鸡被碰或杠后，这张鸡归碰杠者。',
      '碰杠者与打出者按冲锋鸡分结算。',
      '与其他玩家按常鸡分结算。',
    ],
  },
  {
    id: 'special.qiang_gang', group: 'special', title: '抢杠胡',
    summary: '补杠的第四张被抢胡；补杠不成立、不计杠分，按当前规则计分。',
    example: {
      tiles: [W5, W5, W5, W5],
      highlight: [W5],
      caption: '补杠的第四张被抢',
    },
    score: { kind: 'huMultiplier', key: 'qiang_gang' },
    details: [
      '只能抢补杠，不能抢明杠或暗杠。',
      '被抢后补杠不成立，也不计杠分。',
      '按当前规则计分。',
    ],
  },
  {
    id: 'special.gang_shang_hua', group: 'special', title: '杠上花',
    summary: '杠后补摸的牌直接自摸，按当前规则计分。',
    example: {
      tiles: [T2, T2, T2, T2, P9],
      highlight: [P9],
      caption: '杠后补摸 9 筒自摸',
    },
    score: { kind: 'huMultiplier', key: 'gang_shang_hua' },
    details: [
      '杠后补摸的牌直接自摸。',
      '按当前规则计分。',
      '可与素瓜豆叠加。',
    ],
  },
  {
    id: 'special.gang_shang_pao', group: 'special', title: '杠上炮',
    summary: '杠后补摸的牌打出去被胡，按当前规则计分，点炮者烧鸡烧杠。',
    example: {
      tiles: [W6, W6, W6, W6, W3],
      highlight: [W3],
      caption: '杠后打出的 3 万被胡',
    },
    score: { kind: 'huMultiplier', key: 'gang_shang_pao' },
    details: [
      '杠后补摸的牌打出后被胡。',
      '按当前规则计分。',
      '点炮者烧鸡烧杠，鸡分与杠分清零。',
    ],
  },
  {
    id: 'special.tong_xing_zheng', group: 'special', title: '通行证',
    summary: '有杠的玩家，小牌也能点炮胡；只给资格，不额外加分。',
    example: {
      tiles: [W6, W6, W6, W6],
      highlight: [W6],
      caption: '有杠才有通行证',
    },
    details: [
      '只由杠区形成：暗杠、明杠、补杠都算。',
      '单独碰牌不算通行证。',
      '只给点炮胡资格，不加分。',
    ],
  },
  {
    id: 'special.su_gua_dou', group: 'special', title: '素瓜豆',
    visibleWhen: 'suGuaDou',
    summary: '自摸且一张鸡都没有、又不是大牌，按当前规则计分。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, T2, T3, T4, T5, T5],
      caption: '自摸、无鸡、非大牌',
    },
    score: { kind: 'huMultiplier', key: 'suGuaDouMultiplier' },
    details: [
      '仅自摸适用，点炮胡不触发。',
      '必须一张鸡都没有。',
      '胡牌必须不是大牌。',
    ],
  },
  {
    id: 'special.sea_bottom', group: 'special', title: '海底捞月',
    summary: '进入海底后，胡牌按海底规则计分。',
    example: {
      tiles: [],
      backCount: 3,
      caption: '牌墙只剩三张',
    },
    score: { kind: 'seaBottom' },
    visibleWhen: 'seaBottom',
    details: [
      '从倒数第四张摸走、余三张时开始。',
      '按配置给最终牌型分加分或乘倍。',
      '流局不乘倍数。',
      '海底必胡开启时只能胡。',
    ],
  },
  {
    id: 'special.liuju', group: 'special', title: '流局查叫',
    summary: '牌墙摸完没人胡，未听牌者向每名听牌者支付其最高牌型分。',
    example: {
      tiles: [W1, W2, W3, W4, W5, W6, W7, W8, W9, P2, P3, P4, T5],
      highlight: [T5],
      caption: '听 5 条，等待查叫',
    },
    details: [
      '每名未听牌者向每名听牌者付其最高牌型分。',
      '流局不结鸡分与杠分。',
      '缺门模式下，花猪按天胡基础分赔付。',
    ],
  },
];

export function isEntryVisible(entry: RuleGuideEntry, rules: RuleContext): boolean {
  const { changJi, fanPaiJi, jinJi, chongFengJi } = rules.chickenRules.enabled;
  switch (entry.visibleWhen) {
    case 'baoTing': return rules.gameRules.baoTing !== false;
    case 'shiSanLan': return rules.gameRules.shiSanLan !== false;
    case 'shaBao': return rules.gameRules.baoTing !== false || rules.gameRules.shiSanLan !== false;
    case 'suGuaDou': return rules.scoringRules.suGuaDouEnabled !== false;
    case 'diLong': return rules.scoringRules.enabledPatterns.diLong;
    case 'seaBottom': return Boolean(rules.gameRules.seaBottom);
    case 'openingExchange': return rules.openingExchange != null;
    case 'chicken.changJi': return changJi;
    case 'chicken.fanPaiJi': return fanPaiJi;
    case 'chicken.jinJi': return jinJi && changJi && fanPaiJi;
    case 'chicken.chongFengJi': return chongFengJi && changJi;
    default: return true;
  }
}

function scoreLabel(score: Score | undefined, { scoringRules, gameRules }: RuleContext): string | undefined {
  const fixed = scoringRules.fixedScores;
  if (fixed && score) {
    let points: number | undefined;
    if (score.kind === 'jiMultiplier') points = score.key === 'jinJiMultiplier' ? fixed.jinJi : fixed.chongFengJi;
    if (score.kind === 'seaBottom') points = fixed.seaBottom;
    if (score.kind === 'huMultiplier' && score.key !== 'tong_xing_zheng') {
      points = score.key === 'suGuaDouMultiplier' ? fixed.suGuaDou : fixed[score.key];
    }
    if (points !== undefined) return String(points) + ' 分';
  }
  switch (score?.kind) {
    case 'pattern': {
      if (scoringRules.scoringMode === 'simple') {
        const tier = calcPatternTier([score.key], [], false);
        return `${tier} 阶 · ${scoringRules.tierScores[tier]} 分`;
      }
      return `${getPatternScore(scoringRules, score.key)} 分`;
    }
    case 'ji': return `${scoringRules.ji[score.key]} 分`;
    case 'jiMultiplier': return `×${scoringRules.ji[score.key]} 倍`;
    case 'huMultiplier': return `×${score.key === 'suGuaDouMultiplier'
      ? scoringRules.suGuaDouMultiplier : scoringRules.specialHuMultipliers[score.key]}`;
    case 'gang': {
      const { ming, an, bu } = scoringRules.gangScores;
      return `明 ${ming} / 暗 ${an} / 补 ${bu} 分`;
    }
    case 'seaBottom': return gameRules.seaBottom ? `×${gameRules.seaBottom.multiplier}` : undefined;
    default: return undefined;
  }
}

export function getRuleGuideGroups(input: Partial<RuleContext>) {
  const rules: RuleContext = {
    scoringRules: input.scoringRules ?? DEFAULT_SCORING_RULES,
    chickenRules: input.chickenRules ?? DEFAULT_CHICKEN_RULES,
    gameRules: input.gameRules ?? DEFAULT_GAME_RULES,
    openingExchange: input.openingExchange,
  };
  return GROUPS.map(group => ({
    ...group,
    entries: RULE_GUIDE_ENTRIES
      .filter(entry => entry.group === group.id && isEntryVisible(entry, rules))
      .map(entry => {
        const score = scoreLabel(entry.score, rules);
        if (entry.id !== 'special.sea_bottom') return { ...entry, scoreLabel: score };
        const range = rules.gameRules.seaBottom?.range;
        if (!range) return { ...entry, scoreLabel: score };
        const last = range === 'last';
        const caption = last ? '最后一张' : '最后一圈';
        const backCount = last ? 1 : activePlayerIds(rules.gameRules).length;
        const start = last ? '摸走最后一张牌时进入海底。' : '从摸走倒数第' + backCount + '张牌起进入海底。';
        return { ...entry, scoreLabel: score, example: { tiles: [], backCount, caption },
          details: [start, ...entry.details.slice(1)] };
      }),
  })).filter(group => group.entries.length > 0);
}
