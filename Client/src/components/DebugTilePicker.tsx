import TileFace from './TileFace';
import { allCards, cardKey, cardName, cardsToCountMap, type Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './DebugTilePicker.module.css';

const TILE_TYPES = allCards().filter((card, index, cards) => (
  cards.findIndex(candidate => cardKey(candidate) === cardKey(card)) === index
));

export default function DebugTilePicker({
  replacedCard,
  wallCards,
  onSelect,
  onClose,
  error,
}: {
  replacedCard: Card;
  wallCards: Card[];
  onSelect: (card: Card) => void;
  onClose: () => void;
  error?: string | null;
}) {
  const counts = cardsToCountMap(wallCards);
  return (
    <div className={styles.overlay} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.panel} role="dialog" aria-modal="true" aria-label="搓牌选牌面板">
        <header>
          <div>
            <small>单机调试 · 牌墙实体交换</small>
            <strong>将{cardName(replacedCard)}替换为</strong>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭搓牌选牌面板">×</button>
        </header>
        <div className={styles.grid}>
          {TILE_TYPES.map(card => {
            const count = counts.get(cardKey(card)) ?? 0;
            return (
              <button
                type="button"
                key={cardKey(card)}
                className={styles.tileChoice}
                disabled={count === 0}
                onClick={() => onSelect(card)}
                aria-label={`${cardName(card)}，牌墙剩余${count}张`}
                title={count > 0 ? `牌墙剩余 ${count} 张` : '牌墙中没有这张牌'}
              >
                <TileFace src={tileImage(card)} alt="" draggable={false} />
                <span>{count}</span>
              </button>
            );
          })}
        </div>
        <footer>
          <span>数字表示牌墙剩余数量；灰色牌不可选择</span>
          {error && <b role="alert">{error}</b>}
        </footer>
      </section>
    </div>
  );
}
