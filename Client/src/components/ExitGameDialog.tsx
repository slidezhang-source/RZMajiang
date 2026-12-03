import { useEffect } from 'react';
import styles from './ExitGameDialog.module.css';

interface Props {
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ExitGameDialog({ onCancel, onConfirm }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return <div className={styles.overlay} onClick={event => { if (event.target === event.currentTarget) onCancel(); }}>
    <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="exit-game-title" aria-describedby="exit-game-description">
      <span className={styles.eyebrow}>离开牌桌</span>
      <h2 id="exit-game-title">确定退出当前牌局？</h2>
      <p id="exit-game-description">当前尚未结算的牌局不会计入总得分，已经完成的历史记录会继续保留。</p>
      <div className={styles.actions}>
        <button type="button" className={styles.cancel} onClick={onCancel}>继续牌局</button>
        <button type="button" className={styles.confirm} onClick={onConfirm}>确认退出</button>
      </div>
    </section>
  </div>;
}

