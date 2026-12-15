import TileFace from './TileFace';
import type { CSSProperties } from 'react';
import { cardEq, cardKey, cardName } from '@engine/types/card';
import type { GangEntry } from '@engine/types/game';
import type { Card } from '@engine/types/card';
import { tileImage, tileBack } from '../utils/tileMap';
import { SEAT_TILE_ROTATION } from '../utils/seatTileRotation';
import type { PlayerId } from '@engine/types/game';
import KongSourceArrow from './KongSourceArrow';
import { buildPlayerMeldGroups } from './playerMeldGroups';
import styles from './PlayerMeldArea.module.css';

interface Props {
  selfPlayerId?: PlayerId;
  pengCards: Card[];
  gangEntries: GangEntry[];
  highlightCard?: Card | null;
}

const GANG_NAMES = {
  ming: '明杠',
  an: '暗杠',
  bu: '补杠',
} as const;

const PLAYER_NAMES = ['玩家A', '玩家B', '玩家C', '玩家D'];

export default function PlayerMeldArea({ pengCards, gangEntries, highlightCard = null, selfPlayerId = 0 }: Props) {
  const groups = buildPlayerMeldGroups(pengCards, gangEntries);
  if (groups.length === 0) return null;
  const rotation = SEAT_TILE_ROTATION.self;

  return (
    <section className={styles.area} style={{ '--seat-tile-rotation': `${rotation}deg` } as CSSProperties} aria-label="我的碰杠区" data-card-zone="meld">
      <div className={styles.groups}>
        {groups.map((group, groupIndex) => {
          const actionName = group.kind === 'peng'
            ? '碰牌'
            : group.gangType === 'ming' && group.fromPlayer !== undefined
              ? `明杠（来自${PLAYER_NAMES[group.fromPlayer]}）`
              : GANG_NAMES[group.gangType];
          return (
            <div
              key={`${group.kind}-${groupIndex}`}
              className={styles.group}
              aria-label={`${actionName}：${cardName(group.cards[0])}`}
              data-chicken-group="meld"
            >
              {group.cards.map((card, cardIndex) => {
                const hidden = group.kind === 'gang' && group.gangType === 'an' && cardIndex > 0;
                const isRelated = !hidden && Boolean(highlightCard && cardEq(card, highlightCard));
                return (
                  <span key={cardIndex} className={styles.tileSlot}>
                  <TileFace
                    src={hidden ? tileBack() : tileImage(card)}
                    alt={hidden ? '暗杠牌背' : `${actionName}：${cardName(card)}`}
                    className={`${styles.tile} ${isRelated ? styles.related : ''}`}
                    data-back-rotation={hidden ? rotation : undefined}
                    data-seat-rotation={hidden ? undefined : rotation}
                    data-related-highlight={isRelated || undefined}
                    data-table-tile={!hidden ? 'true' : undefined}
                    data-card-key={!hidden ? cardKey(card) : undefined}
                    draggable={false}
                  />
                  {group.kind === 'gang' && group.gangType === 'ming' && cardIndex === 1 && group.fromPlayer !== undefined &&
                    <KongSourceArrow player={selfPlayerId} source={group.fromPlayer} selfPlayerId={selfPlayerId} />}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
