import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameEffect } from '../state/gameReducer';
import { GAME_EFFECT_PLAYBACK_RATE } from './gameEffectConfig';
import styles from './CinematicEffect.module.css';

export const CINEMATIC_DARKEN_MS = 600;
export const CINEMATIC_RESTORE_MS = 1400;
const PATTERNS = new Set(['long_qi_dui', 'di_long', 'qing_da_dui', 'qing_qi_dui', 'qing_long_qi_dui', 'qing_di_long', 'qing_dan_diao', 'tian_hu', 'di_hu']);
const useClientLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;
export function isCinematicEffect(effect: GameEffect): boolean {
  return (effect.kind === 'big_hand' && PATTERNS.has(effect.pattern ?? '')) || (effect.kind === 'fan_ji' && effect.isGold === true);
}

export default function CinematicEffect({effect, baseDuration, label, children}: {
  effect: GameEffect; baseDuration: number; label: string; children: ReactNode;
}) {
  const art = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState('darken');
  useClientLayoutEffect(() => {
    // Delay every independent artwork animation, preserving its own choreography.
    const animations = art.current?.getAnimations({subtree:true}) ?? [];
    const originalTimings = animations.map(animation => animation.effect?.getTiming());
    for (const animation of animations) {
      if (animation.effect) {
        const timing = animation.effect.getTiming();
        animation.effect.updateTiming({delay: (timing.delay ?? 0) + CINEMATIC_DARKEN_MS * GAME_EFFECT_PLAYBACK_RATE});
      }
      animation.playbackRate = GAME_EFFECT_PLAYBACK_RATE;
    }
    return () => animations.forEach((animation, index) => {
      animation.effect?.updateTiming({delay: originalTimings[index]?.delay ?? 0});
    });
  }, []);
  useEffect(() => {
    const start = window.setTimeout(() => setPhase('play'), CINEMATIC_DARKEN_MS);
    const end = window.setTimeout(() => setPhase('restore'), CINEMATIC_DARKEN_MS + baseDuration / GAME_EFFECT_PLAYBACK_RATE);
    return () => { window.clearTimeout(start); window.clearTimeout(end); };
  }, [baseDuration]);
  const content = <div className={styles.cinema} data-cinematic-effect={effect.kind} data-cinematic-phase={phase}
    data-effect-id={effect.id} data-effect-position="center" role="status" aria-label={label}
    style={{'--effect-duration':`${baseDuration}ms`, '--darken':`${CINEMATIC_DARKEN_MS}ms`, '--restore':`${CINEMATIC_RESTORE_MS}ms`} as CSSProperties}>
    <div className={`${styles.blackout} ${phase === 'restore' ? styles.restore : ''}`}/>
    <div className={`${styles.center} ${phase !== 'play' ? styles.hidden : ''}`}>
      <div className={effect.kind === 'fan_ji' ? styles.goldJiScale : styles.bigScale}>
        <div ref={art}>{children}</div>
      </div>
    </div>
  </div>;
  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}
