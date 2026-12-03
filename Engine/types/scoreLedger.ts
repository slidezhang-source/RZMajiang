import type { PlayerId, SettlementResult } from './game';

export interface LocalScoreGame {
  activePlayerIds?: PlayerId[];
  id: string;
  playedAt: number;
  seed: number;
  paymentType: SettlementResult['paymentType'];
  winners: PlayerId[];
  dianPaoPlayer?: PlayerId;
  scores: [number, number, number, number];
}

export interface LocalScoreLedger {
  version: 1;
  games: LocalScoreGame[];
}

export function scoreGameFromSettlement(
  id: string,
  seed: number,
  result: SettlementResult,
  playedAt = Date.now(),
): LocalScoreGame {
  const winners = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  return {
    id,
    seed,
    playedAt,
    paymentType: result.paymentType,
    winners: [...winners],
    ...(result.dianPaoPlayer === undefined ? {} : { dianPaoPlayer: result.dianPaoPlayer }),
    ...(result.activePlayerIds ? {activePlayerIds:[...result.activePlayerIds]} : {}),
    scores: [result.totals[0], result.totals[1], result.totals[2], result.totals[3]],
  };
}
