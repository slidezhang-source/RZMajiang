import type { Action } from '@engine/types/action';
import { cardName } from '@engine/types/card';
import type { PlayerView } from '../state/gameReducer';

const ACTION_LABELS: Partial<Record<Action['type'], string>> = {
  hu: '胡',
  peng: '碰',
  ming_gang: '杠',
  pass: '过',
};

export function buildResponsePrompt(players: PlayerView[], actions: Action[]): string {
  const discarder = players.find(player => player.lastDiscard);
  const available = [...new Set(actions
    .map(action => ACTION_LABELS[action.type])
    .filter((label): label is string => Boolean(label)))]
    .join('、');

  if (!discarder?.lastDiscard) return available ? `可选择${available}` : '请选择操作';
  return `${discarder.name}打出${cardName(discarder.lastDiscard)}，可${available}`;
}
