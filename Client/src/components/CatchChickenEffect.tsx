import TileFace from './TileFace';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cardKey, cardName } from '@engine/types/card';
import type { GameEffect } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import styles from './CatchChickenEffect.module.css';

interface Props {
  effect: GameEffect;
}

export default function CatchChickenEffect({ effect }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [caughtCount, setCaughtCount] = useState(0);
  const jiCards = effect.relatedCards ?? [];
  const jiKeys = useMemo(() => new Set(jiCards.map(cardKey)), [jiCards]);
  const goldKeys = useMemo(() => new Set((effect.goldCards ?? []).map(cardKey)), [effect.goldCards]);

  useEffect(() => {
    const layer = layerRef.current;
    const table = layer?.closest<HTMLElement>('[data-game-table]');
    if (!layer || !table) return;

    const measure = () => setCaughtCount(Array.from(
      table.querySelectorAll<HTMLElement>('[data-table-tile="true"][data-card-key][data-caught-ji="true"]'),
    ).filter(tile => jiKeys.has(tile.dataset.cardKey ?? '')).length);

    const frame = window.requestAnimationFrame(measure);
    const delayed = window.setTimeout(measure, 80);
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(measure);
    observer?.observe(table, { attributes: true, subtree: true, attributeFilter: ['data-caught-ji'] });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(delayed);
      observer?.disconnect();
    };
  }, [goldKeys, jiKeys]);

  const names = jiCards.map(cardName).join('、');
  return (
    <div
      ref={layerRef}
      className={styles.layer}
      data-catch-ji-stage="legend-highlight-dismiss"
      data-effect-kind="catch_ji"
      data-effect-id={effect.id}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={`捉鸡：${names}，已标记${caughtCount}张`}
    >
      <div className={styles.vignette} aria-hidden="true" />
      <div className={styles.scan} aria-hidden="true"><span /></div>

      <div className={styles.announcement}>
        <span className={styles.eyebrow}>翻牌已定 · 全桌寻鸡</span>
        <strong>捉 鸡</strong>
        <span className={styles.announcementLine} />
        <small>{caughtCount > 0 ? `已捉 ${caughtCount} 张` : '正在巡桌…'}</small>
      </div>

      <div className={styles.legend} aria-hidden="true">
        <span className={styles.legendLabel}>本局鸡牌</span>
        <div className={styles.legendCards}>
          {jiCards.map(card => {
            const key = cardKey(card);
            const gold = goldKeys.has(key);
            return (
              <span key={key} className={`${styles.legendCard} ${gold ? styles.legendGold : ''}`}>
                <TileFace src={tileImage(card)} alt="" draggable={false} />
                <b>{gold ? '金鸡' : cardName(card)}</b>
              </span>
            );
          })}
        </div>
      </div>

      <div className={styles.holdNote}>鸡牌已标记 · 即将结算</div>
    </div>
  );
}
