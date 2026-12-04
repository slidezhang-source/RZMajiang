import TileFace from './TileFace';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEFAULT_DISCARD_LAYOUT, landscapeDiscardLayout, MAX_LANDSCAPE_DISCARD_WIDTH } from './discardPoolLayout';
import { tileImage } from '../utils/tileMap';
import { cardEq, cardKey, cardName, type Card } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import styles from './DiscardPool.module.css';

interface Props {
  playerId: PlayerId;
  cards: Card[];
  position: 'top' | 'right' | 'bottom' | 'left';
  highlightLast: boolean;
  highlightCard?: Card | null;
  hiddenIndexes?: ReadonlySet<number>;
}

export default function DiscardPool({ playerId, cards, position, highlightLast, highlightCard = null, hiddenIndexes }: Props) {
  const horizontal = position === 'top' || position === 'bottom';
  const pool = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState(DEFAULT_DISCARD_LAYOUT);
  const { perLine, reservedLines } = layout;
  useEffect(() => {
    const region = pool.current?.parentElement;
    if (!region || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      if (getComputedStyle(region).containerType !== 'size') return;
      const next = landscapeDiscardLayout(region.clientWidth, region.clientHeight, horizontal);
      setLayout(current => current.perLine === next.perLine && current.reservedLines === next.reservedLines ? current : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(region);
    return () => observer.disconnect();
  }, [horizontal]);
  return (
    <div
      ref={pool}
      className={`${styles.pool} ${styles[position]}`}
      style={{
        '--discards-per-line': perLine,
        '--discard-lines': Math.max(reservedLines, Math.ceil(cards.length / perLine)),
        '--max-landscape-discard-width': `${MAX_LANDSCAPE_DISCARD_WIDTH}px`,
      } as CSSProperties}
      data-discard-position={position}
      data-player-id={playerId}
      data-card-zone="revealed"
      data-chicken-group="revealed"
    >
      {cards.map((card, i) => {
        const hidden = hiddenIndexes?.has(i);
        const isLast = highlightLast && !hidden && i === cards.length - 1;
        const isRelated = Boolean(highlightCard && cardEq(card, highlightCard));
        return (
          <TileFace
            key={i}
            src={tileImage(card)}
            alt={hidden ? '' : isLast ? `最新弃牌：${cardName(card)}` : `弃牌：${cardName(card)}`}
            className={`${isLast ? styles.current : styles.tile} ${isRelated ? styles.related : ''}`}
            data-related-highlight={isRelated || undefined}
            aria-hidden={hidden || undefined}
            data-discard-hidden={hidden || undefined}
            data-discard-slot={i}
            data-player-id={playerId}
            data-table-tile="true"
            data-card-key={cardKey(card)}
            draggable={false}
          />
        );
      })}
    </div>
  );
}
