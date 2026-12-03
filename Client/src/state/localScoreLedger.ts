import type { PlayerId } from '@engine/types/game';
import type { LocalScoreGame, LocalScoreLedger } from '@engine/types/scoreLedger';
export * from '@engine/types/scoreLedger';
export const LOCAL_SCORE_LEDGER_KEY = 'rz-mahjong-local-score-ledger-v1';

export const EMPTY_LOCAL_SCORE_LEDGER: LocalScoreLedger = { version: 1, games: [] };

function isPlayerId(value: unknown): value is PlayerId {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 3;
}

function isScoreGame(value: unknown): value is LocalScoreGame {
  if (!value || typeof value !== 'object') return false;
  const game = value as Partial<LocalScoreGame>;
  return typeof game.id === 'string'
    && Number.isFinite(game.playedAt)
    && Number.isFinite(game.seed)
    && (game.paymentType === 'zimo' || game.paymentType === 'dianpao' || game.paymentType === 'liuju')
    && Array.isArray(game.winners) && game.winners.every(isPlayerId)
    && (game.dianPaoPlayer === undefined || isPlayerId(game.dianPaoPlayer))
    && (game.activePlayerIds === undefined || Array.isArray(game.activePlayerIds) && game.activePlayerIds.length >= 2 && game.activePlayerIds.length <= 4 && game.activePlayerIds.every(isPlayerId))
    && Array.isArray(game.scores) && game.scores.length === 4 && game.scores.every(Number.isFinite);
}

export function loadLocalScoreLedger(storage?: Pick<Storage, 'getItem'>): LocalScoreLedger {
  if (!storage) return EMPTY_LOCAL_SCORE_LEDGER;
  try {
    const raw = storage.getItem(LOCAL_SCORE_LEDGER_KEY);
    if (!raw) return EMPTY_LOCAL_SCORE_LEDGER;
    const parsed = JSON.parse(raw) as Partial<LocalScoreLedger>;
    if (parsed.version !== 1 || !Array.isArray(parsed.games)) return EMPTY_LOCAL_SCORE_LEDGER;
    return { version: 1, games: parsed.games.filter(isScoreGame) };
  } catch {
    return EMPTY_LOCAL_SCORE_LEDGER;
  }
}

export function saveLocalScoreLedger(
  ledger: LocalScoreLedger,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(LOCAL_SCORE_LEDGER_KEY, JSON.stringify(ledger));
    return true;
  } catch {
    return false;
  }
}

export function appendScoreGame(ledger: LocalScoreLedger, game: LocalScoreGame): LocalScoreLedger {
  if (ledger.games.some(item => item.id === game.id)) return ledger;
  return { version: 1, games: [...ledger.games, game] };
}

export function totalScores(ledger: LocalScoreLedger): [number, number, number, number] {
  return ledger.games.reduce<[number, number, number, number]>((totals, game) => [
    totals[0] + game.scores[0],
    totals[1] + game.scores[1],
    totals[2] + game.scores[2],
    totals[3] + game.scores[3],
  ], [0, 0, 0, 0]);
}

