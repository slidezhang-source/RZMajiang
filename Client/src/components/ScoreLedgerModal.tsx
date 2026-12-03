import { useEffect, useMemo, useState } from 'react';
import type { PlayerId } from '@engine/types/game';
import { totalScores, type LocalScoreGame, type LocalScoreLedger } from '../state/localScoreLedger';
import styles from './ScoreLedgerModal.module.css';

const PLAYER_NAMES = ['你', '玩家B', '玩家C', '玩家D'] as const;

function signed(score: number): string {
  return `${score > 0 ? '+' : ''}${score}`;
}

function outcome(game: LocalScoreGame, names: readonly string[]): string {
  if (game.paymentType === 'liuju') return '流局';
  const winners = game.winners.map(player => names[player]).join('、');
  if (game.paymentType === 'zimo') return `${winners}自摸`;
  return `${game.dianPaoPlayer === undefined ? '未知玩家' : names[game.dianPaoPlayer]}点炮 · ${winners}胡牌`;
}

function playedAt(timestamp: number): string {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(timestamp);
}

interface Props {
  ledger: LocalScoreLedger;
  onClose: () => void;
  onClear?: () => void;
  selfPlayerId?: PlayerId;
  roomNames?: string[];
}

export default function ScoreLedgerModal({ ledger, onClose, onClear, selfPlayerId = 0, roomNames }: Props) {
  const names = roomNames ?? PLAYER_NAMES;
  const [confirmingClear, setConfirmingClear] = useState(false);
  const totals = useMemo(() => totalScores(ledger), [ledger]);
  const ranking = useMemo(() => ([...new Set(ledger.games.flatMap(g => g.activePlayerIds ?? [0,1,2,3]))] as PlayerId[])
    .sort((left, right) => totals[right] - totals[left]), [totals,ledger.games]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return <div className={styles.overlay} onClick={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="score-ledger-title">
      <header>
        <div>
          <h2 id="score-ledger-title">总得分</h2>
          <p>{roomNames ? '本房间' : '本机'}已记录 {ledger.games.length} 局</p>
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="关闭总得分面板">×</button>
      </header>

      <div className={styles.overview} aria-label="截至目前得分概览">
        {ranking.map((player, rank) => <article key={player} className={player === selfPlayerId ? styles.self : undefined}>
          <span>第 {rank + 1} 名</span>
          <strong>{names[player]}</strong>
          <b className={totals[player] >= 0 ? styles.positive : styles.negative}>{signed(totals[player])}</b>
        </article>)}
      </div>

      <div className={styles.historyHeader}>
        <h3>对局记录</h3>
        {onClear && (!confirmingClear ? (
          <button type="button" disabled={ledger.games.length === 0} onClick={() => setConfirmingClear(true)}>清零记录</button>
        ) : (
          <div className={styles.confirmClear} role="group" aria-label="确认清零总得分">
            <span>确定清零？</span>
            <button type="button" onClick={() => setConfirmingClear(false)}>取消</button>
            <button type="button" className={styles.danger} onClick={() => { onClear(); setConfirmingClear(false); }}>确认</button>
          </div>
        ))}
      </div>

      <div className={styles.history}>
        {ledger.games.length === 0 ? <div className={styles.empty}>完成一局后，这里会显示本局玩家的得分。</div> : (
          [...ledger.games].reverse().map((game, reverseIndex) => {
            const gameNumber = ledger.games.length - reverseIndex;
            return <article key={game.id} className={styles.gameRow}>
              <div className={styles.gameMeta}>
                <strong>第 {gameNumber} 局</strong>
                <span>{outcome(game, names)}</span>
                <small>{playedAt(game.playedAt)} · 种子 {game.seed}</small>
              </div>
              <div className={styles.gameScores}>
                {(game.activePlayerIds ?? [0,1,2,3]).map(player => <span key={player}>
                  <small>{names[player]}</small>
                  <b className={game.scores[player] >= 0 ? styles.positive : styles.negative}>{signed(game.scores[player])}</b>
                </span>)}
              </div>
            </article>;
          })
        )}
      </div>
    </section>
  </div>;
}
