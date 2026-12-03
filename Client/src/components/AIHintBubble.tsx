import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { actionLabel, type AIHintState } from '../agent/agentHint';
import styles from './AIHintBubble.module.css';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface Props {
  hint: AIHintState;
  dockRef: RefObject<HTMLDivElement>;
  anchorRef: RefObject<HTMLButtonElement>;
  onDismiss: () => void;
}

export default function AIHintBubble({ hint, dockRef, anchorRef, onDismiss }: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null);

  useBrowserLayoutEffect(() => {
    const anchor = anchorRef.current;
    const anchorBox = anchor?.parentElement;
    const dock = dockRef.current;
    const bubble = bubbleRef.current;
    if (!anchor || !anchorBox || !dock || !bubble) return;

    const position = () => {
      const { left, width } = anchor.getBoundingClientRect();
      const buttonCenter = left + width / 2;
      const bubbleWidth = bubble.getBoundingClientRect().width;
      const bubbleLeft = Math.max(8, dock.getBoundingClientRect().right - bubbleWidth);
      const bubbleRight = bubbleLeft + bubbleWidth;
      bubble.style.setProperty('--bubble-right', `${anchorBox.getBoundingClientRect().right - bubbleRight}px`);
      bubble.style.setProperty('--arrow-left', `${buttonCenter - bubbleLeft - bubble.clientLeft}px`);
    };

    const onAnchorTransition = (event: TransitionEvent) => {
      if (event.target instanceof Element && event.target.contains(anchor)) position();
    };
    position();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position);
    observer?.observe(dock);
    observer?.observe(anchor);
    observer?.observe(bubble);
    window.addEventListener('resize', position);
    window.addEventListener('transitionend', onAnchorTransition, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('transitionend', onAnchorTransition, true);
    };
  }, [anchorRef, dockRef, hint.status]);

  return (
    <div ref={bubbleRef} className={styles.bubble} data-testid="ai-hint-bubble">
      <div role="status" className={styles.content}>
        {hint.status === 'ready' && hint.action && (
          <strong className={styles.conclusion} data-testid="ai-hint-conclusion">
            {actionLabel(hint.action)}
          </strong>
        )}
        {hint.status === 'ready' && hint.rationale && (
          <span className={styles.message} data-testid="ai-hint-rationale">{hint.rationale}</span>
        )}
        {hint.status === 'loading' && (
          <span className={styles.message}>正在分析当前牌局，已思考 {hint.thinkingSeconds} 秒…</span>
        )}
        {hint.status === 'error' && (
          <span className={styles.message}>决策提示暂不可用：{hint.rationale || '未知错误'}</span>
        )}
      </div>
      <button type="button" className={styles.close} aria-label="关闭决策建议" onClick={onDismiss}>×</button>
      <span className={styles.arrow} data-testid="ai-hint-arrow" aria-hidden="true" />
    </div>
  );
}
