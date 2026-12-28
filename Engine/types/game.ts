/**
 * 游戏状态类型定义
 */

import type { Card } from './card';

export type PlayerId = 0 | 1 | 2 | 3;
export type SeatNumber = 1 | 2 | 3 | 4;

/** 可复现牌局的开局配置；座次是玩家自己的绝对座次。 */
export interface GameStartOptions {
  humanSeat: SeatNumber;
  seed: number;
  /** 固定庄家；不洗牌续局时由上一局胡牌者坐庄。 */
  dealer?: PlayerId;
  /** 可选的固定牌墙；数组尾部是下一张摸出的牌。非法或不完整时自动洗牌。 */
  wall?: Card[];
}

/** 一次实际发牌动作：按顺序给某位玩家摸 4 张或 1 张。 */
export interface DealStep {
  playerId: PlayerId;
  cards: Card[];
}

/** 游戏阶段 */
export type Phase =
  | 'idle'
  | 'deal'
  | 'exchange'
  | 'draw'
  | 'discard'
  | 'response'
  | 'settlement';

/** 杠的类型 */
export type GangType = 'ming' | 'an' | 'bu';

/** 杠区条目 */
export interface GangEntry {
  cards: Card[];
  type: GangType;
  /** 明杠时，被杠弃牌的来源玩家 */
  fromPlayer?: PlayerId;
}

/** 全桌按时间顺序记录的出牌 */
export interface DiscardRecord {
  afterMeld?: boolean;
  playerId: PlayerId;
  card: Card;
  claimedBy?: PlayerId;
  /** 一炮多响时，同一张胡牌牌可同时被多名胡牌者认领。 */
  huClaimedBy?: PlayerId[];
  claimType?: 'peng' | 'ming_gang' | 'hu';
}

/** 玩家状态 */
export interface PlayerState {
  gameRules?: import('../config/game').GameRules;
  id: PlayerId;
  hand: Card[];
  pengArea: Card[];       // 碰的牌（存3张牌面值）
  gangArea: GangEntry[];  // 杠区
  discardHistory: Card[]; // 打出历史（用于冲锋鸡判定）
  isTing: boolean;
  isBaoTing: boolean;
  /** 私有听张，声明后整局固定。 */
  shiSanLanWait?: Card;
  /** 本轮是否已报听 */
  hasBaoTing: boolean;
}

/** 牌桌状态 */
export interface TableState {
  gameRules?: import('../config/game').GameRules;
  openingExchange?: {
    rules: import('../config/exchange').OpeningExchangeRules;
    submitted: PlayerId[];
  };
  wall: Card[];           // 牌墙
  discardZone: Card[];    // 弃牌堆
  discardRecords: DiscardRecord[]; // 全桌真实出牌次序（包含后续被碰杠的牌）
  currentPhase: Phase;
  currentPlayer: PlayerId;
  dealer: PlayerId;
  turnCount: number;
  /** 当前待响应的弃牌（最后一张） */
  lastDiscard?: Card;
  /** 当前待响应弃牌是否来自杠后补摸后的立即出牌 */
  lastDiscardIsGangShangPao?: boolean;
  pendingBuGang?: boolean;
  /** 上一张被摸的牌（用于补杠判定） */
  lastDrawn?: Card;
  /** 拥有通行证的玩家（有杠的玩家） */
  tongXingZheng: Set<PlayerId>;
}

/** 游戏完整上下文 */
export interface GameContext {
  players: PlayerState[];
  table: TableState;
}

/** 牌型 */
export type Pattern =
  | 'normal'
  | 'da_dui_zi'
  | 'dan_diao'
  | 'qing_yi_se'
  | 'qi_dui'
  | 'long_qi_dui'
  | 'di_long'
  | 'tian_hu'
  | 'di_hu'
  | 'bao_ting_hu'
  | 'shi_san_lan'
  | 'sha_bao_hu';

/** 特殊胡 */
export type SpecialHu =
  | 'qiang_gang'
  | 'gang_shang_hua'
  | 'gang_shang_pao'
  | 'tong_xing_zheng';

/** 逐对结算明细 */
export interface PairSettlement {
  from: PlayerId;
  to: PlayerId;
  amount: number;
  breakdown: {
    fromJi: number;
    fromGang: number;
    toJi: number;
    toGang: number;
    patternPay: number;
  };
}

/**
 * 责任鸡逐对补差：第一层为鸡牌持有人，第二层为责任人，数值为常鸡升级为冲锋鸡的差额。
 */
export type ResponsibilityJiAdjustments = Partial<
  Record<PlayerId, Partial<Record<PlayerId, number>>>
>;

/** 玩家本局各计分维度的实际净收付；赔付为负数。 */
export interface PlayerScoreBreakdown {
  pattern: number;
  ji: number;
  gang: number;
  total: number;
}

/** 结算时公开的玩家最终牌面 */
export interface SettlementPlayerCards {
  id: PlayerId;
  hand: Card[];
  pengArea: Card[];
  gangArea: GangEntry[];
  /** 该玩家打出的常鸡和翻牌鸡 */
  revealedJi: Array<{
    card: Card;
    /** 是否为全桌第一张打出的该种常鸡 */
    isChongFengJi: boolean;
  }>;
}

/** 单个胡牌者在联合结算中的牌型信息。 */
export interface HuSettlementDetail {
  playerId: PlayerId;
  patterns: Pattern[];
  specialHu: SpecialHu[];
  patternScore: number;
  finalPatternScore: number;
  isSuGuaDou: boolean;
  winningCard?: Card;
}

/** 结算结果 */
/** 每名玩家针对每个对手的杠牌值（抵扣双方数值之前）。 */
export type GangScoresByOpponent = Record<PlayerId, Partial<Record<PlayerId, number>>>;

export interface SettlementResult {
  seaBottomMultiplier?: number;
  activePlayerIds?: PlayerId[];
  flowerPigPlayers?: PlayerId[];
  flowerPigPenalty?: number;
  gangScoresByOpponent?: GangScoresByOpponent;
  dealer?: PlayerId;
  liujuPatternScores?: Record<PlayerId, number>;
  responsibilityJi?: ResponsibilityJiAdjustments;
  /** 胡牌者（流局时为 null） */
  huPlayer: PlayerId | null;
  /** 本次结算的全部胡牌者；一炮多响时包含多名玩家。 */
  huPlayers?: PlayerId[];
  /** 每名胡牌者各自的牌型与最终牌型分。 */
  huDetails?: Partial<Record<PlayerId, HuSettlementDetail>>;
  /** 牌型 */
  patterns: Pattern[];
  /** 特殊胡 */
  specialHu: SpecialHu[];
  /** 牌型基础分 */
  patternScore: number;
  /** 最终牌型分（乘特殊胡/素瓜豆后） */
  finalPatternScore: number;
  /** 支付类型 */
  paymentType: 'zimo' | 'dianpao' | 'liuju';
  /** 点炮者 */
  dianPaoPlayer?: PlayerId;
  /** 本局胡牌牌张 */
  winningCard?: Card;
  /** 牌墙实际翻出的牌 */
  flippedCard?: Card;
  /** 根据翻牌规则得到的翻牌鸡 */
  fanPaiJi?: Card;
  /** 默认下一点鸡，加上可选本鸡、上一点鸡后得到的全部翻牌鸡。 */
  fanPaiJiCards?: Card[];
  /** 本局实际使用的常鸡牌。 */
  changJiCards?: Card[];
  /** 本局是否启用金鸡规则，供结算展示与实际计分保持一致。 */
  jinJiEnabled?: boolean;
  /** 是否为素瓜豆 */
  isSuGuaDou: boolean;
  /** 每人鸡分 */
  jiScores: Record<PlayerId, number>;
  /** 每人杠分 */
  gangScores: Record<PlayerId, number>;
  /** 每人听牌状态 */
  tingStatus: Record<PlayerId, boolean>;
  /** 逐对明细 */
  pairResults: PairSettlement[];
  /** 每人本局净额 */
  totals: Record<PlayerId, number>;
  /** 每人牌型、鸡、杠三个维度的实际净收付 */
  scoreBreakdowns: Record<PlayerId, PlayerScoreBreakdown>;
  /** 结算时公开的四名玩家最终牌面 */
  playerCards: Record<PlayerId, SettlementPlayerCards>;
}
