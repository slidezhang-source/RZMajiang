import type { Action } from '@engine/types/action';
import type { PlayerId } from '@engine/types/game';
import { shouldAutoPass } from './interaction';

export type ActionRequestRoute = 'auto-pass' | 'agent' | 'human' | 'ignore';

export function getActionRequestRoute(
  playerId: PlayerId,
  selfPlayerId: PlayerId,
  availableActions: Action[],
  agentPlayers: ReadonlySet<PlayerId>,
  trusteeshipEnabled: boolean,
): ActionRequestRoute {
  if (playerId === selfPlayerId) {
    if (shouldAutoPass(availableActions)) return 'auto-pass';
    return trusteeshipEnabled ? 'agent' : 'human';
  }
  return agentPlayers.has(playerId) ? 'agent' : 'ignore';
}

export function shouldPresentHumanActionRequest(
  queuedDecisionId: number,
  currentDecisionId: number | null,
  trusteeshipEnabled: boolean,
): boolean {
  return !trusteeshipEnabled && queuedDecisionId === currentDecisionId;
}
