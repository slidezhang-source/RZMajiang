import TileFace from './TileFace';
import type { CSSProperties } from 'react';
import { cardName } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import type { GameEffect } from '../state/gameReducer';
import { tileBack, tileImage } from '../utils/tileMap';
import { useSeatIndex } from './TableSeats';
import { GAME_EFFECT_CONFIG, GAME_EFFECT_PLAYBACK_RATE } from './gameEffectConfig';
import KongDuelArt from './KongDuelArt';
import styles from './KongEffect.module.css';

const KONG_TITLES = { ming: '明杠', an: '暗杠', bu: '补杠' };
const anchors = [
  ['50%', '67%'], ['81%', '51%'], ['50%', '27%'], ['19%', '51%'],
];

export default function KongEffect({ kong, duel, selfPlayerId }: {
  kong?: GameEffect | null; duel?: GameEffect; selfPlayerId: PlayerId;
}) {
  const seat = useSeatIndex();
  const robbed = duel?.kind === 'qiang_gang';
  const action = duel ?? kong;
  const actor = duel?.sourcePlayer ?? kong?.player;
  if (!action || actor === undefined) return null;
  const base = robbed ? duel : kong;
  const kind = robbed ? 'bu' : kong?.gangType ?? 'ming';
  const origin = !robbed && kind === 'ming' ? kong?.sourcePlayer ?? actor : actor;
  const [x, y] = anchors[seat(selfPlayerId, actor)];
  const [fromX, fromY] = anchors[seat(selfPlayerId, origin)];
  const [winX, winY] = anchors[seat(selfPlayerId, duel?.player ?? actor)];
  const title = duel ? (robbed ? '抢杠胡' : '杠上炮') : KONG_TITLES[kind];
  const vars = { '--x': x, '--y': y, '--from-x': fromX, '--from-y': fromY,
    '--win-x': winX, '--win-y': winY,
    '--duel-duration': duel && `${GAME_EFFECT_CONFIG[duel.kind].duration / GAME_EFFECT_PLAYBACK_RATE}ms` } as CSSProperties;

  return <div className={styles.layer} style={vars} role="status" aria-live="polite"
    aria-label={`${title}：玩家${'ABCD'[action.player]} · ${cardName(action.card)}`} data-kong-type={kind}
    data-kong-phase={duel?.kind ?? 'stack'}>
    {base && <div key={`stack-${base.id}`} className={duel ? styles.recede : undefined}>
      <div className={styles.base}>
        {[0, 1, 2].map(i => <TileFace key={i} className={styles.tile}
          src={kind === 'an' ? tileBack() : tileImage(base.card)}
          alt={kind === 'an' ? '暗杠牌背' : cardName(base.card)} draggable={false} />)}
      </div>
      {!robbed && <TileFace data-kong-cap className={`${styles.cap} ${styles.tile}`}
        src={tileImage(base.card)} alt={cardName(base.card)} draggable={false} />}
      <strong className={styles.stackTitle}>{KONG_TITLES[kind]}</strong>
    </div>}
    {duel && <div key={duel.id} className={styles.sequence}>
      <div className={styles.art}><KongDuelArt kind={robbed ? 'qiang_gang' : 'gang_shang_pao'}/></div>
      <TileFace className={`${styles.tile} ${styles.transfer} ${robbed ? styles.intercept : ''}`}
        src={tileImage(duel.card)} alt={cardName(duel.card)} draggable={false} />
      <strong className={styles.winTitle}>{title}</strong>
    </div>}
  </div>;
}
