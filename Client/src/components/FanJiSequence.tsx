import TileFace from './TileFace';
import type { CSSProperties } from 'react';
import { cardEq, cardName } from '@engine/types/card';
import type { GameEffect } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import GoldChickenReveal from './GoldChickenReveal';
import styles from './FanJiSequence.module.css';

// At the game's 2× playback rate, adjacent chickens appear 80ms apart.
export const FAN_JI_STAGGER_MS = 160;
export const fanJiSequenceDuration = (effect: GameEffect) =>
  4000 + Math.max(0, (effect.relatedCards?.length ?? 0) - 1) * FAN_JI_STAGGER_MS;

export default function FanJiSequence({ effect }: { effect: GameEffect }) {
  const chickens = effect.relatedCards ?? [];
  return <div className={styles.row} data-fan-ji-sequence="true">
    <div className={styles.source} data-reveal-role="source">
      <TileFace className={styles.tile} src={tileImage(effect.card)} alt={cardName(effect.card)} />
      <span>翻牌</span>
    </div>
    {chickens.length > 0 && <div className={styles.group}>
      <div className={styles.chickens}>
        {chickens.map((card, index) => {
          const delay = 1400 + index * FAN_JI_STAGGER_MS;
          const gold = effect.goldCards?.some(value => cardEq(value, card));
          return <div className={styles.slot} key={`${card.suit}${card.rank}`} data-reveal-role="chicken"
            style={{ '--delay': `${delay}ms` } as CSSProperties}>
            {gold ? <div className={styles.gold} aria-label={`金鸡：${cardName(card)}`}><GoldChickenReveal card={card} delayMs={delay} /></div>
              : <TileFace className={styles.tile} src={tileImage(card)} alt={cardName(card)} />}
          </div>;
        })}
      </div>
      <span className={styles.label}>翻牌鸡</span>
    </div>}
  </div>;
}
