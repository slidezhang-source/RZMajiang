import { useId, type ReactNode } from 'react';
import styles from './GameTable.module.css';

export default function TableBottomTools({ children, expanded, onToggle }: {
  children: ReactNode; expanded: boolean; onToggle: () => void;
}) {
  const controlsId = useId();
  const label = expanded ? '收起牌桌辅助工具' : '展开牌桌辅助工具';
  return (
    <div className={styles.tableBottomTools} data-expanded={expanded} data-table-popup="tools">
      <div id={controlsId} className={styles.bottomToolActions}>{children}</div>
      <button
        className={styles.bottomToolsToggle}
        type="button"
        aria-expanded={expanded}
        aria-controls={controlsId}
        aria-label={label}
        title={label}
        onClick={onToggle}
      />
    </div>
  );
}
