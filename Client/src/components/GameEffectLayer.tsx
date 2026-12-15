import TileFace from './TileFace';
import MoonEffect from './MoonEffect';
import {useSeatIndex} from './TableSeats';
import FanJiSequence, { fanJiSequenceDuration } from './FanJiSequence';
import { scoreDuration } from './settlementScoreTimeline';
import { useEffect, type CSSProperties } from 'react';
import { cardName } from '@engine/types/card';
import { getFanPaiJi } from '@engine/core/rules';
import type { PlayerId } from '@engine/types/game';
import { tileImage } from '../utils/tileMap';
import type { GameEffect } from '../state/gameReducer';
import { GAME_EFFECT_CONFIG, GAME_EFFECT_PLAYBACK_RATE } from './gameEffectConfig';
import { PATTERN_TITLES } from './settlementEffects';
import styles from './GameEffectLayer.module.css';
import KongEffect from './KongEffect';
import ActionCeremony from './ActionCeremony';
import HuEffect from './HuEffect';
import SpecialHuEffect from './SpecialHuEffect';
import { playKongDuelSound } from './kongDuelSound';
import BigHandEffect, { bigHandDuration } from './BigHandEffect';
import SettlementScoreEffect from './SettlementScoreEffect';
import CatchChickenEffect from './CatchChickenEffect';
import ChickenCeremony from './ChickenCeremony';
import BellHuEffect from './BellHuEffect';
import SuGuaDouEffect from './SuGuaDouEffect';
import GoldChickenReveal from './GoldChickenReveal';
import CinematicEffect, { isCinematicEffect, CINEMATIC_DARKEN_MS, CINEMATIC_RESTORE_MS } from './CinematicEffect';
import cinematicStyles from './CinematicEffect.module.css';

interface GameEffectLayerProps {
  effect: GameEffect;
  selfPlayerId: PlayerId;
  onComplete: (id: number) => void;
}

export { GAME_EFFECT_PLAYBACK_RATE } from './gameEffectConfig';
export function gameEffectPlaybackDuration(baseDuration: number): number {
  return baseDuration / GAME_EFFECT_PLAYBACK_RATE;
}

const PLAYER_NAMES = ['玩家A', '玩家B', '玩家C', '玩家D'] as const;
const POSITIONS = ['bottom', 'right', 'top', 'left'] as const;
function playerName(player: PlayerId, selfPlayerId: PlayerId): string {
  return player === selfPlayerId ? '你' : PLAYER_NAMES[player];
}

function effectDescription(effect: GameEffect, selfPlayerId: PlayerId): string {
  const actor = playerName(effect.player, selfPlayerId);
  const card = cardName(effect.card);
  if (effect.kind === 'responsibility_ji' && effect.sourcePlayer !== undefined) {
    return `${playerName(effect.sourcePlayer, selfPlayerId)} → ${actor} · ${card}`;
  }
  if (effect.sourcePlayer !== undefined) {
    return `${actor} · 来自${playerName(effect.sourcePlayer, selfPlayerId)} · ${card}`;
  }
  return `${actor} · ${card}`;
}

export default function GameEffectLayer({ effect, activeKong, selfPlayerId, onComplete }: Omit<GameEffectLayerProps, 'effect'> & {
  effect?: GameEffect; activeKong?: GameEffect | null;
}) {
  const duel = effect?.kind === 'gang_shang_pao' || effect?.kind === 'qiang_gang' ? effect : undefined;
  const kong = effect?.kind === 'gang' ? effect : activeKong;
  return <>
    {(kong || duel) && <KongEffect kong={kong} duel={duel} selfPlayerId={selfPlayerId} />}
    {effect && <TimedEffect key={effect.id} effect={effect} selfPlayerId={selfPlayerId} onComplete={onComplete} />}
  </>;
}

function TimedEffect({ effect, selfPlayerId, onComplete }: GameEffectLayerProps) {
  const seatIndex = useSeatIndex();
  const copy = GAME_EFFECT_CONFIG[effect.kind];
  const displayCard = effect.kind === 'fan_ji' && !effect.fanJiStage ? effect.relatedCards?.[0] ?? getFanPaiJi(effect.card) : effect.card;
  const specialKind = effect.kind === 'gang_shang_hua' || effect.kind === 'gang_shang_pao' || effect.kind === 'qiang_gang' ? effect.kind : null;
  const bigPattern = effect.kind === 'big_hand' && effect.pattern && effect.pattern !== 'normal' ? effect.pattern : null;
  const ceremonyKind = effect.kind === 'bao_ting' || effect.kind === 'chong_feng_ji' || effect.kind === 'responsibility_ji' || effect.kind === 'su_gua_dou' ? effect.kind : null;
  const baseDuration = effect.fanJiStage === 'sequence' ? fanJiSequenceDuration(effect) : effect.kind.startsWith('score_') && effect.settlement ? scoreDuration(effect) * GAME_EFFECT_PLAYBACK_RATE : bigPattern ? bigHandDuration(bigPattern) : copy.duration;
  const cinematic = isCinematicEffect(effect);
  const duration = gameEffectPlaybackDuration(baseDuration) + (cinematic ? CINEMATIC_DARKEN_MS + CINEMATIC_RESTORE_MS : 0);
  const seats = (effect.kind === 'hu' || bigPattern === 'sha_bao_hu' || effect.kind === 'responsibility_ji') && effect.sourcePlayer !== undefined && effect.sourcePlayer !== effect.player
    ? [effect.player, effect.sourcePlayer] : [effect.player];
  const description = effectDescription(effect, selfPlayerId);

  useEffect(() => {
    if (specialKind === 'gang_shang_pao' || specialKind === 'qiang_gang') {
      return playKongDuelSound(specialKind, GAME_EFFECT_PLAYBACK_RATE);
    }
  }, [effect.id, specialKind]);

  useEffect(() => {
    if (!cinematic && !effect.kind.startsWith('score_')) document.querySelectorAll<HTMLElement>(`[data-effect-id="${effect.id}"]`).forEach(layer => {
      layer.getAnimations({ subtree: true }).forEach(animation => {
        animation.playbackRate = GAME_EFFECT_PLAYBACK_RATE;
      });
    });
    const timer = window.setTimeout(() => onComplete(effect.id), duration);
    return () => window.clearTimeout(timer);
  }, [duration, effect.id, onComplete, cinematic]);

  if (effect.kind === 'sea_draw' || effect.kind === 'sea_discard') return <MoonEffect effect={effect}
    winner={seatIndex(selfPlayerId, effect.player)} source={effect.sourcePlayer === undefined ? undefined : seatIndex(selfPlayerId, effect.sourcePlayer)}
    title={copy.title} description={description} />;

  if (effect.kind === 'gang' || specialKind === 'gang_shang_pao' || specialKind === 'qiang_gang') return null;

  if (effect.kind.startsWith('score_') && effect.settlement) {
    return <SettlementScoreEffect effect={effect} result={effect.settlement} selfPlayerId={selfPlayerId} />;
  }

  if (effect.kind === 'catch_ji') {
    return <CatchChickenEffect effect={effect} />;
  }

  if (cinematic) return <CinematicEffect key={effect.id} effect={effect} baseDuration={baseDuration}
    label={`${bigPattern ? PATTERN_TITLES[bigPattern] : '金鸡'}：${description}`}>
    {effect.fanJiStage === 'sequence' ? <FanJiSequence effect={effect} /> : bigPattern ? <BigHandEffect pattern={bigPattern} card={effect.card}/> :
      <div className={cinematicStyles.gold}><div className={cinematicStyles.goldArt}><GoldChickenReveal card={displayCard}/></div>
        <strong className={cinematicStyles.goldTitle}>金鸡</strong></div>}
  </CinematicEffect>;

  if (effect.fanJiStage === 'sequence') return <div className={`${styles.layer} ${styles.bottom} ${styles.fan_ji}`} data-effect-id={effect.id} role="status" aria-label="翻牌与翻牌鸡"><div className={styles.badge}><FanJiSequence effect={effect} /></div></div>;

  return <>
    {seats.map(player => {
    const source = player !== effect.player;
    const position = POSITIONS[seatIndex(selfPlayerId, player)];
    const points = [[0,1],[1,0],[0,-1],[-1,0]] as const;
    const from = points[seatIndex(selfPlayerId, effect.sourcePlayer ?? effect.player)];
    const to = points[seatIndex(selfPlayerId, effect.player)];
    const length = Math.hypot(to[0]-from[0],to[1]-from[1]) || 1;
    const direction: [number,number] = [(to[0]-from[0])/length,(to[1]-from[1])/length];
    const title = specialKind ? '杠上花'
      : effect.kind === 'big_hand' && effect.pattern && effect.pattern !== 'normal'
      ? PATTERN_TITLES[effect.pattern]
      : effect.kind === 'fan_ji' && effect.fanJiStage === 'flipped' ? '翻牌'
      : effect.kind === 'fan_ji' && effect.isGold ? '金鸡'
      : effect.kind === 'hu' ? (source ? '放炮' : effect.sourcePlayer === undefined ? '自摸' : '点炮胡') : copy.title;
    return (
    <div
      key={player}
      className={`${styles.layer} ${styles[position]} ${styles[effect.kind] ?? ''} ${specialKind ? styles.specialHu : ''} ${ceremonyKind ? styles.ceremonyLayer : ''} ${effect.kind === 'hu' ? (source ? styles.dianpao : effect.sourcePlayer === undefined ? styles.zimo : styles.winDiscard) : ''} ${effect.pattern ? styles[effect.pattern] : ''} ${effect.isGold ? styles.goldJi : ''}`}
      style={{ '--effect-duration': `${baseDuration}ms` } as CSSProperties}
      data-effect-kind={effect.kind}
      data-effect-id={effect.id}
      data-effect-position={position}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={`${title}：${specialKind ? `${playerName(player, selfPlayerId)} · ${cardName(effect.card)}` : description}`}
    >
      <div className={styles.badge}>
        {!specialKind && !bigPattern && !ceremonyKind && effect.kind !== 'hu' && <div className={styles.scene} aria-hidden="true" data-motion={effect.kind}>
          <span className={styles.ground} />
          {effect.kind === 'fan_ji' && effect.isGold ? <GoldChickenReveal key={effect.id} card={displayCard} /> : Array.from({ length: effect.kind === 'peng' ? 3 : 1 }, (_, index) => (
            <TileFace key={index} className={styles.motionTile} src={tileImage(displayCard)}
              alt={cardName(displayCard)} draggable={false}
              style={{ '--tile-index': index } as CSSProperties} />
          ))}
          {effect.kind === 'chong_feng_ji' && <span className={styles.pennant} />}
          {effect.kind === 'responsibility_ji' && <><span className={styles.origin} /><span className={styles.destination} /></>}
          {effect.kind === 'fan_ji' && !effect.isGold && <>
            <span className={styles.flipTrack} data-fan-ji-choreography="tile-turn" />
            {effect.fanJiStage !== 'flipped' && <span className={styles.jiReveal}>鸡</span>}
            {effect.isGold && <><span className={styles.goldHalo} /><span className={styles.goldSeal}>金</span></>}
          </>}
          <span className={styles.landing} />
        </div>}
        {effect.kind === 'hu' && <HuEffect variant={effect.huVariant ?? 'plum'} mode={source ? 'discard' : effect.sourcePlayer === undefined ? 'zimo' : 'receive'} card={effect.card} />}
        {specialKind && <SpecialHuEffect />}
        {ceremonyKind === 'bao_ting' && <ActionCeremony kind={ceremonyKind} card={effect.card} />}
        {ceremonyKind === 'su_gua_dou' && <SuGuaDouEffect card={effect.card} />}
        {ceremonyKind === 'chong_feng_ji' && <ChickenCeremony card={effect.card} mode="charge" />}
        {ceremonyKind === 'responsibility_ji' && <ChickenCeremony card={effect.card} mode={source ? 'escape' : 'receive'} direction={direction} />}
        {(bigPattern === 'bao_ting_hu' || bigPattern === 'sha_bao_hu')
          ? <BellHuEffect key={`${effect.id}-${player}`} steal={bigPattern === 'sha_bao_hu'} source={source} direction={direction} />
          : bigPattern && <BigHandEffect pattern={bigPattern} card={effect.card} />}
        {!specialKind && !bigPattern && !ceremonyKind && effect.kind !== 'hu' && <div className={styles.caption}><strong className={styles.title}>{title}</strong></div>}
      </div>
    </div>
    );
  })} </>;
}
