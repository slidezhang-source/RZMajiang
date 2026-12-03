import { mkdirSync, writeFileSync } from 'node:fs';
import { GameEngine } from '../Engine/engine';
import { buildNoShuffleWall } from '../Engine/core/noShuffle';
import { getPlayerBigHandTingCards, hasBigHandPattern } from '../Engine/core/rules';
import { createAgentDecisionRequest } from '../Engine/agent/protocol';
import { GUIZHOU_CONSERVATIVE_V3_VERSION } from '../Engine/agent/types';
import type { Action } from '../Engine/types/action';
import type { PlayerId, SettlementResult } from '../Engine/types/game';
import { MahjongLogicDecisionEngine } from '../Agent/algorithm';

const GAME_COUNT = Number(process.env.EXPERIMENT_GAMES ?? 1000);
const SEED_START = Number(process.env.EXPERIMENT_SEED_START ?? 20260920);
const OUTPUT = process.env.EXPERIMENT_OUTPUT ?? '/private/tmp/rz-no-shuffle-vs-shuffle-1000.json';
const REQUESTED_MODE = (process.env.EXPERIMENT_MODE ?? 'both') as 'shuffle' | 'no-shuffle' | 'both';
const PLAYER_IDS = [0, 1, 2, 3] as PlayerId[];

interface ModeSummary {
  games: number;
  completed: number;
  wins: number;
  bigHandWins: number;
  bigHandTingGames: number;
  bigHandTingPlayerObservations: number;
  liuju: number;
  liujuWithTing: number;
  player: Record<string, {
    wins: number;
    bigHandWins: number;
    bigHandTing: number;
    liujuTing: number;
  }>;
}

interface ModeResult {
  mode: 'shuffle' | 'no-shuffle';
  summary: ModeSummary;
  fallbackShuffleRounds?: number;
}

function makeSummary(): ModeSummary {
  return {
    games: 0,
    completed: 0,
    wins: 0,
    bigHandWins: 0,
    bigHandTingGames: 0,
    bigHandTingPlayerObservations: 0,
    liuju: 0,
    liujuWithTing: 0,
    player: Object.fromEntries(PLAYER_IDS.map(id => [String(id), {
      wins: 0, bigHandWins: 0, bigHandTing: 0, liujuTing: 0,
    }])) as ModeSummary['player'],
  };
}

function conservativeV3Controller(seed: number, playerId: PlayerId) {
  const logic = new MahjongLogicDecisionEngine();
  return {
    onActionRequest: (snapshot: Parameters<typeof logic.decide>[0]): Action => {
      const request = createAgentDecisionRequest({
        requestId: `experiment-${seed}-${playerId}-${snapshot.decisionId}`,
        sessionId: `experiment-${seed}-${playerId}`,
        snapshot,
        strategy: {
          profile: 'conservative',
          decisionMode: 'algorithm',
          algorithmRuleSet: 'guizhou',
          strategyVersion: GUIZHOU_CONSERVATIVE_V3_VERSION,
        },
      });
      const decision = logic.decide(request);
      const selected = request.candidates.find(candidate => candidate.actionId === decision.actionId);
      if (!selected) throw new Error(`保守 V3 返回未知动作：${decision.actionId}`);
      return selected.action;
    },
  };
}

function observeWithPlayers(
  summary: ModeSummary,
  result: SettlementResult,
  players: ReturnType<GameEngine['getContext']>['players'],
): void {
  summary.games += 1;
  summary.completed += 1;
  const winners = new Set(result.huPlayers ?? []);
  const bigHandWinnerIds = new Set(
    PLAYER_IDS.filter(id => winners.has(id) && hasBigHandPattern(result.huDetails?.[id]?.patterns ?? [])),
  );
  const bigHandTingIds = PLAYER_IDS.filter(id => (
    !winners.has(id) && getPlayerBigHandTingCards(players[id]).length > 0
  ));
  summary.wins += winners.size;
  summary.bigHandWins += bigHandWinnerIds.size;
  summary.bigHandTingGames += bigHandTingIds.length > 0 ? 1 : 0;
  summary.bigHandTingPlayerObservations += bigHandTingIds.length;
  if (result.paymentType === 'liuju') {
    summary.liuju += 1;
    if (Object.values(result.tingStatus).some(Boolean)) summary.liujuWithTing += 1;
  }
  for (const id of PLAYER_IDS) {
    const player = summary.player[String(id)]!;
    if (winners.has(id)) player.wins += 1;
    if (bigHandWinnerIds.has(id)) player.bigHandWins += 1;
    if (bigHandTingIds.includes(id)) player.bigHandTing += 1;
    if (result.paymentType === 'liuju' && result.tingStatus[id]) player.liujuTing += 1;
  }
}

function runMode(mode: 'shuffle' | 'no-shuffle'): ModeResult {
  const summary = makeSummary();
  let previousWall: ReturnType<typeof buildNoShuffleWall> = null;
  let previousDealer: PlayerId | null = null;
  let fallbackShuffleRounds = 0;

  for (let index = 0; index < GAME_COUNT; index += 1) {
    const usesPreviousWall = mode === 'no-shuffle' && previousWall !== null && previousDealer !== null;
    if (mode === 'no-shuffle' && !usesPreviousWall) fallbackShuffleRounds += 1;
    const seed = (SEED_START + index) >>> 0;
    const engine = new GameEngine();
    for (const playerId of PLAYER_IDS) engine.setAI(playerId, conservativeV3Controller(seed, playerId));
    let result: SettlementResult | undefined;
    engine.on('game:over', event => { result = event.result; });
    engine.start({
      humanSeat: 1,
      seed,
      ...(usesPreviousWall ? { wall: previousWall!, dealer: previousDealer! } : {}),
    });
    if (!result) throw new Error(`第 ${index + 1} 局未产生结算结果`);
    observeWithPlayers(summary, result, engine.getContext().players);
    previousWall = buildNoShuffleWall(engine.getContext(), result);
    previousDealer = result.huPlayer;
    if (index % 100 === 99) console.log(`${mode}: ${index + 1}/${GAME_COUNT}`);
  }
  return {
    mode,
    summary,
    ...(mode === 'no-shuffle' ? { fallbackShuffleRounds } : {}),
  };
}

const startedAt = Date.now();
const output = {
  format: 'rzmajiang-conservative-v3-shuffle-comparison',
  generatedAt: new Date().toISOString(),
  gamesPerMode: GAME_COUNT,
  seedStart: SEED_START,
  strategy: 'guizhou-conservative-v3',
  opponents: 'all-three-conservative-v3',
  results: REQUESTED_MODE === 'both'
    ? [runMode('shuffle'), runMode('no-shuffle')]
    : [runMode(REQUESTED_MODE)],
  elapsedSeconds: (Date.now() - startedAt) / 1000,
};
mkdirSync('/private/tmp', { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(output, null, 2));
