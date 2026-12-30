/**
 * RZMaJiang - 贵州捉鸡麻将游戏引擎
 */

// Types
export type { Card, Suit } from './types/card';
export { cardEq, cardSort, cardsToCountMap, cardKey, cardName, isChangJi, allCards, CHANG_JI } from './types/card';
export type { Action, ActionExecutionResult, DiscardAction, PengAction, MingGangAction, AnGangAction, BuGangAction, HuAction, BaoTingAction, PassAction } from './types/action';
export type { GameEvent, GameStartEvent, TurnStartEvent, DrawEvent, DecisionSnapshotEvent, ActionRequestEvent, DiscardEvent, PengEvent, GangEvent, HuEvent, SettlementEvent, GameOverEvent } from './types/event';
export type { PlayerId, SeatNumber, GameStartOptions, DealStep, Phase, GangType, GangEntry, DiscardRecord, PlayerState, TableState, GameContext, Pattern, SpecialHu, PairSettlement, ResponsibilityJiAdjustments, SettlementPlayerCards, HuSettlementDetail, SettlementResult } from './types/game';
export { DECISION_SNAPSHOT_VERSION } from './types/snapshot';
export { EXCHANGE_SNAPSHOT_VERSION } from './types/snapshot';
export type { DecisionPhase, DiscardReference, DecisionAction, DecisionPlayerSnapshot, PublicPlayerSnapshot, DecisionContext, DecisionSnapshot } from './types/snapshot';

// Engine
export { GameEngine, RandomAI } from './engine';
export {validateOpeningExchange,validateExchangeCards,defaultExchangeCards} from './config/exchange';
export type {OpeningExchangeRules} from './config/exchange';
export type {ExchangeAction} from './types/action';
export type { AIController, GameEngineOptions } from './engine';
export {
  DEFAULT_TIER_SCORES,
  DEFAULT_SCORING_RULES,
  createScoringRules,
  getPatternScore,
  parseScoringRulesJson5,
  validateScoringRules,
} from './config/scoring';
export type { FixedScores, PatternScoreKey, ScoringMode, TierScores, ScoringRules, ScoringRulesOverrides } from './config/scoring';
export { DEFAULT_CHICKEN_RULES, createChickenRules, validateChickenRules } from './config/chicken';
export type { ChickenRules, ChickenRulesOverrides } from './config/chicken';
export { createDecisionSnapshot } from './snapshot';
export * from './agent/index';

// Core modules
export { createSeededRandom, createWall, isCompleteWall, deal, draw, replaceDraw, flipForJi, createPlayer } from './core/table';
export { buildNoShuffleWall, getNoShuffleStartingPlayer } from './core/noShuffle';
export { canHu, canPlayerHu, canPlayerDianPaoHu, canPlayerSelfDraw, hasTongXingZheng, isValidHu14, isQiDui, isLongQiDui, isDiLong, getDiLongWaitCard, getPatterns, isTing, isPlayerTing, getTingCards, getPlayerTingCards, getBaoTingDiscards, canDeclareShiSanLan, canPeng, canMingGang, canAnGang, canBuGang, calcGangScore, getAvailableActions, getFanPaiJi, getFanPaiJiCards, calcJiScore, calcJiScoreFull, calcResponsibilityJiAdjustments, getSpecialHu, isSuGuaDou, PATTERN_SCORE, SPECIAL_HU_MULTIPLIER } from './core/rules';
export { calcPatternTier, calcPatternScore, isPatternPayer, getSettlementTingStatus, settlePairs, calcTotals, calcPlayerScoreBreakdowns, fullSettlement, liujuSettlement } from './core/settlement';
export { transition, nextPlayer } from './core/fsm';
export type { SideEffect, TransitionResult } from './core/fsm';

export {DEFAULT_GAME_RULES, validateGameRules, activePlayerIds, isFlowerPig} from './config/game';
export type {GameRules} from './config/game';
