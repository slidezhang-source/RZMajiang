import { drawSubjectAnimation } from './subjectAnimation';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const isCelebrated = (id: string) => ['long_qi_dui', 'qing_da_dui', 'qing_dan_diao', 'qing_qi_dui', 'qing_long_qi_dui', 'qing_di_long'].includes(id);
const sprites = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

/** Decode, resize and recolor once, rather than filtering the large atlas every frame. */
export function cachedSprite(image: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, filter = 'none') {
  let entries = sprites.get(image);
  if (!entries) { entries = new Map(); sprites.set(image, entries); }
  const key = `${sx},${sy},${sw},${sh},${filter}`;
  let sprite = entries.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = 384; sprite.height = 384;
    const ctx = sprite.getContext('2d')!; ctx.filter = filter;
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, 384, 384);
    entries.set(key, sprite);
  }
  return sprite;
}

/** Static fallback while the dedicated animation art loads. */
export function drawMovingSprite(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, w: number, h: number, t: number, id: string, variant = 0) {
  if (isCelebrated(id) && drawSubjectAnimation(ctx, w, t, id, variant)) return;
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
}

/** Different secondary accents for each hand, capped at 12 unblurred marks. */
export function drawCelebration(ctx: CanvasRenderingContext2D, t: number, kind: number | string, front: boolean) {
  if (!front) return;
  const id = typeof kind === 'string' ? kind : kind === 4 ? 'qing_qi_dui' : '';
  const opacity = clamp((t - .8) / .8) * (1 - clamp((t - 4.55) / .65));
  if (!opacity) return;
  ctx.save(); ctx.translate(500, 250); ctx.shadowBlur = 0;
  const colors = id === 'long_qi_dui' ? ['#ffd891', '#ffab9b', '#ffeccb'] : ['#9ff2d9', '#addcff', '#d8bbff'];
  for (let i = 0; i < 12; i++) {
    const phase = (t * .35 + i / 12) % 1;
    let x: number, y: number;
    if (id === 'qing_da_dui') { x = (i % 2 ? 1 : -1) * (55 + phase * 80); y = 25 + Math.sin(phase * Math.PI) * 50; }
    else if (id === 'qing_dan_diao') { const a = t * 2.7 + i * .07; x = Math.sin(a) * 70; y = 105 + Math.cos(a) * 15 + i * 2; }
    else if (id === 'qing_qi_dui') { const a = i / 12 * Math.PI * 2; x = Math.cos(a) * (60 + phase * 90); y = 70 + Math.sin(a) * 25 - phase * 70; }
    else if (id === 'qing_di_long') { x = Math.sin(i * 2.4 + phase * 3) * 105; y = 125 - phase * 250; }
    else { const a = t * (id === 'long_qi_dui' ? 1.5 : -.9) + i * .16; x = Math.cos(a) * 145; y = Math.sin(a) * 100; }
    ctx.globalAlpha = opacity * Math.sin(phase * Math.PI) * .65; ctx.fillStyle = colors[i % 3];
    ctx.beginPath(); ctx.ellipse(x, y, i % 3 ? 1.5 : 2.5, i % 3 ? 1.5 : 4, .5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
