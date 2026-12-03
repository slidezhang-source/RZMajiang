import type { TingHint } from './tingHints';
import TingWaitPanel from './TingWaitPanel';
import styles from './TingStatusHint.module.css';

interface Props {
  hint?: TingHint | null;
  hoverHint?: TingHint;
  hoverLabel?: string;
  open: boolean;
  onToggle: () => void;
}

export default function TingStatusHint({ hint, hoverHint, hoverLabel, open, onToggle }: Props) {
  const panelHint = hoverHint ?? (open ? hint : null);
  return (
    <div className={styles.root} data-table-popup="ting">
      {hint && <button
        type="button"
        className={styles.trigger}
        aria-label={`已听牌，${hint.waits.length}种听口，剩余${hint.totalRemaining}张`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span>听</span>
        <small>{hint.totalRemaining}</small>
      </button>}
      {panelHint && (
        <TingWaitPanel
          hint={panelHint}
          label={hoverHint ? hoverLabel ?? '听牌提示' : '当前听牌'}
          className={styles.popover}
        />
      )}
    </div>
  );
}
