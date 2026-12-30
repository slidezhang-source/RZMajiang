import { cardEq } from '@engine/types/card';
import type { Action } from '@engine/types/action';

export type HumanPromptMode = 'discard' | 'response' | 'exchange' | null;

/** 自摸胡优先于报听；放弃胡后再确认是否报听，最后选择随报听打出的牌。 */
export type BaoTingDecision = 'hu_offered' | 'offered' | 'selecting' | 'declined';

export function getPromptMode(actions: Action[]): Exclude<HumanPromptMode, null> {
  if (actions.some(action=>action.type==='exchange')) return 'exchange';
  return actions.some(action => action.type === 'pass') ? 'response' : 'discard';
}

export function shouldAutoPass(actions: Action[]): boolean {
  return actions.length === 1 && actions[0].type === 'pass';
}

export function resolveLegalAction(
  available: Action[],
  requested: Action,
): Action | undefined {
  // Exchange candidates are representative; the engine validates the submitted multiset.
  if(requested.type==='exchange' && available.some(a=>a.type==='exchange')) return requested;
  return available.find(action => {
    if (action.type !== requested.type) return false;
    if (action.type === 'discard' && requested.type === 'discard') {
      return cardEq(action.card, requested.card);
    }
    if (
      (action.type === 'peng' && requested.type === 'peng')
      || (action.type === 'ming_gang' && requested.type === 'ming_gang')
    ) {
      return cardEq(action.discard, requested.discard);
    }
    if (action.type === 'bu_gang' && requested.type === 'bu_gang') {
      return cardEq(action.card, requested.card);
    }
    if (action.type === 'an_gang' && requested.type === 'an_gang') {
      return action.cards.every((card, index) => cardEq(card, requested.cards[index]));
    }
    if (action.type === 'bao_ting' && requested.type === 'bao_ting') {
      return action.shiSanLan === requested.shiSanLan && cardEq(action.card, requested.card);
    }
    return true;
  });
}
