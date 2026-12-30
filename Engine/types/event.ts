/**
 * 引擎事件定义
 * 引擎通过 emit 这些事件通知上层
 */

import type { Card } from './card';
import type { DealStep, PlayerId, SeatNumber, GangType, SettlementResult } from './game';
import type { DecisionAction, DecisionSnapshot } from './snapshot';

export type GameEvent =
  | {type:'exchange:status'; rules: import('../config/exchange').OpeningExchangeRules; submitted: PlayerId[]}
  | {type:'exchange:resolved'; source:'players'|'wall'; direction:1|-1|2|null; hands:Record<PlayerId,Card[]>; outgoing:Record<PlayerId,Card[]>; incoming:Record<PlayerId,Card[]>; wallRemaining:number}
  | GameStartEvent
  | TurnStartEvent
  | DrawEvent
  | DecisionSnapshotEvent
  | ActionRequestEvent
  | DiscardEvent
  | PengEvent
  | GangEvent
  | { type: 'bao_ting'; shiSanLan?: true; player: PlayerId; card: Card }
  | HuEvent
  | ChongFengJiEvent
  | ResponsibilityJiEvent
  | SettlementEvent
  | GameOverEvent;

/** 游戏开始 */
export interface GameStartEvent {
  type: 'game:start';
  dealer: PlayerId;
  /** 玩家输入的绝对座次。 */
  humanSeat: SeatNumber;
  /** 本局庄家的绝对座次。 */
  dealerSeat: SeatNumber;
  /** 归一化后的 uint32 随机数种子。 */
  seed: number;
  /** 各玩家手牌 */
  hands: Record<PlayerId, Card[]>;
  /** 按真实麻将流程产生的 17 个发牌批次。 */
  dealSteps: DealStep[];
  /** 剩余牌墙数量 */
  wallRemaining: number;
}

/** 回合开始（轮到某玩家） */
export interface TurnStartEvent {
  type: 'turn:start';
  player: PlayerId;
}

/** 摸牌 */
export interface DrawEvent {
  type: 'draw';
  player: PlayerId;
  card: Card;
}

/** 请求玩家做出动作 */
export interface ActionRequestEvent {
  type: 'action:request';
  player: PlayerId;
  available: DecisionAction[];
  snapshot: DecisionSnapshot;
}

/** 每次请求玩家决策前产生，AI 与外部监听者收到同一份快照。 */
export interface DecisionSnapshotEvent {
  type: 'decision:snapshot';
  snapshot: DecisionSnapshot;
}

/** 出牌 */
export interface DiscardEvent {
  type: 'discard';
  player: PlayerId;
  card: Card;
}

/** 碰牌 */
export interface PengEvent {
  type: 'peng';
  player: PlayerId;
  /** 碰的牌 */
  card: Card;
  /** 所响应弃牌的来源玩家 */
  fromPlayer: PlayerId;
}

/** 杠牌 */
export interface GangEvent {
  type: 'gang';
  player: PlayerId;
  gangType: GangType;
  /** 杠的牌 */
  card: Card;
  /** 明杠所响应弃牌的来源玩家 */
  fromPlayer?: PlayerId;
}

/** 胡牌 */
export interface HuEvent {
  type: 'hu';
  player: PlayerId;
  /** 点炮者（自摸时为 undefined） */
  dianPaoPlayer?: PlayerId;
  /** 胡的牌 */
  card: Card;
  /** 是否自摸 */
  isSelfDraw: boolean;
}

/** 首张常鸡无人响应后，正式成为冲锋鸡。 */
export interface ChongFengJiEvent {
  type: 'chong_feng_ji';
  player: PlayerId;
  card: Card;
}

/** 首张常鸡被碰、明杠或胡牌认领后，正式成为责任鸡。 */
export interface ResponsibilityJiEvent {
  type: 'responsibility_ji';
  /** 获得责任鸡的玩家 */
  player: PlayerId;
  /** 打出责任鸡、承担责任的玩家 */
  fromPlayer: PlayerId;
  card: Card;
  claimType: 'peng' | 'ming_gang' | 'hu';
}

/** 结算 */
export interface SettlementEvent {
  type: 'settlement';
  result: SettlementResult;
}

/** 游戏结束 */
export interface GameOverEvent {
  type: 'game:over';
  result: SettlementResult;
}
