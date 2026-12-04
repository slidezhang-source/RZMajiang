import TileFace from './TileFace';
import type { Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './GoldChickenTile.module.css';

export default function GoldChickenTile({
  card,
  alt,
  title,
  className = '',
  jiStatus,
  isChongFengJi = false,
  settlement = false,
}: {
  card: Card;
  alt: string;
  title?: string;
  className?: string;
  jiStatus?: string | null;
  isChongFengJi?: boolean;
  settlement?: boolean;
}) {
  return (
    <span
      className={`${styles.tile} ${settlement ? styles.settlement : ''} ${className}`}
      title={title}
      data-gold-chicken-material="true"
      data-ji={jiStatus ? true : undefined}
      data-ji-status={jiStatus ?? undefined}
      data-chong-feng-ji={isChongFengJi && Boolean(jiStatus) || undefined}
    >
      <span className={styles.lacquer} aria-hidden="true" />
      <TileFace className={styles.gilded} src={tileImage(card)} alt={alt} draggable={false} />
      <span className={styles.seal} aria-hidden="true">金</span>
      <span className={styles.shine} aria-hidden="true" />
      {settlement && <span className={styles.dust} aria-hidden="true"><i /><i /><i /></span>}
    </span>
  );
}
