import type {
  AnGangAction,
  BaoTingAction,
  BuGangAction,
  DiscardAction,
  HuAction,
  MingGangAction,
  PassAction,
  PengAction,
} from './action';
import type { Card } from './card';
import type { GangEntry, GangType, PlayerId } from './game';

export const DECISION_SNAPSHOT_VERSION = 2 as const;
export const EXCHANGE_SNAPSHOT_VERSION = 3 as const;

export type DecisionPhase = 'discard' | 'response' | 'exchange';

export interface DiscardReference {
  playerId: PlayerId;
  card: Card;
}

export interface PengDecisionAction extends PengAction {
  respondingTo: DiscardReference;
}

export interface MingGangDecisionAction extends MingGangAction {
  respondingTo: DiscardReference;
}

export interface SelfDrawHuDecisionAction extends HuAction {
  card: Card;
  source: 'self_draw';
}

export interface DiscardHuDecisionAction extends HuAction {
  robbingKong?: true;
  card: Card;
  source: 'discard';
  fromPlayer: PlayerId;
}

/** AI 可直接从中选择并交回引擎的合法动作。 */
export type DecisionAction =
  | import('./action').ExchangeAction
  | DiscardAction
  | PengDecisionAction
  | MingGangDecisionAction
  | AnGangAction
  | BuGangAction
  | SelfDrawHuDecisionAction
  | DiscardHuDecisionAction
  | BaoTingAction
  | PassAction;

export interface DecisionPlayerSnapshot {
  id: PlayerId;
  hand: Card[];
  shiSanLanWait?: Card;
  pengArea: Card[];
  gangArea: GangEntry[];
  isBaoTing: boolean;
  shiSanLan?: true;
  hasBaoTing: boolean;
  hasTongXingZheng: boolean;
}

export interface PublicPlayerSnapshot {
  id: PlayerId;
  handCount: number;
  pengArea: Card[];
  gangArea: GangEntry[];
  isBaoTing: boolean;
  shiSanLan?: true;
  hasBaoTing: boolean;
  hasTongXingZheng: boolean;
}

export type DecisionContext =
  | { kind: 'opening_exchange' }
  | {
      kind: 'self_turn';
      drawnCard: Card | null;
    }
  | {
      kind: 'discard_response';
      robbingKong?: true;
      discard: DiscardReference;
    };

/** 单个玩家做决策时可见的公平视角。 */
export interface DecisionSnapshot {
  scoringRules?: import('../config/scoring').ScoringRules;
  chickenRules?: import('../config/chicken').ChickenRules;
  discardRecords?: import('./game').DiscardRecord[];
  afterKong?: boolean;
  winEstimate?: import('../agent/winValue').WinEstimate;
  gameRules?: import('../config/game').GameRules;
  openingExchange?: import('../config/exchange').OpeningExchangeRules;
  snapshotVersion: typeof DECISION_SNAPSHOT_VERSION | typeof EXCHANGE_SNAPSHOT_VERSION;
  decisionId: number;
  playerId: PlayerId;
  dealer: PlayerId;
  currentPlayer: PlayerId;
  phase: DecisionPhase;
  turnCount: number;
  wallRemaining: number;
  /** 影响合法胡牌与听牌判断、且对所有玩家公开的牌型开关。 */
  enabledPatterns?: {
    diLong: boolean;
  };
  self: DecisionPlayerSnapshot;
  opponents: PublicPlayerSnapshot[];
  discardsByPlayer: Record<PlayerId, Card[]>;
  decisionContext: DecisionContext;
  availableActions: DecisionAction[];
}
