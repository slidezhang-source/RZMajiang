import type { GameEngine } from '@engine/engine';
import { isCompleteWall } from '@engine/core/table';
import type { Action } from '@engine/types/action';
import type { Card } from '@engine/types/card';
import type { GameStartOptions, PlayerId } from '@engine/types/game';
import type { PlayerDecisionConfigs } from '../agent/config';
import type { LocalGameStartOptions } from '../types/localGame';

export const LOCAL_ROUND_STORAGE_KEY = 'rz-mahjong-local-round';

export type LocalRoundCommand =
  | { type: 'play'; playerId: PlayerId; action: Action }
  | { type: 'swap'; playerId: PlayerId; handCard: Card; targetCard: Card; handIndex: number; selectedIsLastDrawn: boolean };

export interface LocalRoundSnapshot {
  version: 1;
  sessionId: string;
  options: LocalGameStartOptions;
  start: GameStartOptions;
  commands: LocalRoundCommand[];
  playerDecisionConfigs: PlayerDecisionConfigs;
  trusteeship: boolean;
}

function readSnapshot(value: string): LocalRoundSnapshot {
  const snapshot = JSON.parse(value) as LocalRoundSnapshot | null;
  if (snapshot?.version !== 1 || typeof snapshot.sessionId !== 'string' || !snapshot.sessionId
    || !snapshot.options || !snapshot.start || !Number.isInteger(snapshot.start.seed)
    || ![1, 2, 3, 4].includes(snapshot.start.humanSeat) || !Array.isArray(snapshot.commands)
    || !snapshot.playerDecisionConfigs || typeof snapshot.trusteeship !== 'boolean') {
    throw new Error('无法读取单机对局快照');
  }
  return snapshot;
}

export function loadLocalRound(storage?: Storage): LocalRoundSnapshot | undefined {
  try {
    const value = storage?.getItem(LOCAL_ROUND_STORAGE_KEY);
    if (value) return readSnapshot(value);
  } catch {
    try { storage?.removeItem(LOCAL_ROUND_STORAGE_KEY); } catch { /* 浏览器可能禁用存储。 */ }
  }
}

export function saveLocalRound(storage: Storage | undefined, snapshot: LocalRoundSnapshot, replace = false): void {
  try {
    const current = storage?.getItem(LOCAL_ROUND_STORAGE_KEY);
    if (!replace && (!current || readSnapshot(current).sessionId !== snapshot.sessionId)) return;
    storage?.setItem(LOCAL_ROUND_STORAGE_KEY, JSON.stringify(snapshot));
  } catch { /* 存储不可用时继续当前对局。 */ }
}

export function clearLocalRound(storage: Storage | undefined, sessionId: string): void {
  try {
    const current = storage?.getItem(LOCAL_ROUND_STORAGE_KEY);
    if (current && readSnapshot(current).sessionId === sessionId) storage?.removeItem(LOCAL_ROUND_STORAGE_KEY);
  } catch { /* 浏览器可能禁用存储。 */ }
}

export function applyLocalRoundCommand(engine: GameEngine, command: LocalRoundCommand) {
  if (command.type === 'play') return engine.play(command.playerId, command.action);
  if (command.type === 'swap') {
    return engine.debugSwapHandCard(command.playerId, command.handCard, command.targetCard, command.selectedIsLastDrawn);
  }
  throw new Error('未知的单机对局操作');
}

export function replayLocalRound(
  engine: GameEngine,
  snapshot: LocalRoundSnapshot,
  beforeCommand: (command: LocalRoundCommand) => void,
  afterCommand: (command: LocalRoundCommand) => void,
): void {
  if (snapshot.start.wall && !isCompleteWall(snapshot.start.wall, engine.gameRules.allowedSuits)) {
    throw new Error('单机对局快照的牌墙不完整');
  }
  engine.start(snapshot.start);
  for (const command of snapshot.commands) {
    beforeCommand(command);
    if (!applyLocalRoundCommand(engine, command).accepted) throw new Error('无法重放单机对局操作');
    afterCommand(command);
  }
  if (engine.getContext().table.currentPhase === 'settlement') throw new Error('单机对局已经结束');
}
