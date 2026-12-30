import type { Action } from '@engine/types/action';
import { cardName } from '@engine/types/card';
import {
  actionsMatch,
  type AIHintState,
} from '../agent/agentHint';
import type { BaoTingDecision, HumanPromptMode } from '../state/interaction';
import styles from './ActionBar.module.css';

interface Props {
  availableActions: Action[];
  waitingForHuman: boolean;
  promptMode: HumanPromptMode;
  aiHint: AIHintState;
  onAction: (action: Action) => void;
  baoTingDecision?: BaoTingDecision;
  onBaoTingDecision?: (decision: BaoTingDecision) => void;
}

export default function ActionBar({
  availableActions,
  waitingForHuman,
  promptMode,
  aiHint,
  onAction,
  baoTingDecision = 'declined',
  onBaoTingDecision,
}: Props) {
  if (!waitingForHuman || !promptMode || promptMode === 'exchange') return null;

  if (promptMode === 'response') {
    const actions = availableActions.filter(action =>
      action.type === 'hu' || action.type === 'peng' || action.type === 'ming_gang'
    );
    const pass = availableActions.find(action => action.type === 'pass');
    return (
      <div className={styles.hintArea} aria-live="polite">
        <div className={styles.bar}>
          <div className={styles.actionGroup}>
            {actions.map(action => (
              <button
                key={action.type === 'hu' ? action.type : `${action.type}-${cardName(action.discard)}`}
                data-action={action.type}
                className={`${styles.btn} ${styles.action} ${aiHint.action && actionsMatch(aiHint.action, action) ? styles.recommended : ''}`}
                onClick={() => onAction(action)}
              >
                {action.type === 'hu' ? '胡' : action.type === 'peng' ? '碰' : '杠'}
              </button>
            ))}
            {pass && (
              <button
                className={`${styles.btn} ${styles.pass} ${aiHint.action && actionsMatch(aiHint.action, pass) ? styles.recommended : ''}`}
                onClick={() => onAction(pass)}
              >
                过
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const hasBaoTingOffer = availableActions.some(action => action.type === 'bao_ting');
  const hu = availableActions.find(action => action.type === 'hu');
  if (hasBaoTingOffer && hu && baoTingDecision === 'hu_offered') {
    return (
      <div className={styles.hintArea} aria-live="polite">
        <div className={styles.bar}>
          <div className={styles.actionGroup} role="group" aria-label="胡牌决策">
            <button
              type="button"
              data-action="hu"
              className={`${styles.btn} ${styles.action}`}
              onClick={() => onAction(hu)}
            >
              胡
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.pass}`}
              onClick={() => onBaoTingDecision?.('offered')}
            >
              过
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (hasBaoTingOffer && baoTingDecision !== 'declined') {
    return (
      <div className={styles.hintArea} aria-live="polite">
        <div className={styles.bar}>
          <div className={styles.actionGroup} role="group" aria-label="报听决策">
            <button
              type="button"
              data-action="bao_ting"
              className={`${styles.btn} ${styles.action} ${baoTingDecision === 'selecting' ? styles.selected : ''}`}
              aria-pressed={baoTingDecision === 'selecting'}
              onClick={() => onBaoTingDecision?.('selecting')}
            >
              {availableActions.some(a => a.type === 'bao_ting' && a.shiSanLan) ? '十三烂报听' : '报听'}
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.pass}`}
              onClick={() => onBaoTingDecision?.('declined')}
            >
              过
            </button>
          </div>
        </div>
      </div>
    );
  }

  const actions = availableActions.filter((action): action is Extract<Action, { type: 'hu' | 'an_gang' | 'bu_gang' }> => {
    if (action.type === 'hu') return !(hasBaoTingOffer && baoTingDecision === 'declined');
    return action.type === 'an_gang' || action.type === 'bu_gang';
  });
  return (
    <div className={styles.hintArea} aria-live="polite">
      <div className={styles.bar}>
        <div className={styles.actionGroup}>
          {actions.map(action => (
            <button
              key={action.type === 'an_gang' ? `${action.type}-${cardName(action.cards[0])}` : action.type === 'bu_gang' ? `${action.type}-${cardName(action.card)}` : action.type}
              data-action={action.type}
              className={`${styles.btn} ${styles.action} ${aiHint.action && actionsMatch(aiHint.action, action) ? styles.recommended : ''}`}
              onClick={() => onAction(action)}
            >
              {action.type === 'hu' ? '胡' : action.type === 'an_gang' ? `暗杠 ${cardName(action.cards[0])}` : `补杠 ${cardName(action.card)}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
