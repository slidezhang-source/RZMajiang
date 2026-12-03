import { performance } from 'node:perf_hooks';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';

import {
  GameEngine,
  RandomAI,
  type AIController,
} from '../Engine/engine.ts';
import { validateGameRules } from '../Engine/config/game.ts';
import { JIAN_GANG_FIVE } from '../Engine/config/jianGangFive.ts';
import { createScoringRules } from '../Engine/config/scoring.ts';
import type { Action } from '../Engine/types/action.ts';
import type { DecisionSnapshot } from '../Engine/types/snapshot.ts';
import type { PlayerId, SettlementResult } from '../Engine/types/game.ts';
import { getPlayerBigHandTingCards, hasBigHandPattern } from '../Engine/core/rules.ts';
import {
  createAgentCandidates,
  createAgentDecisionRequest,
} from '../Engine/agent/protocol.ts';
import { chooseFallbackCandidate } from '../Engine/agent/fallback.ts';
import type { AgentActionCandidate, AgentStrategyProfile } from '../Engine/agent/types.ts';
import { MahjongLogicDecisionEngine } from '../Agent/algorithm/index.ts';
import { chickenMetrics } from './evaluation-chicken.ts';

const VARIANTS = [
  'random',
  'fallback-conservative',
  'fallback-high_variance',
  'guizhou-conservative',
  'guizhou-conservative-v2',
  'guizhou-conservative-v3',
  'guizhou-balanced',
  'guizhou-high_variance',
  'guizhou-high_variance-v2',
] as const;

type Variant = typeof VARIANTS[number];
type OpponentMode = 'fixed-seeded-reference-v1'
  | 'guizhou-high_variance'
  | 'guizhou-high_variance-v2'
  | 'guizhou-conservative-v2'
  | 'guizhou-conservative-v3'
  | 'guizhou-balanced'
  | 'guizhou-mixed-v2-high_variance-high_variance'
  | 'guizhou-mixed-v3-high_variance-high_variance';

interface EvaluationPlanRound {
  round: number;
  seed: number;
  targetSeat: PlayerId;
}

interface EvaluationPlan {
  format: 'rzmajiang-evaluation-plan';
  schemaVersion: 1;
  rounds: EvaluationPlanRound[];
}

interface TargetTelemetry {
  decisions: number;
  latencyMs: number[];
  legalSelections: number;
  mustHuOpportunities: number;
  mustHuSelections: number;
  actionCounts: Record<string, number>;
  chickenCharges: number;
  featureObservations: number;
  shantenSum: number;
  ukeireSum: number;
  firstTingOwnDecision: number | null;
  firstTingTurn: number | null;
  firstTingWaitKinds: number | null;
  firstTingWaitRemaining: number | null;
  actionDigest: string[];
}

interface GameRecord {
  chicken?: ReturnType<typeof chickenMetrics>;
  round: number;
  seed: number;
  targetSeat: number;
  completed: boolean;
  error?: string;
  netScore: number;
  huSeat: number | null;
  huScore: number | null;
  topScore: number | null;
  winnerNotTop: boolean;
  winnerNegative: boolean;
  multiWinner: boolean;
  won: boolean;
  selfDraw: boolean;
  dealtIn: boolean;
  liuju: boolean;
  liujuTing: boolean;
  bigHandWin: boolean;
  endTing: boolean;
  bigHandEndTing: boolean;
  chongJiGame: boolean;
  chongFengJiCount: number;
  finalPatternScore: number;
  patternComponent: number;
  jiComponent: number;
  gangComponent: number;
  firstTingOwnDecision: number | null;
  firstTingTurn: number | null;
  firstTingWaitKinds: number | null;
  firstTingWaitRemaining: number | null;
  decisions: number;
  latencyMs: number[];
  legalSelections: number;
  mustHuOpportunities: number;
  mustHuSelections: number;
  actionCounts: Record<string, number>;
  chickenCharges: number;
  featureObservations: number;
  shantenSum: number;
  ukeireSum: number;
  zeroSumInvariant: boolean;
  digest: string;
}

function resolveEvaluationRules(gangBaseScore?: number) {
  return {
    gameRules: validateGameRules(),
    openingExchange: null,
    chickenRules: JIAN_GANG_FIVE.chickenRules,
    scoringRules: gangBaseScore === undefined ? JIAN_GANG_FIVE.scoringRules : createScoringRules({
      ...JIAN_GANG_FIVE.scoringRules,
      gangScores: { ming: gangBaseScore, an: gangBaseScore * 2, bu: gangBaseScore },
    }),
  };
}

type EvaluationRules = ReturnType<typeof resolveEvaluationRules>;

interface EvaluationTask {
  id: number;
  variant: Variant;
  seed: number;
  targetSeat: PlayerId | null;
  opponents: OpponentMode;
  homogeneousSelfPlay: boolean;
  rules: EvaluationRules;
}

interface WorkerResult {
  taskId: number;
  records?: GameRecord[];
  error?: string;
}

function parseArgs(): {
  variant: Variant;
  seedStart: number;
  seedCount: number;
  opponents: OpponentMode;
  progressEvery?: number;
  workers: number;
  planPath?: string;
  output?: string;
  gangBaseScore?: number;
} {
  const args = process.argv.slice(2);
  const read = (name: string) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const variant = (read('--variant') ?? '') as Variant;
  if (!VARIANTS.includes(variant)) {
    throw new Error(`--variant must be one of: ${VARIANTS.join(', ')}`);
  }
  const seedStart = Number(read('--seed-start') ?? 20260910);
  const seedCount = Number(read('--seed-count') ?? 50);
  if (!Number.isInteger(seedStart) || !Number.isInteger(seedCount) || seedCount <= 0) {
    throw new Error('--seed-start and --seed-count must be integers; seed-count must be positive');
  }
  const opponents = (read('--opponents') ?? 'fixed-seeded-reference-v1') as OpponentMode;
  if (
    opponents !== 'fixed-seeded-reference-v1'
    && opponents !== 'guizhou-high_variance'
    && opponents !== 'guizhou-high_variance-v2'
    && opponents !== 'guizhou-conservative-v2'
    && opponents !== 'guizhou-conservative-v3'
    && opponents !== 'guizhou-balanced'
    && opponents !== 'guizhou-mixed-v2-high_variance-high_variance'
    && opponents !== 'guizhou-mixed-v3-high_variance-high_variance'
  ) {
    throw new Error(
      '--opponents must be fixed-seeded-reference-v1, guizhou-high_variance, '
      + 'guizhou-high_variance-v2, '
      + 'guizhou-conservative-v2, guizhou-conservative-v3, guizhou-balanced, '
      + 'guizhou-mixed-v2-high_variance-high_variance, or '
      + 'guizhou-mixed-v3-high_variance-high_variance',
    );
  }
  const progressArg = read('--progress-every');
  const progressEvery = progressArg === undefined ? undefined : Number(progressArg);
  if (progressEvery !== undefined && (!Number.isInteger(progressEvery) || progressEvery <= 0)) {
    throw new Error('--progress-every must be a positive integer');
  }
  const defaultWorkers = Math.max(1, Math.min(6, availableParallelism() - 1));
  const workers = Number(read('--workers') ?? defaultWorkers);
  if (!Number.isInteger(workers) || workers <= 0) {
    throw new Error('--workers must be a positive integer');
  }
  const gangBaseScoreArg = read('--gang-score');
  const gangBaseScore = gangBaseScoreArg === undefined ? undefined : Number(gangBaseScoreArg);
  if (args.includes('--gang-score') && (
    gangBaseScore === undefined || !Number.isFinite(gangBaseScore) || gangBaseScore < 0
  )) {
    throw new Error('--gang-score must be a non-negative finite number');
  }
  return {
    variant, seedStart, seedCount, opponents, progressEvery, workers,
    planPath: read('--plan'), output: read('--output'), gangBaseScore,
  };
}

function loadEvaluationPlan(path: string): { plan: EvaluationPlan; sha256: string } {
  const source = readFileSync(path, 'utf8');
  const plan = JSON.parse(source) as EvaluationPlan;
  if (plan.format !== 'rzmajiang-evaluation-plan' || plan.schemaVersion !== 1
    || !Array.isArray(plan.rounds) || plan.rounds.length === 0) {
    throw new Error('--plan must be a non-empty rzmajiang-evaluation-plan schemaVersion 1 file');
  }
  const seenRounds = new Set<number>();
  const seenSeeds = new Set<number>();
  for (const [index, item] of plan.rounds.entries()) {
    if (item.round !== index + 1 || seenRounds.has(item.round)) {
      throw new Error(`Plan round must be unique, contiguous and 1-based; invalid index ${index}`);
    }
    if (!Number.isSafeInteger(item.seed) || item.seed < 0 || item.seed > 0xffff_ffff
      || seenSeeds.has(item.seed)) {
      throw new Error(`Plan seed must be a unique uint32; invalid round ${item.round}`);
    }
    if (![0, 1, 2, 3].includes(item.targetSeat)) {
      throw new Error(`Plan targetSeat must be 0, 1, 2 or 3; invalid round ${item.round}`);
    }
    seenRounds.add(item.round);
    seenSeeds.add(item.seed);
  }
  return { plan, sha256: createHash('sha256').update(source).digest('hex') };
}

function makeTelemetry(): TargetTelemetry {
  return {
    decisions: 0,
    latencyMs: [],
    legalSelections: 0,
    mustHuOpportunities: 0,
    mustHuSelections: 0,
    actionCounts: {},
    chickenCharges: 0,
    featureObservations: 0,
    shantenSum: 0,
    ukeireSum: 0,
    firstTingOwnDecision: null,
    firstTingTurn: null,
    firstTingWaitKinds: null,
    firstTingWaitRemaining: null,
    actionDigest: [],
  };
}

function actionKey(action: Action): string {
  if (action.type === 'discard') return `${action.type}:${action.card}`;
  if (action.type === 'peng' || action.type === 'ming_gang') return `${action.type}:${action.discard}`;
  if (action.type === 'an_gang') return `${action.type}:${action.cards.join(',')}`;
  if (action.type === 'bu_gang') return `${action.type}:${action.card}`;
  if (action.type === 'bao_ting') return `${action.type}:${action.card}`;
  return action.type;
}

function actionIsAvailable(action: Action, snapshot: DecisionSnapshot): boolean {
  return snapshot.availableActions.some(candidate => actionKey(candidate) === actionKey(action));
}

function chooseReferenceAction(snapshot: DecisionSnapshot, seed: number): Action {
  const actions = snapshot.availableActions;
  const hu = actions.find(action => action.type === 'hu');
  if (hu) return hu;
  const selfGang = actions.find(action => action.type === 'an_gang' || action.type === 'bu_gang');
  if (selfGang) return selfGang;
  const peng = actions.find(action => action.type === 'peng');
  if (peng) return peng;
  const mingGang = actions.find(action => action.type === 'ming_gang');
  if (mingGang) return mingGang;
  const pass = actions.find(action => action.type === 'pass');
  if (pass) return pass;
  const discards = actions.filter(action => action.type === 'discard');
  if (discards.length > 0) {
    const mixed = (seed ^ (snapshot.turnCount * 1103515245) ^ (snapshot.playerId * 2654435761)) >>> 0;
    return discards[mixed % discards.length];
  }
  return actions[0];
}

function makeReferenceController(seed: number): AIController {
  return { onActionRequest: snapshot => chooseReferenceAction(snapshot, seed) };
}

function makeGuizhouOpponentController(
  gameSeed: number,
  playerId: PlayerId,
  profile: AgentStrategyProfile,
  strategyVersion?: string,
): AIController {
  const logic = new MahjongLogicDecisionEngine();
  return {
    onActionRequest(snapshot) {
      const request = createAgentDecisionRequest({
        requestId: `opponent-${playerId}-${snapshot.decisionId}`,
        sessionId: `opponent-${gameSeed}-${playerId}`,
        snapshot,
        strategy: {
          profile,
          decisionMode: 'algorithm',
          algorithmRuleSet: 'guizhou',
          strategyVersion,
        },
      });
      const decision = logic.decide(request);
      const selected = request.candidates.find(candidate => candidate.actionId === decision.actionId);
      if (!selected) throw new Error(`Opponent algorithm returned unknown actionId: ${decision.actionId}`);
      return selected.action;
    },
  };
}

function profileFromVariant(variant: Variant): AgentStrategyProfile {
  if (variant === 'guizhou-high_variance-v2') return 'high_variance';
  if (variant === 'guizhou-conservative-v3') return 'conservative';
  if (variant === 'guizhou-conservative-v2') return 'conservative';
  if (variant === 'guizhou-balanced') return 'balanced';
  if (variant.endsWith('conservative')) return 'conservative';
  if (variant.endsWith('high_variance')) return 'high_variance';
  return 'balanced';
}

function makeMixedOpponentController(
  seed: number,
  targetSeat: PlayerId,
  playerId: PlayerId,
  opponents: Extract<OpponentMode,
     'guizhou-mixed-v2-high_variance-high_variance'
    | 'guizhou-mixed-v3-high_variance-high_variance'>,
): AIController {
  const clockwiseDistance = (playerId - targetSeat + 4) % 4;
  if (clockwiseDistance === 1) {
    const strategyVersion = opponents === 'guizhou-mixed-v3-high_variance-high_variance'
      ? 'guizhou-conservative-v3'
      : 'guizhou-conservative-v2';
    return makeGuizhouOpponentController(seed, playerId, 'conservative', strategyVersion);
  }
  if (clockwiseDistance === 2) {
    return makeGuizhouOpponentController(seed, playerId, 'high_variance');
  }
  return makeGuizhouOpponentController(seed, playerId, 'high_variance');
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function recordCandidate(
  candidate: AgentActionCandidate | undefined,
  snapshot: DecisionSnapshot,
  telemetry: TargetTelemetry,
): void {
  if (!candidate?.features) return;
  const features = candidate.features;
  telemetry.featureObservations += 1;
  telemetry.shantenSum += features.shantenAfter;
  telemetry.ukeireSum += features.ukeireRemaining;
  if (features.wouldChargeChicken) telemetry.chickenCharges += 1;
  if (features.isTingAfter && telemetry.firstTingOwnDecision === null) {
    telemetry.firstTingOwnDecision = telemetry.decisions;
    telemetry.firstTingTurn = snapshot.turnCount;
    telemetry.firstTingWaitKinds = features.waitKindsAfter;
    telemetry.firstTingWaitRemaining = features.waitRemainingAfter;
  }
}

function makeTargetController(
  variant: Variant,
  gameSeed: number,
  telemetry: TargetTelemetry,
): AIController {
  const profile = profileFromVariant(variant);
  const randomAI = new RandomAI();
  const random = seededRandom(gameSeed ^ 0xa1b2c3d4);
  const logic = new MahjongLogicDecisionEngine();

  return {
    onActionRequest(snapshot) {
      telemetry.decisions += 1;
      const hasHu = snapshot.availableActions.some(action => action.type === 'hu');
      if (hasHu) telemetry.mustHuOpportunities += 1;

      let action: Action;
      let selectedCandidate: AgentActionCandidate | undefined;
      const startedAt = performance.now();

      if (variant === 'random') {
        const originalRandom = Math.random;
        Math.random = random;
        try {
          action = randomAI.onActionRequest(snapshot);
        } finally {
          Math.random = originalRandom;
        }
        telemetry.latencyMs.push(performance.now() - startedAt);
        const candidates = createAgentCandidates(snapshot);
        selectedCandidate = candidates.find(candidate => actionKey(candidate.action) === actionKey(action));
      } else if (variant.startsWith('fallback-')) {
        const candidates = createAgentCandidates(snapshot);
        selectedCandidate = chooseFallbackCandidate(snapshot, profile, candidates);
        action = selectedCandidate.action;
        telemetry.latencyMs.push(performance.now() - startedAt);
      } else {
        const request = createAgentDecisionRequest({
          requestId: `eval-${snapshot.decisionId}`,
          sessionId: `eval-${gameSeed}`,
          snapshot,
          strategy: {
            profile,
            decisionMode: 'algorithm',
            algorithmRuleSet: 'guizhou',
            strategyVersion: variant === 'guizhou-high_variance-v2'
              ? 'guizhou-high-variance-v2'
              : variant === 'guizhou-conservative-v2' || variant === 'guizhou-conservative-v3'
                ? variant
                : variant === 'guizhou-high_variance' ? 'guizhou-logic-v1' : undefined,
          },
        });
        const decision = logic.decide(request);
        selectedCandidate = request.candidates.find(candidate => candidate.actionId === decision.actionId);
        if (!selectedCandidate) throw new Error(`Algorithm returned unknown actionId: ${decision.actionId}`);
        action = selectedCandidate.action;
        telemetry.latencyMs.push(performance.now() - startedAt);
      }

      if (actionIsAvailable(action, snapshot)) telemetry.legalSelections += 1;
      if (hasHu && action.type === 'hu') telemetry.mustHuSelections += 1;
      telemetry.actionCounts[action.type] = (telemetry.actionCounts[action.type] ?? 0) + 1;
      telemetry.actionDigest.push(`${snapshot.decisionId}:${actionKey(action)}`);
      recordCandidate(selectedCandidate, snapshot, telemetry);
      return action;
    },
  };
}

function settlementDigest(result: SettlementResult | undefined): string {
  if (!result) return 'no-settlement';
  return JSON.stringify({
    paymentType: result.paymentType,
    totals: result.totals,
    huPlayers: result.huPlayers,
    dianPaoPlayer: result.dianPaoPlayer,
    tingStatus: result.tingStatus,
  });
}

function gameRecord(
  round: number,
  seed: number,
  targetSeat: PlayerId,
  result: SettlementResult | undefined,
  error: string | undefined,
  eventCount: number,
  telemetry: TargetTelemetry,
  bigHandTingAtEnd: boolean,
): GameRecord {
  const completed = Boolean(result);
  const won = Boolean(result?.huPlayers?.includes(targetSeat));
  const detail = result?.huDetails?.[targetSeat];
  const breakdown = result?.scoreBreakdowns[targetSeat];
  const patterns = detail?.patterns ?? [];
  const chongFengJiCount = result?.playerCards[targetSeat].revealedJi
    .filter(ji => ji.isChongFengJi).length ?? 0;
  const huSeats = result?.huPlayers?.length
    ? result.huPlayers
    : result?.huPlayer != null ? [result.huPlayer] : [];
  const huSeat = huSeats[0] ?? null;
  const huScore = huSeat === null ? null : result?.totals[huSeat] ?? null;
  const topScore = result ? Math.max(...Object.values(result.totals)) : null;

  return {
    round,
    seed,
    targetSeat,
    completed,
    error,
    netScore: result?.totals[targetSeat] ?? 0,
    huSeat,
    huScore,
    topScore,
    winnerNotTop: huScore !== null && topScore !== null && huScore < topScore,
    winnerNegative: huScore !== null && huScore < 0,
    multiWinner: huSeats.length > 1,
    won,
    selfDraw: won && result?.paymentType === 'zimo',
    dealtIn: result?.dianPaoPlayer === targetSeat,
    liuju: result?.paymentType === 'liuju',
    liujuTing: result?.paymentType === 'liuju' && Boolean(result.tingStatus[targetSeat]),
    bigHandWin: won && hasBigHandPattern(patterns),
    endTing: Boolean(result?.tingStatus[targetSeat]),
    bigHandEndTing: won ? hasBigHandPattern(patterns) : bigHandTingAtEnd,
    chongJiGame: chongFengJiCount > 0,
    chongFengJiCount,
    finalPatternScore: won ? detail?.finalPatternScore ?? 0 : 0,
    patternComponent: breakdown?.pattern ?? 0,
    jiComponent: breakdown?.ji ?? 0,
    gangComponent: breakdown?.gang ?? 0,
    firstTingOwnDecision: telemetry.firstTingOwnDecision,
    firstTingTurn: telemetry.firstTingTurn,
    firstTingWaitKinds: telemetry.firstTingWaitKinds,
    firstTingWaitRemaining: telemetry.firstTingWaitRemaining,
    decisions: telemetry.decisions,
    latencyMs: telemetry.latencyMs,
    legalSelections: telemetry.legalSelections,
    mustHuOpportunities: telemetry.mustHuOpportunities,
    mustHuSelections: telemetry.mustHuSelections,
    actionCounts: telemetry.actionCounts,
    chickenCharges: telemetry.chickenCharges,
    featureObservations: telemetry.featureObservations,
    shantenSum: telemetry.shantenSum,
    ukeireSum: telemetry.ukeireSum,
    zeroSumInvariant: result
      ? Object.values(result.totals).reduce((sum, score) => sum + score, 0) === 0
      : false,
    digest: `${eventCount}|${settlementDigest(result)}|${telemetry.actionDigest.join('|')}`,
  };
}

function runGame(
  variant: Variant,
  round: number,
  seed: number,
  targetSeat: PlayerId,
  opponents: OpponentMode,
  rules: EvaluationRules,
): GameRecord {
  const telemetry = makeTelemetry();
  let settlement: SettlementResult | undefined;
  let eventCount = 0;
  const engine = new GameEngine(rules);
  engine.on('decision:snapshot', () => {
    eventCount += 1;
  });
  engine.on('game:over', (event: { type: 'game:over'; result: SettlementResult }) => {
    eventCount += 1;
    settlement = event.result;
  });

  for (let playerId = 0 as PlayerId; playerId < 4; playerId = (playerId + 1) as PlayerId) {
    const controller = playerId === targetSeat
      ? makeTargetController(variant, seed ^ (targetSeat * 0x9e3779b9), telemetry)
      : opponents === 'guizhou-mixed-v2-high_variance-high_variance'
        || opponents === 'guizhou-mixed-v3-high_variance-high_variance'
        ? makeMixedOpponentController(seed, targetSeat, playerId, opponents)
      : opponents === 'guizhou-high_variance'
        ? makeGuizhouOpponentController(seed, playerId, 'high_variance')
      : opponents === 'guizhou-high_variance-v2'
        ? makeGuizhouOpponentController(seed, playerId, 'high_variance', 'guizhou-high-variance-v2')
        : opponents === 'guizhou-conservative-v2'
          ? makeGuizhouOpponentController(seed, playerId, 'conservative', 'guizhou-conservative-v2')
        : opponents === 'guizhou-conservative-v3'
          ? makeGuizhouOpponentController(seed, playerId, 'conservative', 'guizhou-conservative-v3')
        : opponents === 'guizhou-balanced'
          ? makeGuizhouOpponentController(seed, playerId, 'balanced')
          : makeReferenceController(seed ^ (playerId * 0x85ebca6b));
    engine.setAI(playerId, controller);
  }

  let error: string | undefined;
  try {
    engine.start({ seed, humanSeat: 1 });
  } catch (caught) {
    error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
  }
  const bigHandTingAtEnd = settlement
    ? getPlayerBigHandTingCards(engine.getPlayer(targetSeat)).length > 0
    : false;
  const record = gameRecord(round, seed, targetSeat, settlement, error, eventCount, telemetry, bigHandTingAtEnd);
  if (settlement) record.chicken = chickenMetrics(settlement, engine.getContext(), targetSeat,
    engine.getScoringRules(), engine.getChickenRules());
  return record;
}

function runHomogeneousSelfPlaySeed(
  variant: Variant,
  taskId: number,
  seed: number,
  rules: EvaluationRules,
): GameRecord[] {
  const telemetryByPlayer = [0, 1, 2, 3].map(() => makeTelemetry());
  let settlement: SettlementResult | undefined;
  let eventCount = 0;
  const engine = new GameEngine(rules);
  engine.on('decision:snapshot', () => {
    eventCount += 1;
  });
  engine.on('game:over', (event: { type: 'game:over'; result: SettlementResult }) => {
    eventCount += 1;
    settlement = event.result;
  });

  for (let playerId = 0 as PlayerId; playerId < 4; playerId = (playerId + 1) as PlayerId) {
    engine.setAI(
      playerId,
      makeTargetController(variant, seed ^ (playerId * 0x9e3779b9), telemetryByPlayer[playerId]),
    );
  }

  let error: string | undefined;
  try {
    engine.start({ seed, humanSeat: 1 });
  } catch (caught) {
    error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
  }

  return ([0, 1, 2, 3] as PlayerId[]).map(targetSeat => ({ ...gameRecord(
    taskId * 4 + targetSeat + 1,
    seed,
    targetSeat,
    settlement,
    error,
    eventCount,
    telemetryByPlayer[targetSeat],
    settlement ? getPlayerBigHandTingCards(engine.getPlayer(targetSeat)).length > 0 : false,
  ), chicken: settlement ? chickenMetrics(settlement, engine.getContext(), targetSeat,
    engine.getScoringRules(), engine.getChickenRules()) : undefined }));
}

function runEvaluationTask(task: EvaluationTask): GameRecord[] {
  if (task.homogeneousSelfPlay) {
    return runHomogeneousSelfPlaySeed(task.variant, task.id, task.seed, task.rules);
  }
  if (task.targetSeat === null) throw new Error('Regular evaluation task requires targetSeat');
  return [runGame(
    task.variant,
    task.id + 1,
    task.seed,
    task.targetSeat,
    task.opponents,
    task.rules,
  )];
}

function createEvaluationTasks(
  variant: Variant,
  seedStart: number,
  seedCount: number,
  opponents: OpponentMode,
  rules: EvaluationRules,
  plan?: EvaluationPlan,
): EvaluationTask[] {
  if (plan) {
    return plan.rounds.map(item => ({
      id: item.round - 1,
      variant,
      seed: item.seed,
      targetSeat: item.targetSeat,
      opponents,
      homogeneousSelfPlay: false,
      rules,
    }));
  }
  const homogeneousSelfPlay = variant === 'guizhou-high_variance'
    && opponents === 'guizhou-high_variance';
  const tasks: EvaluationTask[] = [];
  let id = 0;
  for (let offset = 0; offset < seedCount; offset += 1) {
    const seed = seedStart + offset;
    if (homogeneousSelfPlay) {
      tasks.push({ id, variant, seed, targetSeat: null, opponents, homogeneousSelfPlay, rules });
      id += 1;
      continue;
    }
    for (let seat = 0 as PlayerId; seat < 4; seat = (seat + 1) as PlayerId) {
      tasks.push({ id, variant, seed, targetSeat: seat, opponents, homogeneousSelfPlay, rules });
      id += 1;
    }
  }
  return tasks;
}

function startWorkerRuntime(): void {
  if (!parentPort) throw new Error('Evaluation worker requires a parent port');
  parentPort.on('message', (task: EvaluationTask) => {
    try {
      parentPort.postMessage({ taskId: task.id, records: runEvaluationTask(task) } satisfies WorkerResult);
    } catch (caught) {
      const error = caught instanceof Error ? caught.stack ?? caught.message : String(caught);
      parentPort.postMessage({ taskId: task.id, error } satisfies WorkerResult);
    }
  });
}

async function runEvaluationTasks(
  tasks: EvaluationTask[],
  requestedWorkers: number,
  onRecords: (records: GameRecord[]) => void,
): Promise<{ records: GameRecord[]; workersUsed: number }> {
  const workersUsed = Math.max(1, Math.min(requestedWorkers, tasks.length));
  if (workersUsed === 1) {
    const records: GameRecord[] = [];
    for (const task of tasks) {
      const batch = runEvaluationTask(task);
      records.push(...batch);
      onRecords(batch);
    }
    return { records, workersUsed };
  }

  return new Promise((resolve, reject) => {
    const records: GameRecord[] = [];
    const workerPool: Worker[] = [];
    let nextTask = 0;
    let terminatedWorkers = 0;
    let settled = false;

    const fail = (error: Error): void => {
      if (settled) return;
      settled = true;
      for (const worker of workerPool) void worker.terminate();
      reject(error);
    };

    const finishWorker = (worker: Worker): void => {
      void worker.terminate().then(() => {
        terminatedWorkers += 1;
        if (!settled && terminatedWorkers === workersUsed) {
          settled = true;
          resolve({ records, workersUsed });
        }
      }, fail);
    };

    const dispatch = (worker: Worker): void => {
      const task = tasks[nextTask];
      nextTask += 1;
      if (!task) {
        finishWorker(worker);
        return;
      }
      worker.postMessage(task);
    };

    for (let index = 0; index < workersUsed; index += 1) {
      const worker = new Worker(new URL(import.meta.url));
      workerPool.push(worker);
      worker.on('message', (result: WorkerResult) => {
        if (result.error) {
          fail(new Error(`Evaluation worker task ${result.taskId} failed: ${result.error}`));
          return;
        }
        const batch = result.records ?? [];
        records.push(...batch);
        onRecords(batch);
        dispatch(worker);
      });
      worker.on('error', fail);
      dispatch(worker);
    }
  });
}

function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function sampleStd(values: number[]): number {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function maxOrZero(values: number[]): number {
  return values.reduce((maximum, value) => Math.max(maximum, value), 0);
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function rate(records: GameRecord[], pick: (record: GameRecord) => boolean): number {
  return records.length ? records.filter(pick).length / records.length : 0;
}

function summarize(
  variant: Variant,
  seedStart: number,
  seedCount: number,
  opponents: OpponentMode,
  records: GameRecord[],
  rules: EvaluationRules,
  reproducible: boolean,
  execution: {
    workers: number;
    engineRuns: number;
    scoredEngineRuns: number;
    reproducibilityProbeRuns: number;
    homogeneousSelfPlayDeduplicated: boolean;
  },
  planMetadata?: { path: string; sha256: string; roundCount: number },
) {
  const completed = records.filter(record => record.completed);
  const scores = completed.map(record => record.netScore);
  const latencies = completed.flatMap(record => record.latencyMs);
  const decisions = completed.reduce((sum, record) => sum + record.decisions, 0);
  const legalSelections = completed.reduce((sum, record) => sum + record.legalSelections, 0);
  const huOpportunities = completed.reduce((sum, record) => sum + record.mustHuOpportunities, 0);
  const huSelections = completed.reduce((sum, record) => sum + record.mustHuSelections, 0);
  const featureObservations = completed.reduce((sum, record) => sum + record.featureObservations, 0);
  const firstTing = completed.filter(record => record.firstTingOwnDecision !== null);
  const actionCounts: Record<string, number> = {};
  for (const record of completed) {
    for (const [action, count] of Object.entries(record.actionCounts)) {
      actionCounts[action] = (actionCounts[action] ?? 0) + count;
    }
  }
  const average = mean(scores);
  const standardError = completed.length ? sampleStd(scores) / Math.sqrt(completed.length) : 0;
  const tailCount = Math.max(1, Math.ceil(scores.length * 0.05));
  const worstTail = [...scores].sort((a, b) => a - b).slice(0, tailCount);
  const huGames = completed.filter(record => record.huSeat !== null);
  const winnerNotTopGames = huGames.filter(record => record.winnerNotTop);
  const winnerNegativeGames = huGames.filter(record => record.winnerNegative);

  return {
    schemaVersion: 3,
    generatedAt: new Date().toISOString(),
    variant,
    protocol: {
      seedStart: planMetadata ? undefined : seedStart,
      seedCount: planMetadata ? undefined : seedCount,
      seatRotations: planMetadata ? 1 : 4,
      expectedGames: planMetadata?.roundCount ?? seedCount * 4,
      samplePlan: planMetadata,
      opponents,
      baseRulePreset: JIAN_GANG_FIVE.id,
      ...rules,
      opponentSeatAssignment: opponents === 'guizhou-balanced'
        ? { clockwiseNext: opponents, opposite: opponents, clockwisePrevious: opponents }
        : opponents === 'guizhou-high_variance'
        ? {
          clockwiseNext: 'guizhou-high_variance',
          opposite: 'guizhou-high_variance',
          clockwisePrevious: 'guizhou-high_variance',
        }
        : opponents === 'guizhou-high_variance-v2'
        ? {
          clockwiseNext: 'guizhou-high_variance-v2',
          opposite: 'guizhou-high_variance-v2',
          clockwisePrevious: 'guizhou-high_variance-v2',
        }
        : opponents === 'guizhou-conservative-v2'
        ? {
          clockwiseNext: 'guizhou-conservative-v2',
          opposite: 'guizhou-conservative-v2',
          clockwisePrevious: 'guizhou-conservative-v2',
        }
        : opponents === 'guizhou-conservative-v3'
        ? {
          clockwiseNext: 'guizhou-conservative-v3',
          opposite: 'guizhou-conservative-v3',
          clockwisePrevious: 'guizhou-conservative-v3',
        }
        : opponents === 'guizhou-mixed-v2-high_variance-high_variance'
          ? {
            clockwiseNext: 'guizhou-conservative-v2',
            opposite: 'guizhou-high_variance',
            clockwisePrevious: 'guizhou-high_variance',
          }
        : opponents === 'guizhou-mixed-v3-high_variance-high_variance'
          ? {
            clockwiseNext: 'guizhou-conservative-v3',
            opposite: 'guizhou-high_variance',
            clockwisePrevious: 'guizhou-high_variance',
          }
        : undefined,
      execution,
      note: planMetadata
        ? 'All variants consume the same pre-generated random seed and random target-seat plan in round order.'
        : 'All variants see the same initial seeds and rotate through all four player IDs.',
    },
    hardChecks: {
      completedGames: completed.length,
      failedGames: records.length - completed.length,
      legalActionRate: decisions ? round(legalSelections / decisions) : 0,
      mandatoryHuRate: huOpportunities ? round(huSelections / huOpportunities) : 1,
      zeroSumGames: completed.filter(record => record.zeroSumInvariant).length,
      reproducibleProbe: reproducible,
      chickenReconciledGames: completed.filter(record => record.chicken?.reconciled).length,
    },
    outcomes: {
      meanNetScore: round(average),
      meanNetScoreCi95: [round(average - 1.96 * standardError), round(average + 1.96 * standardError)],
      scoreStdDev: round(sampleStd(scores)),
      cvar5: round(mean(worstTail)),
      winRate: round(rate(completed, record => record.won)),
      selfDrawRate: round(rate(completed, record => record.selfDraw)),
      dealInRate: round(rate(completed, record => record.dealtIn)),
      drawRate: round(rate(completed, record => record.liuju)),
      drawTingRateAllGames: round(rate(completed, record => record.liujuTing)),
      drawTingRateConditional: round(
        completed.filter(record => record.liuju).length
          ? completed.filter(record => record.liujuTing).length / completed.filter(record => record.liuju).length
          : 0,
      ),
      bigHandWinRate: round(rate(completed, record => record.bigHandWin)),
      endTingRate: round(rate(completed, record => record.endTing)),
      bigHandEndTingRate: round(rate(completed, record => record.bigHandEndTing)),
      chongJiGameRate: round(rate(completed, record => record.chongJiGame)),
      meanChongFengJiCount: round(mean(completed.map(record => record.chongFengJiCount))),
      meanPatternScoreOnWins: round(mean(completed.filter(record => record.won).map(record => record.finalPatternScore))),
      meanScoreComponents: {
        pattern: round(mean(completed.map(record => record.patternComponent))),
        ji: round(mean(completed.map(record => record.jiComponent))),
        gang: round(mean(completed.map(record => record.gangComponent))),
      },
    },
    winnerOutcome: {
      completedGames: completed.length,
      huGames: huGames.length,
      liujuGames: completed.length - huGames.length,
      multiWinnerGames: huGames.filter(record => record.multiWinner).length,
      winnerNotTopGames: winnerNotTopGames.length,
      winnerNotTopRateOfHuGames: round(winnerNotTopGames.length / Math.max(1, huGames.length)),
      winnerNotTopRateOfCompletedGames: round(winnerNotTopGames.length / Math.max(1, completed.length)),
      winnerNegativeGames: winnerNegativeGames.length,
      winnerNegativeRateOfHuGames: round(winnerNegativeGames.length / Math.max(1, huGames.length)),
      winnerNegativeRateOfCompletedGames: round(winnerNegativeGames.length / Math.max(1, completed.length)),
      note: 'Main winner (huPlayers[0]) final net score. winnerNotTop = strictly below the round maximum. Liuju games are excluded from huGames rates.',
    },
    chicken: {
      meanPerGame: Object.fromEntries([
        'ordinaryNet', 'chargeNet', 'responsibilityNet', 'chargeReceived', 'chargePaid',
        'responsibilityReceived', 'responsibilityPaid', 'notTingPaid',
        'notTingOwnChickenPaid', 'notTingOpponentChickenPaid', 'receivedFromNotTing',
        'responsibilityHolderCount', 'responsibilitySourceCount',
      ].map(key => [key, round(mean(completed.map(r => Number(r.chicken?.[key as keyof NonNullable<GameRecord['chicken']>] ?? 0))))])),
      notTingPaymentRate: round(rate(completed, r => (r.chicken?.notTingPaid ?? 0) > 0)),
      meanNotTingPaymentWhenPaid: round(mean(completed.filter(r => (r.chicken?.notTingPaid ?? 0) > 0).map(r => r.chicken!.notTingPaid))),
      responsibilityHolderRate: round(rate(completed, r => (r.chicken?.responsibilityHolderCount ?? 0) > 0)),
      responsibilitySourceRate: round(rate(completed, r => (r.chicken?.responsibilitySourceCount ?? 0) > 0)),
      note: 'ordinaryNet + chargeNet + responsibilityNet = actual ji net. Charge includes base and multiplier; responsibility is incremental surcharge. Not-ting payments overlap these categories, never add them again.',
    },
    progress: {
      everTingCandidateRate: round(firstTing.length / Math.max(1, completed.length)),
      meanOwnDecisionAtFirstTing: round(mean(firstTing.map(record => record.firstTingOwnDecision!))),
      meanTurnAtFirstTing: round(mean(firstTing.map(record => record.firstTingTurn!))),
      meanWaitKindsAtFirstTing: round(mean(firstTing.map(record => record.firstTingWaitKinds!))),
      meanWaitRemainingAtFirstTing: round(mean(firstTing.map(record => record.firstTingWaitRemaining!))),
      meanSelectedShanten: featureObservations
        ? round(completed.reduce((sum, record) => sum + record.shantenSum, 0) / featureObservations)
        : 0,
      meanSelectedUkeireRemaining: featureObservations
        ? round(completed.reduce((sum, record) => sum + record.ukeireSum, 0) / featureObservations)
        : 0,
    },
    behavior: {
      decisions,
      actionsPer100Decisions: Object.fromEntries(
        Object.entries(actionCounts)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([action, count]) => [action, round(count * 100 / Math.max(1, decisions))]),
      ),
      chickenChargesPer100Decisions: round(
        completed.reduce((sum, record) => sum + record.chickenCharges, 0) * 100 / Math.max(1, decisions),
      ),
    },
    performance: {
      measuredDecisionCount: latencies.length,
      meanMs: round(mean(latencies)),
      p50Ms: round(quantile(latencies, 0.50)),
      p95Ms: round(quantile(latencies, 0.95)),
      p99Ms: round(quantile(latencies, 0.99)),
      maxMs: round(maxOrZero(latencies)),
    },
    pairedScores: completed.map(record => ({
      round: record.round,
      seed: record.seed,
      targetSeat: record.targetSeat,
      netScore: record.netScore,
      huSeat: record.huSeat,
      huScore: record.huScore,
      topScore: record.topScore,
      endTing: record.endTing,
      bigHandEndTing: record.bigHandEndTing,
      won: record.won,
      dealtIn: record.dealtIn,
      bigHandWin: record.bigHandWin,
      chongJiGame: record.chongJiGame,
      chicken: record.chicken,
    })),
    failures: records.filter(record => !record.completed).map(record => ({
      round: record.round,
      seed: record.seed,
      targetSeat: record.targetSeat,
      error: record.error,
    })),
  };
}

async function main(): Promise<void> {
  const {
    variant, seedStart, seedCount, opponents, progressEvery, workers, planPath, output,
    gangBaseScore,
  } = parseArgs();
  const rules = resolveEvaluationRules(gangBaseScore);
  const loadedPlan = planPath ? loadEvaluationPlan(planPath) : undefined;
  const probeSeed = loadedPlan?.plan.rounds[0].seed ?? seedStart - 1;
  const probeSeat = loadedPlan?.plan.rounds[0].targetSeat ?? 0;
  const probeA = runGame(variant, 0, probeSeed, probeSeat, opponents, rules);
  const probeB = runGame(variant, 0, probeSeed, probeSeat, opponents, rules);
  const reproducible = probeA.digest === probeB.digest;
  const tasks = createEvaluationTasks(
    variant,
    seedStart,
    seedCount,
    opponents,
    rules,
    loadedPlan?.plan,
  );
  const totalGames = loadedPlan?.plan.rounds.length ?? seedCount * 4;
  const effectiveProgressEvery = progressEvery ?? Math.max(1, Math.floor(totalGames / 100));
  let completedGames = 0;
  let lastReportedGames = 0;
  const experimentStartedAt = performance.now();
  process.stderr.write(
    `[progress] ${variant} 0/${totalGames} (0.0%) elapsed=0s eta=calculating\n`,
  );

  const evaluation = await runEvaluationTasks(tasks, workers, batch => {
    completedGames += batch.length;
    if (completedGames - lastReportedGames >= effectiveProgressEvery || completedGames === totalGames) {
      lastReportedGames = completedGames;
      const elapsedSeconds = (performance.now() - experimentStartedAt) / 1000;
      const gamesPerSecond = completedGames / Math.max(elapsedSeconds, Number.EPSILON);
      const etaSeconds = (totalGames - completedGames) / Math.max(gamesPerSecond, Number.EPSILON);
      process.stderr.write(
        `[progress] ${variant} ${completedGames}/${totalGames} `
        + `(${(completedGames * 100 / totalGames).toFixed(1)}%) `
        + `elapsed=${Math.round(elapsedSeconds)}s eta=${Math.round(etaSeconds)}s\n`,
      );
    }
  });
  const records = evaluation.records.sort((a, b) => a.round - b.round);
  const result = summarize(
    variant,
    seedStart,
    seedCount,
    opponents,
    records,
    rules,
    reproducible,
    {
      workers: evaluation.workersUsed,
      engineRuns: tasks.length + 2,
      scoredEngineRuns: tasks.length,
      reproducibilityProbeRuns: 2,
      homogeneousSelfPlayDeduplicated: tasks[0]?.homogeneousSelfPlay ?? false,
    },
    loadedPlan && planPath
      ? { path: planPath, sha256: loadedPlan.sha256, roundCount: loadedPlan.plan.rounds.length }
      : undefined,
  );
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (output) writeFileSync(output, json, 'utf8');
  process.stdout.write(JSON.stringify({
    variant,
    games: result.hardChecks.completedGames,
    failed: result.hardChecks.failedGames,
    meanNetScore: result.outcomes.meanNetScore,
    winRate: result.outcomes.winRate,
    dealInRate: result.outcomes.dealInRate,
    winnerNotTopRateOfHuGames: result.winnerOutcome.winnerNotTopRateOfHuGames,
    winnerNegativeRateOfHuGames: result.winnerOutcome.winnerNegativeRateOfHuGames,
    p95Ms: result.performance.p95Ms,
    reproducible,
    workers: evaluation.workersUsed,
    engineRuns: tasks.length + 2,
    scoredEngineRuns: tasks.length,
    output,
  }));
}

if (isMainThread) {
  void main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
} else {
  startWorkerRuntime();
}
