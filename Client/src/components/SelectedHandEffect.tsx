import { useEffect, useRef } from 'react';
import { HANDS, draw } from './settlementRenderer';
import { GAME_EFFECT_PLAYBACK_RATE } from './gameEffectConfig';
import { CINEMATIC_DARKEN_MS } from './CinematicEffect';

// Approved preview choices are shipped with the game, independent of browser storage.
export const SELECTED_EFFECTS: Record<string, number> = {
  tian_hu: 0, di_hu: 0, qi_dui: 1, qing_qi_dui: 1,
  da_dui_zi: 0, dan_diao: 0, qing_yi_se: 0, long_qi_dui: 0,
  qing_da_dui: 0, qing_dan_diao: 0, qing_long_qi_dui: 0, qing_di_long: 0,
};
export default function SelectedHandEffect({ pattern }: { pattern: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, hand = HANDS.find(h => h.id === pattern);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !hand) return;
    const delay = canvas.closest('[data-cinematic-effect]') ? CINEMATIC_DARKEN_MS : 0;
    const start = performance.now() + delay;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(520 * dpr); canvas.height = Math.round(322.4 * dpr);
    let frame = 0;
    const tick = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      const t = (now - start) / 1000 * GAME_EFFECT_PLAYBACK_RATE;
      if (t >= 0 && t < 5.2) {
        ctx.scale(.52 * dpr, .52 * dpr);
        draw(ctx, t, hand, SELECTED_EFFECTS[pattern]);
      }
      if (t < 5.2) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pattern]);
  // Match the seat artwork footprint; center the larger canvas within it.
  return <div data-selected-effect-stage style={{ position: 'relative', width: 260, height: 192, pointerEvents: 'none' }}>
    <canvas ref={ref} data-selected-effect={pattern} aria-label={HANDS.find(h => h.id === pattern)?.name}
      style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 520, height: 322.4, display: 'block', pointerEvents: 'none' }} />
  </div>;
}
