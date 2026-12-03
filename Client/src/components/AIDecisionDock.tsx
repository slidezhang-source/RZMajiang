import { useRef, useState } from 'react';
import type { AIHintState } from '../agent/agentHint';
import AIHintBubble from './AIHintBubble';
import styles from './AIDecisionDock.module.css';

interface Props {
  hint: AIHintState;
  hintDisabled: boolean;
  onRequestHint: () => void;
  trusteeshipEnabled: boolean;
  trusteeshipThinking: boolean;
  onToggleTrusteeship: () => void;
}

export default function AIDecisionDock({
  hint,
  hintDisabled,
  onRequestHint,
  trusteeshipEnabled,
  trusteeshipThinking,
  onToggleTrusteeship,
}: Props) {
  const dockRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [decisionId, setDecisionId] = useState(hint.decisionId);
  const [dismissedDecisionId, setDismissedDecisionId] = useState<number | null>(null);

  if (decisionId !== hint.decisionId) {
    setDecisionId(hint.decisionId);
    setDismissedDecisionId(null);
  }

  const hintLoading = hint.status === 'loading';
  const bubbleVisible = !hintDisabled && !trusteeshipEnabled
    && hint.status !== 'idle' && hint.decisionId !== null
    && hint.decisionId !== dismissedDecisionId
    && (hint.status !== 'ready' || Boolean(hint.action || hint.rationale));

  const handleRequest = () => {
    setDismissedDecisionId(null);
    if (!hintLoading) onRequestHint();
  };

  const handleDismiss = () => {
    setDismissedDecisionId(hint.decisionId);
    anchorRef.current?.focus();
  };

  return (
    <div ref={dockRef} className={styles.dock} role="group" aria-label="决策辅助">
      <div className={styles.hintAnchor}>
        <button
          ref={anchorRef}
          type="button"
          className={styles.action}
          disabled={hintDisabled}
          aria-disabled={hintLoading && bubbleVisible || undefined}
          aria-label={hintLoading ? `决策提示思考中，已用时${hint.thinkingSeconds}秒` : '获取决策提示'}
          onClick={hintLoading && bubbleVisible ? undefined : handleRequest}
        >
          提示{hintLoading && <span className={styles.thinkingDot} aria-hidden="true" />}
        </button>
        {bubbleVisible && <AIHintBubble hint={hint} dockRef={dockRef} anchorRef={anchorRef} onDismiss={handleDismiss} />}
      </div>
      <span className={styles.divider} aria-hidden="true" />
      <button
        type="button"
        className={`${styles.action} ${trusteeshipEnabled ? styles.active : ''}`}
        aria-pressed={trusteeshipEnabled}
        aria-label={trusteeshipThinking ? '托管决策中，点击取消托管' : trusteeshipEnabled ? '取消托管' : '开启托管'}
        onClick={onToggleTrusteeship}
      >
        托管{trusteeshipThinking && <span className={styles.thinkingDot} aria-hidden="true" />}
      </button>
    </div>
  );
}
