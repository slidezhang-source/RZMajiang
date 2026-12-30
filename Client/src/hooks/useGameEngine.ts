import { EXCHANGE_DURATION_MS } from '../components/exchangeMotion';
import { settlementEffects, winningEffects } from '../components/settlementEffects';
import { useRef, useReducer, useCallback, useEffect, useState } from 'react';
import { GameEngine } from '@engine/engine';
import { buildNoShuffleWall, getNoShuffleStartingPlayer } from '@engine/core/noShuffle';
import {
  createChickenRules,
  DEFAULT_CHICKEN_RULES,
  type ChickenRules,
  type ChickenRulesOverrides,
} from '@engine/config/chicken';
import {
  createScoringRules,
  DEFAULT_SCORING_RULES,
  type ScoringRules,
  type ScoringRulesOverrides,
} from '@engine/config/scoring';
import type { PlayerId } from '@engine/types/game';
import type { Action, ActionExecutionResult } from '@engine/types/action';
import type { Card } from '@engine/types/card';
import type { GameEvent } from '@engine/types/event';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import type {
  AgentDecisionRecord,
  ResolvedAgentStrategyConfig,
  ResolvedAgentDecision,
} from '@engine/agent/types';
import { chooseFallbackAction, chooseFallbackCandidate } from '@engine/agent/fallback';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import {
  gameReducer,
  createInitialState,
  DEFAULT_SELF_PLAYER_ID,
  type GameEffect,
  type UIState,
  type UIAction,
} from '../state/gameReducer';
import { resolveLegalAction } from '../state/interaction';
import {
  getActionRequestRoute,
  shouldPresentHumanActionRequest,
} from '../state/actionRequestRouting';
import { AgentOrchestrator } from '../agent/AgentOrchestrator';
import { HttpAgentClient } from '../agent/agentClient';
import { decideWithLocalAlgorithm } from '../agent/localAlgorithmDecision';
import {
  createPlayerDecisionConfigs,
  parseAgentPlayers,
  parseStrategyByPlayer,
  type PlayerDecisionConfigs,
} from '../agent/config';
import {
  actionsMatch,
  canRequestAIHint,
  INITIAL_AI_HINT,
  type AIHintState,
} from '../agent/agentHint';
import {
  createAgentDecisionRecord,
  finalizeHintDecisionRecord,
} from '../agent/decisionRecord';
import {
  initializeSnapshotSession,
  persistAgentDecisionRecord,
  persistDecisionSnapshot,
} from '../utils/snapshotPersistence';
import { createClientId } from '../utils/createClientId';
import type { LocalGameStartOptions } from '../types/localGame';
import { createRandomSeed } from '../utils/randomSeed';
import { localRematchOptions } from '../state/localRematch';
import {
  applyLocalRoundCommand,
  clearLocalRound,
  loadLocalRound,
  replayLocalRound,
  saveLocalRound,
  type LocalRoundCommand,
  type LocalRoundSnapshot,
} from '../state/localRoundSnapshot';
import {
  EMPTY_LOCAL_SCORE_LEDGER,
  appendScoreGame,
  loadLocalScoreLedger,
  saveLocalScoreLedger,
  scoreGameFromSettlement,
  type LocalScoreLedger,
} from '../state/localScoreLedger';
import {
  DEFAULT_AI_ACTION_INTERVAL_MS,
  planAIPacing,
  isInstantAIPacing,
  normalizeAIActionInterval,
} from '../agent/aiActionPacing';

const AI_ACTION_INTERVAL_STORAGE_KEY = 'rz-mahjong-ai-action-interval-ms';
const NO_SHUFFLE_STORAGE_KEY = 'rz-mahjong-no-shuffle';

function initialAIActionInterval(): number {
  const stored = browserStorage()?.getItem(AI_ACTION_INTERVAL_STORAGE_KEY);
  return stored === null ? DEFAULT_AI_ACTION_INTERVAL_MS : normalizeAIActionInterval(Number(stored));
}

function browserStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try { return window.localStorage; } catch { return undefined; }
}

function initialNoShuffleEnabled(): boolean {
  return browserStorage()?.getItem(NO_SHUFFLE_STORAGE_KEY) === 'true';
}

export function useGameEngine({ pauseBeforeDeal = false } = {}): {
  resumeDeal: () => void;
  state: UIState;
  performAction: (action: Action) => void;
  getDebugWallCards: () => Card[];
  debugSwapCard: (handCard: Card, targetCard: Card, handIndex: number, selectedIsLastDrawn: boolean) => ActionExecutionResult;
  requestAIHint: () => void;
  aiHint: AIHintState;
  aiDecisionConfig: ResolvedAgentStrategyConfig;
  setAIDecisionConfig: (config: ResolvedAgentStrategyConfig) => void;
  playerDecisionConfigs: PlayerDecisionConfigs;
  setPlayerDecisionConfig: (playerId: PlayerId, config: ResolvedAgentStrategyConfig) => void;
  trusteeshipEnabled: boolean;
  trusteeshipThinking: boolean;
  setTrusteeshipEnabled: (enabled: boolean) => void;
  aiActionIntervalMs: number;
  setAIActionIntervalMs: (intervalMs: number) => void;
  noShuffleEnabled: boolean;
  setNoShuffleEnabled: (enabled: boolean) => void;
  scoringRules: ScoringRules;
  chickenRules: ChickenRules;
  roundRuleProfile: Pick<LocalGameStartOptions, 'ruleProfileName' | 'openingExchange'>;
  scoreLedger: LocalScoreLedger;
  clearScoreLedger: () => void;
  dismissGameEffect: (id: number) => void;
  startNewGame: (options: LocalGameStartOptions, dealer?: PlayerId) => Promise<void>;
  rematchLocalGame: (dealer?: PlayerId) => Promise<void>;
  returnToStart: () => void;
} {
  const engineRef = useRef<GameEngine | null>(null);
  const roundRef = useRef<LocalRoundSnapshot | null>(null);
  const replayRef = useRef<{
    actions: UIAction[];
    pending: Map<PlayerId, DecisionSnapshot>;
  } | null>(null);
  const [state, dispatch] = useReducer(gameReducer, DEFAULT_SELF_PLAYER_ID, createInitialState);
  const [aiHint, setAIHint] = useState<AIHintState>(INITIAL_AI_HINT);
  const [trusteeshipEnabled, setTrusteeshipEnabledState] = useState(false);
  const [trusteeshipThinking, setTrusteeshipThinking] = useState(false);
  const [aiActionIntervalMs, setAIActionIntervalState] = useState(initialAIActionInterval);
  const [noShuffleEnabled, setNoShuffleEnabledState] = useState(initialNoShuffleEnabled);
  const [scoringRules, setScoringRules] = useState<ScoringRules>(DEFAULT_SCORING_RULES);
  const [chickenRules, setChickenRules] = useState<ChickenRules>(DEFAULT_CHICKEN_RULES);
  const [roundRuleProfile, setRoundRuleProfile] = useState<Pick<LocalGameStartOptions, 'ruleProfileName' | 'openingExchange'>>({});
  const [scoreLedger, setScoreLedger] = useState<LocalScoreLedger>(
    () => loadLocalScoreLedger(browserStorage()),
  );

  // 事件队列：让 AI 动作逐帧可见
  const queueRef = useRef<UIAction[]>([]);
  const processingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const availableActionsRef = useRef<Action[]>([]);
  const startingRef = useRef(false);
  const gameEffectIdRef = useRef(0);
  const sessionIdRef = useRef(createClientId());
  const pendingAgentRequestsRef = useRef(new Map<PlayerId, AbortController>());
  const pendingAgentActionTimersRef = useRef(new Map<PlayerId, ReturnType<typeof setTimeout>>());
  const nextAIActionAtRef = useRef(0);
  const aiActionIntervalMsRef = useRef(aiActionIntervalMs);
  const lastStartOptionsRef = useRef<LocalGameStartOptions | null>(null);
  const previousRoundWallRef = useRef<import('@engine/types/card').Card[] | null>(null);
  const previousRoundDealerRef = useRef<PlayerId | null>(null);
  const dealPaused = useRef(false);
  const currentSeedRef = useRef(0);
  const currentDecisionRef = useRef(new Map<PlayerId, number>());
  const pendingDecisionSnapshotsRef = useRef(new Map<PlayerId, DecisionSnapshot>());
  // 三个电脑席位始终走可热切换的决策通道；环境变量仍可额外纳入玩家 0。
  const agentPlayersRef = useRef(new Set<PlayerId>([
    1,
    2,
    3,
    ...parseAgentPlayers(import.meta.env.VITE_MAHJONG_AGENT_PLAYERS),
  ]));
  const selfPlayerIdRef = useRef<PlayerId>(DEFAULT_SELF_PLAYER_ID);
  const humanDecisionSnapshotRef = useRef<DecisionSnapshot | null>(null);
  const hintRequestRef = useRef<AbortController | null>(null);
  const pendingHintDecisionRef = useRef<AgentDecisionRecord | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const configuredStrategyForPlayerRef = useRef(parseStrategyByPlayer(
    import.meta.env.VITE_MAHJONG_AGENT_STRATEGIES,
    import.meta.env.VITE_MAHJONG_AGENT_STRATEGY,
  ));
  const [playerDecisionConfigs, setPlayerDecisionConfigs] = useState<PlayerDecisionConfigs>(
    () => createPlayerDecisionConfigs(
      configuredStrategyForPlayerRef.current,
      import.meta.env.VITE_MAHJONG_DECISION_MODE,
      import.meta.env.VITE_MAHJONG_ALGORITHM_RULESET,
    ),
  );
  const playerDecisionConfigsRef = useRef(playerDecisionConfigs);
  const aiDecisionConfig = playerDecisionConfigs[DEFAULT_SELF_PLAYER_ID];
  const trusteeshipEnabledRef = useRef(false);

  const stopHintTimer = useCallback(() => {
    if (hintTimerRef.current) clearInterval(hintTimerRef.current);
    hintTimerRef.current = null;
  }, []);

  const resetAIHintRequest = useCallback(() => {
    hintRequestRef.current?.abort();
    hintRequestRef.current = null;
    stopHintTimer();
    setAIHint(INITIAL_AI_HINT);
  }, [stopHintTimer]);

  const cancelAIHint = useCallback(() => {
    resetAIHintRequest();
    pendingHintDecisionRef.current = null;
    humanDecisionSnapshotRef.current = null;
  }, [resetAIHintRequest]);

  const cancelAgentRequest = useCallback((playerId: PlayerId) => {
    const timer = pendingAgentActionTimersRef.current.get(playerId);
    if (timer) clearTimeout(timer);
    pendingAgentActionTimersRef.current.delete(playerId);
    pendingAgentRequestsRef.current.get(playerId)?.abort();
    pendingAgentRequestsRef.current.delete(playerId);
    currentDecisionRef.current.delete(playerId);
    pendingDecisionSnapshotsRef.current.delete(playerId);
    if (playerId === selfPlayerIdRef.current) setTrusteeshipThinking(false);
  }, []);

  const cancelAgentRequests = useCallback(() => {
    for (const timer of pendingAgentActionTimersRef.current.values()) clearTimeout(timer);
    pendingAgentActionTimersRef.current.clear();
    for (const controller of pendingAgentRequestsRef.current.values()) controller.abort();
    pendingAgentRequestsRef.current.clear();
    currentDecisionRef.current.clear();
    pendingDecisionSnapshotsRef.current.clear();
    setTrusteeshipThinking(false);
  }, []);

  const setAIActionIntervalMs = useCallback((intervalMs: number) => {
    const normalized = normalizeAIActionInterval(intervalMs);
    aiActionIntervalMsRef.current = normalized;
    nextAIActionAtRef.current = Date.now();
    setAIActionIntervalState(normalized);
    try { browserStorage()?.setItem(AI_ACTION_INTERVAL_STORAGE_KEY, String(normalized)); } catch { /* 无存储权限时仅本次生效 */ }
  }, []);

  const clearScoreLedger = useCallback(() => {
    const empty: LocalScoreLedger = { ...EMPTY_LOCAL_SCORE_LEDGER, games: [] };
    setScoreLedger(empty);
    saveLocalScoreLedger(empty, browserStorage());
  }, []);

  const recordSettlementScore = useCallback((result: import('@engine/types/game').SettlementResult) => {
    const game = scoreGameFromSettlement(
      sessionIdRef.current,
      currentSeedRef.current,
      result,
    );
    setScoreLedger(current => {
      const next = appendScoreGame(current, game);
      if (next !== current) saveLocalScoreLedger(next, browserStorage());
      return next;
    });
  }, []);

  const saveRoundSettings = useCallback(() => {
    const round = roundRef.current;
    if (!round) return;
    round.playerDecisionConfigs = playerDecisionConfigsRef.current;
    round.trusteeship = trusteeshipEnabledRef.current;
    saveLocalRound(browserStorage(), round);
  }, []);

  const playLocalCommand = useCallback((engine: GameEngine, command: LocalRoundCommand) => {
    const round = roundRef.current;
    const result = applyLocalRoundCommand(engine, command);
    if (result.accepted && round && roundRef.current === round) {
      round.commands.push(command);
      saveLocalRound(browserStorage(), round);
    }
    return result;
  }, []);

  const clearRound = useCallback(() => {
    const round = roundRef.current;
    roundRef.current = null;
    if (round) clearLocalRound(browserStorage(), round.sessionId);
  }, []);

  const strategyForPlayer = useCallback((playerId: PlayerId): ResolvedAgentStrategyConfig => {
    return resolveAgentStrategyConfig(playerDecisionConfigsRef.current[playerId]);
  }, []);

  const requestAgentDecision = useCallback((engine: GameEngine, snapshot: DecisionSnapshot) => {
    const playerId = snapshot.playerId;
    cancelAgentRequest(playerId);
    pendingDecisionSnapshotsRef.current.set(playerId, snapshot);
    const controller = new AbortController();
    pendingAgentRequestsRef.current.set(playerId, controller);
    currentDecisionRef.current.set(playerId, snapshot.decisionId);
    const isSelfPlayer = playerId === selfPlayerIdRef.current;
    if (isSelfPlayer) setTrusteeshipThinking(true);
    const strategy = strategyForPlayer(playerId);
    const triggerMode = isSelfPlayer ? 'trusteeship' : 'ai_player';
    const schedulePlay = (legalAction: Action, result: ResolvedAgentDecision) => {
      const play = () => {
        if (controller.signal.aborted) return;
        if (currentDecisionRef.current.get(playerId) !== snapshot.decisionId) return;
        pendingAgentRequestsRef.current.delete(playerId);
        currentDecisionRef.current.delete(playerId);
        pendingDecisionSnapshotsRef.current.delete(playerId);
        if (isSelfPlayer) {
          humanDecisionSnapshotRef.current = null;
          availableActionsRef.current = [];
          setTrusteeshipThinking(false);
          dispatch({ type: 'ACTION_DONE' });
        }
        const executionResult = playLocalCommand(engine, { type: 'play', playerId, action: legalAction });
        void persistAgentDecisionRecord(createAgentDecisionRecord({
          sessionId: sessionIdRef.current,
          snapshot,
          strategy,
          triggerMode,
          result,
          action: legalAction,
          status: 'applied',
          actor: 'agent',
          executionResult,
        }));
      };
      if (isInstantAIPacing(legalAction)) {
        play();
        return;
      }
      const plan = planAIPacing(Date.now(), nextAIActionAtRef.current, aiActionIntervalMsRef.current, legalAction);
      nextAIActionAtRef.current = plan.nextPrevious;
      const timer = setTimeout(() => {
        pendingAgentActionTimersRef.current.delete(playerId);
        play();
      }, Math.max(0, plan.executeAt - Date.now()));
      pendingAgentActionTimersRef.current.set(playerId, timer);
    };
    const decision = strategy.decisionMode === 'algorithm' || snapshot.phase === 'exchange'
      ? Promise.resolve().then(() => (
        decideWithLocalAlgorithm(snapshot, snapshot.phase === 'exchange' ? {...strategy,decisionMode:'algorithm'} : strategy, sessionIdRef.current)
      ))
      : new AgentOrchestrator(new HttpAgentClient(), {
        sessionId: sessionIdRef.current,
        strategyForPlayer: () => strategy,
        maxAttempts: 2,
      }).decide(snapshot, controller.signal);

    void decision.then(result => {
      if (controller.signal.aborted) return;
      if (currentDecisionRef.current.get(playerId) !== snapshot.decisionId) return;
      const currentAvailable = snapshot.availableActions;
      const resolvedAgentAction = resolveLegalAction(currentAvailable, result.action);
      const fallback = resolvedAgentAction ? result : chooseFallbackCandidate(snapshot, 'expert');
      const legalAction = resolvedAgentAction
        ?? resolveLegalAction(currentAvailable, fallback.action);
      if (!legalAction) {
        pendingAgentRequestsRef.current.delete(playerId);
        currentDecisionRef.current.delete(playerId);
        pendingDecisionSnapshotsRef.current.delete(playerId);
        if (isSelfPlayer) {
          trusteeshipEnabledRef.current = false;
          setTrusteeshipEnabledState(false);
          setTrusteeshipThinking(false);
          availableActionsRef.current = currentAvailable;
          dispatch({
            type: 'ACTION_REQUEST',
            player: selfPlayerIdRef.current,
            decisionId: snapshot.decisionId,
            available: currentAvailable,
            mode: snapshot.phase,
          });
        }
        const rejectedResult: ResolvedAgentDecision = {
          requestId: result.requestId,
          actionId: fallback.actionId,
          action: fallback.action,
          response: null,
          source: 'fallback',
          attempts: result.attempts,
          fallbackReason: result.fallbackReason ?? 'Agent 与本地兜底均未生成当前合法动作',
        };
        void persistAgentDecisionRecord(createAgentDecisionRecord({
          sessionId: sessionIdRef.current,
          snapshot,
          strategy,
          triggerMode,
          result: rejectedResult,
          action: fallback.action,
          status: 'rejected',
          actor: 'agent',
          executionResult: { accepted: false, reason: 'illegal_action' },
        }));
        console.error(`玩家 ${playerId} 的 Agent 与本地兜底均未能生成合法动作。`);
        return;
      }
      if (result.source === 'fallback' || !resolvedAgentAction) {
        console.warn(`玩家 ${playerId} 使用 Agent 兜底动作：${result.fallbackReason ?? '未知原因'}`);
      }
      const effectiveResult: ResolvedAgentDecision = resolvedAgentAction ? result : {
        requestId: result.requestId,
        actionId: fallback.actionId,
        action: fallback.action,
        response: null,
        source: 'fallback',
        attempts: result.attempts,
        fallbackReason: result.fallbackReason ?? 'Agent 动作未能映射为当前合法动作，改用本地兜底',
      };
      schedulePlay(legalAction, effectiveResult);
    }).catch(error => {
      if (controller.signal.aborted) return;
      console.error(`玩家 ${playerId} 的 Agent 决策异常，使用本地兜底：`, error);
      if (currentDecisionRef.current.get(playerId) !== snapshot.decisionId) return;
      const fallback = chooseFallbackCandidate(snapshot, 'expert');
      const legalAction = resolveLegalAction(snapshot.availableActions, fallback.action);
      if (!legalAction) {
        pendingAgentRequestsRef.current.delete(playerId);
        currentDecisionRef.current.delete(playerId);
        pendingDecisionSnapshotsRef.current.delete(playerId);
        if (isSelfPlayer) setTrusteeshipThinking(false);
        return;
      }
      const fallbackResult: ResolvedAgentDecision = {
        requestId: createClientId(),
        actionId: fallback.actionId,
        action: fallback.action,
        response: null,
        source: 'fallback',
        attempts: 2,
        fallbackReason: error instanceof Error ? error.message : 'Agent 请求失败',
      };
      schedulePlay(legalAction, fallbackResult);
    });
  }, [cancelAgentRequest, playLocalCommand, strategyForPlayer]);

  const setPlayerDecisionConfig = useCallback((
    playerId: PlayerId,
    config: ResolvedAgentStrategyConfig,
  ) => {
    const resolved = resolveAgentStrategyConfig(config);
    const next = { ...playerDecisionConfigsRef.current, [playerId]: resolved };
    playerDecisionConfigsRef.current = next;
    setPlayerDecisionConfigs(next);
    saveRoundSettings();
    if (playerId === selfPlayerIdRef.current) resetAIHintRequest();

    // 对局中切换策略时，该席位尚未落地的决策立即按新策略重做。
    const snapshot = playerId === selfPlayerIdRef.current
      ? humanDecisionSnapshotRef.current
      : pendingDecisionSnapshotsRef.current.get(playerId) ?? null;
    const engine = engineRef.current;
    const shouldRestart = playerId !== selfPlayerIdRef.current || trusteeshipEnabledRef.current;
    if (shouldRestart && snapshot && engine) {
      requestAgentDecision(engine, snapshot);
    }
  }, [requestAgentDecision, resetAIHintRequest, saveRoundSettings]);

  const setAIDecisionConfig = useCallback((config: ResolvedAgentStrategyConfig) => {
    setPlayerDecisionConfig(selfPlayerIdRef.current, config);
  }, [setPlayerDecisionConfig]);

  const setTrusteeshipEnabled = useCallback((enabled: boolean) => {
    if (trusteeshipEnabledRef.current === enabled) return;
    trusteeshipEnabledRef.current = enabled;
    setTrusteeshipEnabledState(enabled);
    saveRoundSettings();
    resetAIHintRequest();

    const snapshot = humanDecisionSnapshotRef.current;
    const engine = engineRef.current;
    if (!snapshot || !engine) {
      if (!enabled) cancelAgentRequest(selfPlayerIdRef.current);
      return;
    }

    if (enabled) {
      availableActionsRef.current = snapshot.availableActions;
      dispatch({ type: 'ACTION_DONE' });
      requestAgentDecision(engine, snapshot);
      return;
    }

    // 关闭托管后，当前仍未完成的决策立即恢复给玩家操作。
    cancelAgentRequest(selfPlayerIdRef.current);
    availableActionsRef.current = snapshot.availableActions;
    dispatch({
      type: 'ACTION_REQUEST',
      player: selfPlayerIdRef.current,
      decisionId: snapshot.decisionId,
      available: snapshot.availableActions,
      mode: snapshot.phase,
    });
  }, [cancelAgentRequest, requestAgentDecision, resetAIHintRequest, saveRoundSettings]);

  const processQueue = useCallback(() => {
    if (queueRef.current.length === 0) {
      processingRef.current = false;
      return;
    }
    processingRef.current = true;
    const action = queueRef.current.shift()!;
    if (action.type === 'ACTION_REQUEST') {
      if (!shouldPresentHumanActionRequest(
        action.decisionId,
        humanDecisionSnapshotRef.current?.decisionId ?? null,
        trusteeshipEnabledRef.current,
      )) {
        timerRef.current = setTimeout(processQueue, 60);
        return;
      }
      availableActionsRef.current = action.available;
    } else if (action.type === 'ACTION_DONE' || action.type === 'SETTLE' || action.type === 'RESET') {
      availableActionsRef.current = [];
    }
    dispatch(action);
    if (pauseBeforeDeal && action.type === 'BEGIN_DEAL') {
      dealPaused.current = true;
      return;
    }
    timerRef.current = setTimeout(processQueue, action.type === 'EXCHANGE_RESOLVED' ? EXCHANGE_DURATION_MS : action.type === 'DEAL_BATCH' ? 110 : 60);
  }, [pauseBeforeDeal]);

  const resumeDeal = useCallback(() => {
    if (!dealPaused.current) return;
    dealPaused.current = false;
    processQueue();
  }, [processQueue]);

  const enqueue = useCallback((action: UIAction) => {
    if (replayRef.current) {
      if (action.type !== 'DEAL_BATCH' && (action.type !== 'SHOW_GAME_EFFECT' || action.effect.kind === 'gang')) {
        replayRef.current.actions.push(action);
      }
      return;
    }
    queueRef.current.push(action);
    if (!processingRef.current) {
      processQueue();
    }
  }, [processQueue]);

  const enqueueGameEffect = useCallback((effect: Omit<GameEffect, 'id'>) => {
    enqueue({
      type: 'SHOW_GAME_EFFECT',
      effect: { ...effect, id: ++gameEffectIdRef.current },
    });
  }, [enqueue]);

  const dismissGameEffect = useCallback((id: number) => {
    dispatch({ type: 'DISMISS_GAME_EFFECT', id });
  }, []);

  const routeActionRequest = useCallback((engine: GameEngine, snapshot: DecisionSnapshot) => {
    const { playerId, availableActions } = snapshot;
    const route = getActionRequestRoute(
      playerId,
      selfPlayerIdRef.current,
      availableActions,
      agentPlayersRef.current,
      trusteeshipEnabledRef.current,
    );
    if (route === 'auto-pass') {
      // Replaying the original command regenerates this deterministic response.
      if (!replayRef.current) {
        resetAIHintRequest();
        humanDecisionSnapshotRef.current = null;
        availableActionsRef.current = [];
      }
      engine.play(playerId, { type: 'pass' });
      return;
    }
    if (replayRef.current) {
      if (route !== 'ignore') replayRef.current.pending.set(playerId, snapshot);
      return;
    }
    if (playerId !== selfPlayerIdRef.current) {
      if (route === 'agent') requestAgentDecision(engine, snapshot);
      return;
    }

    resetAIHintRequest();
    humanDecisionSnapshotRef.current = snapshot;
    availableActionsRef.current = availableActions;

    if (route === 'agent') {
      dispatch({ type: 'ACTION_DONE' });
      requestAgentDecision(engine, snapshot);
      return;
    }
    enqueue({
      type: 'ACTION_REQUEST',
      player: playerId,
      decisionId: snapshot.decisionId,
      available: availableActions,
      mode: snapshot.phase,
    });
  }, [enqueue, requestAgentDecision, resetAIHintRequest]);

  const initEngine = useCallback((
    scoringRules?: ScoringRulesOverrides,
    chickenRules?: ChickenRulesOverrides,
    openingExchange?: import('@engine/config/exchange').OpeningExchangeRules | null,
    gameRules?: import('@engine/config/game').GameRules,
  ) => {
    const engine = new GameEngine({ scoringRules, chickenRules, openingExchange, gameRules });
    engineRef.current = engine;
    engine.on('exchange:status',(e:Extract<GameEvent,{type:'exchange:status'}>)=>enqueue({type:'EXCHANGE_STATUS',rules:e.rules,submitted:e.submitted}));
    engine.on('exchange:resolved',(e:Extract<GameEvent,{type:'exchange:resolved'}>)=>{
      enqueue({type:'EXCHANGE_RESOLVED',source:e.source,direction:e.direction,hands:e.hands,outgoing:e.outgoing[selfPlayerIdRef.current],incoming:e.incoming[selfPlayerIdRef.current],
        counts:Object.fromEntries(Object.entries(e.outgoing).map(([id,cards])=>[id,cards.length])) as Record<PlayerId,number>});
      enqueue({type:'END_EXCHANGE_ANIMATION'});
    });

    // 未配置远程 Agent 的非人类座位使用确定性本地控制器，避免牌局等待。
    for (const playerId of [0, 1, 2, 3] as PlayerId[]) {
      if (playerId === selfPlayerIdRef.current) continue;
      if (!agentPlayersRef.current.has(playerId)) {
        engine.setAI(playerId, {
          onActionRequest: snapshot => chooseFallbackAction(snapshot, strategyForPlayer(playerId).profile),
        });
      }
    }

    // 监听事件 → 入队异步派发
    engine.on('game:start', (e: GameEvent & { type: 'game:start' }) => {
      const round = roundRef.current;
      if (!replayRef.current && round) {
        // The engine draws from the end of the wall. Put the dealt cards back in draw order.
        const dealt = e.dealSteps.flatMap(step => step.cards);
        round.start = {
          seed: e.seed,
          humanSeat: e.humanSeat,
          dealer: e.dealer,
          wall: [...engine.getContext().table.wall, ...dealt.reverse()],
        };
      }
      const dealtCardCount = e.dealSteps.reduce((count, step) => count + step.cards.length, 0);
      enqueue({ type: 'BEGIN_DEAL', seed: e.seed, gameRules:engine.gameRules, dealer: e.dealer, wallSize: e.wallRemaining + dealtCardCount });
      for (const step of e.dealSteps) {
        enqueue({ type: 'DEAL_BATCH', player: step.playerId, cards: step.cards });
      }
      enqueue({
        type: 'INIT_GAME',
        hands: e.hands,
        wallRemaining: e.wallRemaining,
        dealer: e.dealer,
      });
    });

    engine.on('draw', (e: GameEvent & { type: 'draw' }) => {
      enqueue({ type: 'DRAW', player: e.player, card: e.card });
      enqueue({ type: 'LOG_EVENT', player: e.player, action: 'draw', card: e.card });
    });

    engine.on('decision:snapshot', (e: GameEvent & { type: 'decision:snapshot' }) => {
      if (!replayRef.current) void persistDecisionSnapshot(e.snapshot);
      enqueue({ type: 'RECORD_SNAPSHOT', snapshot: e.snapshot });
    });

    engine.on('discard', (e: GameEvent & { type: 'discard' }) => {
      enqueue({ type: 'DISCARD', player: e.player, card: e.card });
      enqueue({ type: 'LOG_EVENT', player: e.player, action: 'discard', card: e.card });
    });

    engine.on('peng', (e: GameEvent & { type: 'peng' }) => {
      enqueue({ type: 'PENG', player: e.player, card: e.card });
      enqueue({ type: 'LOG_EVENT', player: e.player, action: 'peng', card: e.card });
      enqueueGameEffect({
        kind: 'peng',
        player: e.player,
        sourcePlayer: e.fromPlayer,
        card: e.card,
        detail: '碰牌成立',
      });
    });

    engine.on('gang', (e: GameEvent & { type: 'gang' }) => {
      enqueue({
        type: 'GANG',
        player: e.player,
        card: e.card,
        gangType: e.gangType,
        fromPlayer: e.fromPlayer,
      });
      enqueue({ type: 'LOG_EVENT', player: e.player, action: e.gangType === 'an' ? 'an_gang' : e.gangType === 'ming' ? 'ming_gang' : 'bu_gang', card: e.card });
      enqueueGameEffect({
        kind: 'gang',
        gangType: e.gangType,
        player: e.player,
        sourcePlayer: e.fromPlayer,
        card: e.card,
        detail: e.gangType === 'an' ? '暗杠' : e.gangType === 'ming' ? '明杠' : '补杠',
      });
    });

    engine.on('bao_ting', (e: Extract<GameEvent, { type: 'bao_ting' }>) => {
      enqueue({ type: 'DECLARE_BAO_TING', player: e.player, shiSanLan: e.shiSanLan,
        shiSanLanWait: e.player === selfPlayerIdRef.current ? engine.getPlayer(e.player).shiSanLanWait : undefined });
      enqueueGameEffect({ kind: 'bao_ting', player: e.player, card: e.card });
    });

    engine.on('hu', (e: GameEvent & { type: 'hu' }) => {
      if (!e.isSelfDraw) enqueue({ type: 'CLAIM_PENDING_DISCARD' });
      const action = e.isSelfDraw ? 'zimo' : 'dian_pao_hu';
      enqueue({ type: 'LOG_EVENT', player: e.player, action, card: e.card });
    });

    engine.on('chong_feng_ji', (e: GameEvent & { type: 'chong_feng_ji' }) => {
      enqueue({
        type: 'MARK_SPECIAL_CHICKEN',
        chicken: { kind: 'chong_feng_ji', playerId: e.player, card: e.card, zone: 'revealed' },
      });
      enqueueGameEffect({
        kind: 'chong_feng_ji',
        player: e.player,
        card: e.card,
        detail: '无人响应 · 冲锋成立',
      });
    });

    engine.on('responsibility_ji', (e: GameEvent & { type: 'responsibility_ji' }) => {
      enqueue({
        type: 'MARK_SPECIAL_CHICKEN',
        chicken: { kind: 'responsibility_ji', playerId: e.player, card: e.card, zone: e.claimType === 'hu' ? 'hand' : 'meld' },
      });
      enqueueGameEffect({
        kind: 'responsibility_ji',
        player: e.player,
        sourcePlayer: e.fromPlayer,
        card: e.card,
        detail: e.claimType === 'peng' ? '碰牌转移' : e.claimType === 'ming_gang' ? '明杠转移' : '胡牌认领',
      });
    });

    engine.on('action:request', (e: GameEvent & { type: 'action:request' }) => {
      routeActionRequest(engine, e.snapshot);
    });

    engine.on('game:over', (e: GameEvent & { type: 'game:over' }) => {
      if (replayRef.current) return;
      clearRound();
      const context = engine.getContext();
      const wall = buildNoShuffleWall(context, e.result);
      previousRoundWallRef.current = wall;
      previousRoundDealerRef.current = wall
        ? getNoShuffleStartingPlayer(context, e.result)
        : null;
      cancelAIHint();
      cancelAgentRequests();
      recordSettlementScore(e.result);
      [...winningEffects(e.result), ...settlementEffects(e.result)].forEach(enqueueGameEffect);
      enqueue({ type: 'SETTLE', result: e.result });
    });

    return engine;
  }, [cancelAIHint, cancelAgentRequests, clearRound, enqueue, enqueueGameEffect, recordSettlementScore, routeActionRequest, strategyForPlayer]);

  const startNewGame = useCallback(async (options: LocalGameStartOptions, dealer?: PlayerId) => {
    if (startingRef.current) return;
    startingRef.current = true;

    // 清理旧定时器
    if (timerRef.current) clearTimeout(timerRef.current);
    dealPaused.current = false;
    queueRef.current = [];
    processingRef.current = false;
    availableActionsRef.current = [];
    cancelAIHint();
    cancelAgentRequests();
    trusteeshipEnabledRef.current = false;
    setTrusteeshipEnabledState(false);
    setTrusteeshipThinking(false);
    sessionIdRef.current = createClientId();
    gameEffectIdRef.current = 0;
    nextAIActionAtRef.current = Date.now();
    currentSeedRef.current = options.seed;
    setScoringRules(createScoringRules(options.scoringRules));
    setChickenRules(createChickenRules(options.chickenRules));
    setRoundRuleProfile({ ruleProfileName: options.ruleProfileName, openingExchange: options.openingExchange });
    const useNoShuffle = options.noShuffle ?? noShuffleEnabled;
    lastStartOptionsRef.current = {
      ...options,
      noShuffle: useNoShuffle,
      scoringRules: structuredClone(options.scoringRules),
      chickenRules: structuredClone(options.chickenRules),
    };

    const engine = initEngine(options.scoringRules, options.chickenRules, options.openingExchange, options.gameRules);
    const noShuffleWall = useNoShuffle ? previousRoundWallRef.current : null;
    const noShuffleDealer = noShuffleWall ? previousRoundDealerRef.current : null;
    const resolvedDealer = dealer ?? (noShuffleDealer !== null ? noShuffleDealer : undefined);
    const round: LocalRoundSnapshot = {
      version: 1,
      sessionId: sessionIdRef.current,
      options: {
        ...lastStartOptionsRef.current,
        gameRules: engine.gameRules,
        scoringRules: engine.getScoringRules(),
        chickenRules: engine.getChickenRules(),
      },
      start: {
        humanSeat: options.humanSeat,
        seed: options.seed,
        ...(noShuffleWall ? { wall: noShuffleWall } : {}),
        ...(resolvedDealer !== undefined ? { dealer: resolvedDealer } : {}),
      },
      commands: [],
      playerDecisionConfigs: playerDecisionConfigsRef.current,
      trusteeship: false,
    };
    roundRef.current = round;
    dispatch({ type: 'RESET' });
    try {
      void initializeSnapshotSession(round.sessionId);
      engine.start(round.start);
      if (roundRef.current === round) saveLocalRound(browserStorage(), round, true);
    } finally {
      startingRef.current = false;
    }
  }, [cancelAIHint, cancelAgentRequests, initEngine, noShuffleEnabled]);

  const restoreRound = useCallback(() => {
    const storage = browserStorage();
    const round = loadLocalRound(storage);
    if (!round || engineRef.current) return;
    const { options } = round;
    const replay = { actions: [] as UIAction[], pending: new Map<PlayerId, DecisionSnapshot>() };
    const previousConfigs = playerDecisionConfigsRef.current;
    try {
      replayRef.current = replay;
      const engine = initEngine(options.scoringRules, options.chickenRules, options.openingExchange, options.gameRules);
      replayLocalRound(engine, round,
        command => replay.pending.delete(command.playerId),
        command => {
          if (command.type === 'swap') {
            enqueue({ type: 'DEBUG_SWAP_CARD', player: command.playerId, index: command.handIndex, card: command.targetCard });
          }
        },
      );
      const restored = replay.actions.reduce(gameReducer, createInitialState(selfPlayerIdRef.current));
      const configs = { ...previousConfigs };
      for (const playerId of engine.activePlayerIds) {
        const saved = round.playerDecisionConfigs[playerId];
        configs[playerId] = resolveAgentStrategyConfig(saved.decisionMode === 'algorithm' ? { profile: 'expert' } : saved);
      }
      playerDecisionConfigsRef.current = configs;
      sessionIdRef.current = round.sessionId;
      currentSeedRef.current = round.start.seed;
      lastStartOptionsRef.current = options;
      trusteeshipEnabledRef.current = round.trusteeship;
      roundRef.current = round;
      replayRef.current = null;
      setPlayerDecisionConfigs(configs);
      setTrusteeshipEnabledState(round.trusteeship);
      setScoringRules(engine.getScoringRules());
      setChickenRules(engine.getChickenRules());
      setRoundRuleProfile({ ruleProfileName: options.ruleProfileName, openingExchange: options.openingExchange });
      dispatch({ type: 'RESTORE_LOCAL_ROUND', state: restored });
      for (const snapshot of replay.pending.values()) routeActionRequest(engine, snapshot);
    } catch (error) {
      engineRef.current = null;
      roundRef.current = null;
      playerDecisionConfigsRef.current = previousConfigs;
      clearLocalRound(storage, round.sessionId);
      console.warn('单机对局恢复失败：', error);
    } finally {
      replayRef.current = null;
    }
  }, [enqueue, initEngine, routeActionRequest]);

  const rematchLocalGame = useCallback(async (dealer?: PlayerId) => {
    const previous = lastStartOptionsRef.current;
    if (!previous) return;
    await startNewGame(localRematchOptions(
      { ...previous, noShuffle: noShuffleEnabled },
      createRandomSeed(),
    ), dealer);
  }, [noShuffleEnabled, startNewGame]);

  const setNoShuffleEnabled = useCallback((enabled: boolean) => {
    setNoShuffleEnabledState(enabled);
    try { browserStorage()?.setItem(NO_SHUFFLE_STORAGE_KEY, String(enabled)); } catch { /* 无存储权限时仅本次生效 */ }
    if (lastStartOptionsRef.current) lastStartOptionsRef.current.noShuffle = enabled;
  }, []);

  const returnToStart = useCallback(() => {
    dealPaused.current = false;
    previousRoundWallRef.current = null;
    previousRoundDealerRef.current = null;
    clearRound();
    engineRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    queueRef.current = [];
    processingRef.current = false;
    cancelAIHint();
    cancelAgentRequests();
    trusteeshipEnabledRef.current = false;
    setTrusteeshipEnabledState(false);
    setTrusteeshipThinking(false);
    availableActionsRef.current = [];
    nextAIActionAtRef.current = Date.now();
    dispatch({ type: 'RESET' });
  }, [cancelAIHint, cancelAgentRequests, clearRound]);

  const requestAIHint = useCallback(() => {
    const snapshot = humanDecisionSnapshotRef.current;
    if (!canRequestAIHint(snapshot)) return;
    if (availableActionsRef.current.length === 0) return;

    hintRequestRef.current?.abort();
    stopHintTimer();
    const controller = new AbortController();
    hintRequestRef.current = controller;
    const decisionId = snapshot.decisionId;
    setAIHint({
      ...INITIAL_AI_HINT,
      status: 'loading',
      decisionId,
    });
    const startedAt = Date.now();
    hintTimerRef.current = setInterval(() => {
      const thinkingSeconds = Math.floor((Date.now() - startedAt) / 1000);
      setAIHint(current => current.status === 'loading' && current.decisionId === decisionId
        ? { ...current, thinkingSeconds }
        : current);
    }, 250);
    const strategy = strategyForPlayer(selfPlayerIdRef.current);
    const orchestrator = new AgentOrchestrator(new HttpAgentClient(), {
      sessionId: sessionIdRef.current,
      strategyForPlayer: () => strategy,
      maxAttempts: 2,
    });

    void orchestrator.decide(snapshot, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (humanDecisionSnapshotRef.current?.decisionId !== decisionId) return;
      const legalAction = resolveLegalAction(availableActionsRef.current, result.action);
      if (!legalAction) {
        stopHintTimer();
        hintRequestRef.current = null;
        setAIHint({
          status: 'error',
          decisionId,
          thinkingSeconds: Math.floor((Date.now() - startedAt) / 1000),
          action: null,
          rationale: 'Agent 建议已不属于当前合法动作。',
          source: result.source,
          confidence: result.response?.confidence ?? null,
        });
        void persistAgentDecisionRecord(createAgentDecisionRecord({
          sessionId: sessionIdRef.current,
          snapshot,
          strategy,
          triggerMode: 'hint',
          result,
          action: result.action,
          status: 'rejected',
          actor: 'agent',
          executionResult: { accepted: false, reason: 'illegal_action' },
        }));
        return;
      }
      stopHintTimer();
      hintRequestRef.current = null;
      setAIHint({
        status: 'ready',
        decisionId,
        thinkingSeconds: Math.floor((Date.now() - startedAt) / 1000),
        action: legalAction,
        rationale: result.response?.rationale
          || `Agent 服务不可用，已按${strategy.profile}策略生成本地建议。`,
        source: result.source,
        confidence: result.response?.confidence ?? null,
      });
      const record = createAgentDecisionRecord({
        sessionId: sessionIdRef.current,
        snapshot,
        strategy,
        triggerMode: 'hint',
        result,
        action: legalAction,
        status: 'suggested',
        actor: 'agent',
      });
      pendingHintDecisionRef.current = record;
      void persistAgentDecisionRecord(record);
      // AI 提示只展示建议，绝不调用 engine.play()。
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (humanDecisionSnapshotRef.current?.decisionId !== decisionId) return;
      stopHintTimer();
      hintRequestRef.current = null;
      setAIHint({
        status: 'error',
        decisionId,
        thinkingSeconds: Math.floor((Date.now() - startedAt) / 1000),
        action: null,
        rationale: error instanceof Error ? error.message : 'AI 提示请求失败',
        source: null,
        confidence: null,
      });
    });
  }, [stopHintTimer, strategyForPlayer]);

  const performAction = useCallback((action: Action) => {
    const engine = engineRef.current;
    if (!engine) return;
    const legalAction = resolveLegalAction(availableActionsRef.current, action);
    if (!legalAction) return;
    if (legalAction.type === 'exchange') {
      const oldDecisionId=humanDecisionSnapshotRef.current?.decisionId;
      const result = playLocalCommand(engine, { type: 'play', playerId: selfPlayerIdRef.current, action: legalAction });
      if (!result.accepted) return;
      // The last submission may synchronously produce the dealer's next decision.
      if(humanDecisionSnapshotRef.current?.decisionId===oldDecisionId){
        humanDecisionSnapshotRef.current=null;
        availableActionsRef.current=[];
        dispatch({type:'ACTION_DONE'});
      }
      return;
    }
    const pendingHint = pendingHintDecisionRef.current;
    pendingHintDecisionRef.current = null;
    cancelAgentRequest(selfPlayerIdRef.current);
    resetAIHintRequest();
    humanDecisionSnapshotRef.current = null;
    availableActionsRef.current = [];
    dispatch({ type: 'ACTION_DONE' });
    const executionResult = playLocalCommand(engine, { type: 'play', playerId: selfPlayerIdRef.current, action: legalAction });
    if (pendingHint) {
      void persistAgentDecisionRecord(finalizeHintDecisionRecord({
        record: pendingHint,
        finalAction: legalAction,
        sameAsRecommendation: actionsMatch(pendingHint.recommendation.action, legalAction),
        executionResult,
      }));
    }
  }, [cancelAgentRequest, playLocalCommand, resetAIHintRequest]);

  const getDebugWallCards = useCallback((): Card[] => (
    engineRef.current?.getContext().table.wall.map(card => ({ ...card })) ?? []
  ), []);

  const debugSwapCard = useCallback((
    handCard: Card,
    targetCard: Card,
    handIndex: number,
    selectedIsLastDrawn: boolean,
  ): ActionExecutionResult => {
    const engine = engineRef.current;
    if (!engine) return { accepted: false, reason: 'invalid_phase', message: '牌局尚未开始' };
    cancelAgentRequest(selfPlayerIdRef.current);
    resetAIHintRequest();
    pendingHintDecisionRef.current = null;
    const result = playLocalCommand(engine, {
      type: 'swap', playerId: selfPlayerIdRef.current, handCard, targetCard, handIndex, selectedIsLastDrawn,
    });
    if (result.accepted) {
      dispatch({ type: 'DEBUG_SWAP_CARD', player: selfPlayerIdRef.current, index: handIndex, card: targetCard });
    }
    return result;
  }, [cancelAgentRequest, playLocalCommand, resetAIHintRequest]);

  useEffect(() => {
    let cancelled = false;
    // In Strict Mode the first mount is cleaned up before this task runs.
    queueMicrotask(() => { if (!cancelled) restoreRound(); });
    return () => { cancelled = true; };
  }, [restoreRound]);

  useEffect(() => () => {
    engineRef.current = null;
    roundRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    queueRef.current = [];
    processingRef.current = false;
    availableActionsRef.current = [];
    startingRef.current = false;
    cancelAIHint();
    cancelAgentRequests();
  }, [cancelAIHint, cancelAgentRequests]);

  return {
    state,
    performAction,
    getDebugWallCards,
    debugSwapCard,
    requestAIHint,
    aiHint,
    aiDecisionConfig,
    setAIDecisionConfig,
    playerDecisionConfigs,
    setPlayerDecisionConfig,
    trusteeshipEnabled,
    trusteeshipThinking,
    setTrusteeshipEnabled,
    aiActionIntervalMs,
    setAIActionIntervalMs,
    noShuffleEnabled,
    setNoShuffleEnabled,
    scoringRules,
    chickenRules,
    roundRuleProfile,
    scoreLedger,
    clearScoreLedger,
    dismissGameEffect,
    startNewGame,
    resumeDeal,
    rematchLocalGame,
    returnToStart,
  };
}
