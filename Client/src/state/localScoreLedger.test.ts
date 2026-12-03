import { describe, expect, it } from 'vitest';
import type { SettlementResult } from '@engine/types/game';
import {
  EMPTY_LOCAL_SCORE_LEDGER,
  LOCAL_SCORE_LEDGER_KEY,
  appendScoreGame,
  loadLocalScoreLedger,
  saveLocalScoreLedger,
  scoreGameFromSettlement,
  totalScores,
} from './localScoreLedger';

function memoryStorage(initial?: string) {
  let value = initial ?? null;
  return {
    getItem: (key: string) => key === LOCAL_SCORE_LEDGER_KEY ? value : null,
    setItem: (key: string, next: string) => { if (key === LOCAL_SCORE_LEDGER_KEY) value = next; },
    value: () => value,
  };
}

const settlement = {
  huPlayer: 0, huPlayers: [0], paymentType: 'zimo', totals: { 0: 9, 1: -3, 2: -3, 3: -3 },
} as unknown as SettlementResult;

describe('单机积分账本', () => {
  it('从结算生成紧凑记录，按唯一牌局 ID 去重并累计四家得分', () => {
    const first = scoreGameFromSettlement('game-1', 123, settlement, 1000);
    const second = { ...first, id: 'game-2', scores: [-6, 2, 2, 2] as [number, number, number, number] };
    const once = appendScoreGame(EMPTY_LOCAL_SCORE_LEDGER, first);
    expect(appendScoreGame(once, first)).toBe(once);
    const ledger = appendScoreGame(once, second);
    expect(ledger.games).toHaveLength(2);
    expect(totalScores(ledger)).toEqual([3, -1, -1, -1]);
  });

  it('持久化后可以恢复，损坏或旧版本数据安全回退为空账本', () => {
    const storage = memoryStorage();
    const ledger = appendScoreGame(EMPTY_LOCAL_SCORE_LEDGER, scoreGameFromSettlement('g', 7, settlement));
    expect(saveLocalScoreLedger(ledger, storage)).toBe(true);
    expect(loadLocalScoreLedger(storage)).toEqual(ledger);
    expect(loadLocalScoreLedger(memoryStorage('{bad json'))).toEqual(EMPTY_LOCAL_SCORE_LEDGER);
    expect(loadLocalScoreLedger(memoryStorage('{"version":2,"games":[]}'))).toEqual(EMPTY_LOCAL_SCORE_LEDGER);
  });

  it('读取时丢弃单条损坏记录并保留合法历史', () => {
    const valid = scoreGameFromSettlement('g', 7, settlement, 1000);
    const storage = memoryStorage(JSON.stringify({ version: 1, games: [valid, { id: 2 }] }));
    expect(loadLocalScoreLedger(storage).games).toEqual([valid]);
  });
});
