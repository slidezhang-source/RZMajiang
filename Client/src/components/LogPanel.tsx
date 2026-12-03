import TableTool from './TableTool';
import { useEffect, useRef } from 'react';
import { cardName } from '@engine/types/card';
import type { LogEntry } from '../state/gameReducer';
import styles from './LogPanel.module.css';

const NAMES = ['你', '玩家B', '玩家C', '玩家D'];

const ACTION_LABELS: Record<string, string> = {
  draw: '摸牌',
  discard: '打出',
  chi: '吃',
  peng: '碰',
  ming_gang: '明杠',
  an_gang: '暗杠',
  bu_gang: '补杠',
  zimo: '自摸',
  dian_pao_hu: '点炮胡',
  bao_ting: '报听',
};

interface Props {
  entries: LogEntry[];
  expanded: boolean;
  onToggle: () => void;
}

export default function LogPanel({ entries, expanded, onToggle }: Props) {
  const listRef = useRef<HTMLDivElement>(null);

  // 新条目自动滚到底部
  useEffect(() => {
    if (listRef.current && expanded) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [entries.length, expanded]);

  return (
    <div className={styles.panel} data-table-popup="log">
      <TableTool aria-expanded={expanded} onClick={onToggle}>操作记录</TableTool>
      {expanded && (
        <div className={styles.list} ref={listRef} role="region" aria-label="操作记录列表">
          {entries.length === 0 && (
            <div className={styles.entry} style={{ color: '#666' }}>暂无记录</div>
          )}
          {entries.map(e => (
            <div key={e.id} className={styles.entry}>
              <span className={styles.player}>{NAMES[e.player]}</span>
              <span className={styles.action}>{ACTION_LABELS[e.action] ?? e.action}</span>
              {e.card && <span className={styles.cardName}>{cardName(e.card)}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
