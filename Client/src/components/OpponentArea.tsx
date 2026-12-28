import TileFace from './TileFace';
import type { CSSProperties } from 'react';
import { cardEq, cardKey, cardName, type Card } from '@engine/types/card';
import { tileImage, tileBack } from '../utils/tileMap';
import { SEAT_TILE_ROTATION } from '../utils/seatTileRotation';
import type { PlayerView } from '../state/gameReducer';
import { buildPlayerMeldGroups } from './playerMeldGroups';
import styles from './OpponentArea.module.css';
import KongSourceArrow from './KongSourceArrow';
import type { PlayerId } from '@engine/types/game';

const PLAYER_NAMES = ['你', '玩家B', '玩家C', '玩家D'];

interface Props {
  selfPlayerId?: PlayerId;
  player: PlayerView;
  position: 'top' | 'left' | 'right';
  highlightCard?: Card | null;
  revealHand?: boolean;
  animateDeal?: boolean;
}

export default function OpponentArea({ player, position, highlightCard = null, revealHand = false, animateDeal = false, selfPlayerId = 0 }: Props) {
  const visibleHand = revealHand ? player.hand : null;
  const meldGroups = buildPlayerMeldGroups(player.pengCards, player.gangEntries);
  const rotation = SEAT_TILE_ROTATION[position];
  return (
    <div className={`${styles.opponent} ${styles[position]}`} style={{ '--seat-tile-rotation': `${rotation}deg` } as CSSProperties} data-player-id={player.id}>
      <span className={`${styles.name} ${player.isBaoTing ? styles.declaredName : ''}`}>
        {player.name}
        {player.isBaoTing && <span className={styles.baoTingBadge} role="status" aria-label={`${player.name}已报听`}>{player.shiSanLan ? '十三烂' : '报听'}</span>}
      </span>
      <div className={styles.rack}>
        <div className={styles.handBacks} style={{ '--seat-rows': Math.min(8, visibleHand?.length ?? player.handCount) } as CSSProperties} data-zone="hand" data-card-zone="hand" data-chicken-group="hand">
          {visibleHand
            ? visibleHand.map((card, i) => (
              <span key={i} className={styles.handTileSlot} data-dealing-tile={animateDeal || undefined}>
                <TileFace
                  src={tileImage(card)}
                  alt={`${player.name}手牌：${cardName(card)}`}
                  className={styles.revealedTile}
                  data-seat-rotation={rotation}
                  data-table-tile="true"
                  data-card-key={cardKey(card)}
                  draggable={false}
                />
              </span>
              ))
            : Array.from({ length: player.handCount }).map((_, i) => (
              <span key={i} className={styles.handTileSlot} data-dealing-tile={animateDeal || undefined}>
                <TileFace src={tileBack()} alt="手牌背面" className={styles.backTile} data-back-rotation={rotation} draggable={false} />
              </span>
              ))}
        </div>
        <div className={styles.melds} style={{ '--seat-rows': Math.min(8, meldGroups.reduce((count, group) => count + group.cards.length, 0)) } as CSSProperties} data-zone="meld" data-card-zone="meld" aria-label={`${player.name}碰杠区`}>
          {meldGroups.map((group, groupIndex) => {
            const actionName = group.kind === 'peng'
              ? '碰'
              : group.gangType === 'ming' && group.fromPlayer !== undefined
                ? `明杠（来自${PLAYER_NAMES[group.fromPlayer]}）`
                : group.gangType === 'an' ? '暗杠' : group.gangType === 'bu' ? '补杠' : '明杠';
            return (
              <span key={`${group.kind}-${groupIndex}`} className={styles.gangGroup} aria-label={`${actionName}：${cardName(group.cards[0])}`} data-chicken-group="meld">
                {group.cards.map((c, cardIndex) => {
                  const hidden = group.kind === 'gang' && group.gangType === 'an' && cardIndex > 0;
                  const isRelated = !hidden && Boolean(highlightCard && cardEq(c, highlightCard));
                  return (
                    <span key={cardIndex} className={styles.meldTileSlot}>
                      <TileFace
                        src={hidden ? tileBack() : tileImage(c)}
                        alt={hidden ? '暗杠牌背' : `${actionName}：${cardName(c)}`}
                        className={`${styles.meldTile} ${isRelated ? styles.related : ''}`}
                        title={`${actionName}：${cardName(c)}`}
                        data-back-rotation={hidden ? rotation : undefined}
                        data-seat-rotation={hidden ? undefined : rotation}
                        data-related-highlight={isRelated || undefined}
                        data-table-tile={!hidden ? 'true' : undefined}
                        data-card-key={!hidden ? cardKey(c) : undefined}
                        draggable={false}
                      />
                      {group.kind === 'gang' && group.gangType === 'ming' && cardIndex === 1 && group.fromPlayer !== undefined &&
                        <KongSourceArrow player={player.id} source={group.fromPlayer} selfPlayerId={selfPlayerId} />}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
