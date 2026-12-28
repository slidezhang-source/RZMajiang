/**
 * 玩家动作定义
 */

import type { Card } from './card';

export type Action =
  | ExchangeAction
  | DiscardAction
  | PengAction
  | MingGangAction
  | AnGangAction
  | BuGangAction
  | HuAction
  | BaoTingAction
  | PassAction;

export interface ExchangeAction {
  type: 'exchange';
  cards: Card[];
}

export interface DiscardAction {
  type: 'discard';
  card: Card;
}

export interface PengAction {
  type: 'peng';
  /** 碰的哪张弃牌 */
  discard: Card;
}

export interface MingGangAction {
  type: 'ming_gang';
  /** 明杠的哪张弃牌 */
  discard: Card;
}

export interface AnGangAction {
  type: 'an_gang';
  /** 四张一样的牌 */
  cards: [Card, Card, Card, Card];
}

export interface BuGangAction {
  type: 'bu_gang';
  /** 补杠的牌 */
  card: Card;
}

export interface HuAction {
  type: 'hu';
}

export interface BaoTingAction {
  type: 'bao_ting';
  shiSanLan?: true;
  /** 报听同时打出的第一张牌。 */
  card: Card;
}

export interface PassAction {
  type: 'pass';
}

export interface ActionExecutionResult {
  accepted: boolean;
  message?: string;
  reason?:
    | 'game_over'
    | 'wrong_player'
    | 'not_pending_response'
    | 'already_responded'
    | 'illegal_action'
    | 'invalid_phase';
}
