import objectsUrl from '../assets/motion-parts-v2.png';
import lotusUrl from '../assets/motion-lotus-v2.png';
import dragonUrl from '../assets/motion-dragon-v2.png';
import pearlDragonUrl from '../assets/motion-pearl-dragon-v3.png';
import { loadEffectImage } from './effectImage';

const objects = loadEffectImage(objectsUrl), lotus = loadEffectImage(lotusUrl), dragon = loadEffectImage(dragonUrl);
const pearlDragon = loadEffectImage(pearlDragonUrl);
export const subjectImages = [objects, lotus, dragon, pearlDragon];
const cache = new Map<string, HTMLCanvasElement>();
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function cell(image: HTMLImageElement | null, index: number, tint: string) {
  if (!image?.complete || !image.naturalWidth) return null;
  const key = `${image.src}:${index}:${tint}`;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 320;
    const ctx = canvas.getContext('2d')!; ctx.filter = tint;
    const sw = image.naturalWidth / 4, sh = image.naturalHeight / (image === pearlDragon ? 4 : 2);
    ctx.drawImage(image, index % 4 * sw, Math.floor(index / 4) * sh, sw, sh, 0, 0, 320, 320);
    cache.set(key, canvas);
  }
  return canvas;
}
function part(ctx: CanvasRenderingContext2D, index: number, x: number, y: number, size: number, angle = 0, topPivot = false, tint = 'none') {
  const sprite = cell(objects, index, tint); if (!sprite) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.drawImage(sprite, -size / 2, topPivot ? -size * .15 : -size / 2, size, size); ctx.restore();
}

/** Authored poses are blended in a small cached buffer; no live mask or mesh warping. */
const blends = new Map<string, HTMLCanvasElement>();
function poses(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, offset: number, count: number, progress: number, size: number, tint: string) {
  if (!image) return;
  const position = clamp(progress) * (count - 1), a = Math.floor(position), b = Math.min(count - 1, a + 1);
  const mix = Math.round((position - a) * 6) / 6;
  const first = cell(image, offset + a, tint), second = cell(image, offset + b, tint);
  if (!first || !second) return;
  const key = `${image.src}:${offset + a}:${offset + b}:${mix}:${tint}`;
  let frame = blends.get(key);
  if (!frame) {
    frame = document.createElement('canvas'); frame.width = 320; frame.height = 320;
    const render = frame.getContext('2d')!;
    render.globalAlpha = 1 - mix; render.drawImage(first, 0, 0);
    render.globalCompositeOperation = 'lighter'; render.globalAlpha = mix; render.drawImage(second, 0, 0);
    if (blends.size >= 96) blends.delete(blends.keys().next().value!);
    blends.set(key, frame);
  }
  ctx.drawImage(frame, -size / 2, -size / 2, size, size);
}

// Dedicated sixteen-pose performance. Continuous interpolation avoids the old
// six-step quantization, and the timeline plays forward rather than reversing anatomy.
const pearlGlows = new Map<boolean, HTMLCanvasElement>();
function pearlGlow(jade: boolean) {
  let glow = pearlGlows.get(jade);
  if (!glow) {
    glow = document.createElement('canvas'); glow.width = glow.height = 192;
    const g = glow.getContext('2d')!, gradient = g.createRadialGradient(96, 96, 10, 96, 96, 96);
    gradient.addColorStop(0, jade ? '#d6fff0bc' : '#fff2cdbc');
    gradient.addColorStop(.38, jade ? '#88f2d66b' : '#ffd18f6b');
    gradient.addColorStop(1, '#ffffff00'); g.fillStyle = gradient; g.fillRect(0, 0, 192, 192);
    pearlGlows.set(jade, glow);
  }
  return glow;
}
function drawPearlLight(ctx: CanvasRenderingContext2D, t: number, jade: boolean, front: boolean) {
  const awake = clamp((t - .55) / .8);
  const response = Math.exp(-((t - 2.45) ** 2) / .16);
  const pulse = .8 + .12 * Math.sin(t * 3.4) + response * .25;
  ctx.save(); ctx.translate(-16, 18); ctx.globalCompositeOperation = 'screen';
  if (!front) {
    const size = 130 * pulse; ctx.globalAlpha *= awake * .72;
    ctx.drawImage(pearlGlow(jade), -size / 2, -size / 2, size, size);
  } else {
    // Specular sweep stays inside the pearl; no moving rectangular overlay.
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.clip();
    ctx.rotate(-.5); const sweep = ((t * .48) % 1) * 100 - 50;
    const light = ctx.createLinearGradient(sweep - 16, 0, sweep + 16, 0);
    light.addColorStop(0, '#ffffff00'); light.addColorStop(.5, '#fff8df9a'); light.addColorStop(1, '#ffffff00');
    ctx.globalAlpha *= awake * .62; ctx.fillStyle = light; ctx.fillRect(-35, -35, 70, 70); ctx.restore();
    ctx.strokeStyle = jade ? '#b5ffed' : '#ffe2a1'; ctx.lineWidth = 1;
    ctx.globalAlpha *= awake * .7;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.ellipse(0, 0, 41 + i * 6, 17 + i * 4, -.45 + i * .85, t * (i ? -.9 : 1.2), t * (i ? -.9 : 1.2) + 1.7); ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = t * .95 + i * Math.PI * 2 / 7, r = 40 + i % 2 * 8;
      const x = Math.cos(a) * r, y = Math.sin(a) * r * .7;
      const s = 1.2 + Math.max(0, Math.sin(t * 3 + i)) * 2;
      ctx.fillStyle = i % 3 === 0 ? '#ffe9af' : jade ? '#c4faff' : '#ffd8f2';
      ctx.beginPath(); ctx.moveTo(x, y - s * 1.7); ctx.lineTo(x + s * .6, y); ctx.lineTo(x, y + s * 1.7); ctx.lineTo(x - s * .6, y); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
let pearlFrame: HTMLCanvasElement | undefined;
function drawPearlDragon(ctx: CanvasRenderingContext2D, t: number, id: string) {
  const phase = clamp((t - .5) / 3.8);
  const position = (phase * phase * (3 - 2 * phase)) * 15;
  const a = Math.floor(position), b = Math.min(15, a + 1), mix = position - a;
  const jade = id !== 'long_qi_dui';
  const tint = jade ? 'none' : 'hue-rotate(285deg) saturate(.9)';
  const first = cell(pearlDragon, a, tint), second = cell(pearlDragon, b, tint);
  if (!first || !second) return;
  pearlFrame ??= document.createElement('canvas');
  if (pearlFrame.width !== 320) { pearlFrame.width = 320; pearlFrame.height = 320; }
  const frame = pearlFrame.getContext('2d')!;
  frame.clearRect(0, 0, 320, 320); frame.globalCompositeOperation = 'source-over';
  frame.globalAlpha = 1 - mix; frame.drawImage(first, 0, 0);
  frame.globalCompositeOperation = 'lighter'; frame.globalAlpha = mix; frame.drawImage(second, 0, 0);
  drawPearlLight(ctx, t, jade, false);
  ctx.drawImage(pearlFrame, -156, -156, 312, 312);
  drawPearlLight(ctx, t, jade, true);
}

/** Every motif has its own mechanism; rigid objects never bend or ripple. */
export function drawSubjectAnimation(ctx: CanvasRenderingContext2D, w: number, t: number, id: string, variant: number): boolean {
  if (!subjectImages.every(image => image?.complete && image.naturalWidth)) return false;
  ctx.save(); ctx.scale(w / 292.5, w / 292.5);
  if (['long_qi_dui', 'qing_long_qi_dui', 'qing_di_long'].includes(id) && variant === 0) {
    if (id === 'qing_di_long') ctx.translate(0, 24 * (1 - clamp((t - .3) / 1.6)));
    drawPearlDragon(ctx, t, id);
  } else if (id === 'qing_da_dui') {
    const contact = Math.max(0, Math.sin((t - .65) * 2.6));
    const distance = 55 - contact * 18;
    ctx.strokeStyle = '#e9d89a'; ctx.lineWidth = 1.2;
    if (variant === 0) {
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, -87); ctx.quadraticCurveTo(side * 30, -65, side * distance, -28); ctx.stroke();
        part(ctx, 2, side * distance, 45, 95, side * Math.sin(t * 3.1 - .5) * .22, true);
        part(ctx, 0, side * distance, -3, 158, side * (1 - contact) * .16);
      }
      part(ctx, 6, 0, -89, 66);
    } else {
      // A tied knot stays firm; the two free silk tassels lag with different phases.
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 30, 18); ctx.quadraticCurveTo(side * 42, 24, side * 45, 40); ctx.stroke();
      }
      part(ctx, 2, -45, 40, 108, Math.sin(t * 2.9) * .23, true);
      part(ctx, 2, 45, 40, 108, Math.sin(t * 2.9 - .8) * .19, true);
      part(ctx, 1, 0, -22, 208);
    }
  } else if (id === 'qing_dan_diao') {
    if (variant === 0) {
      part(ctx, 3, -15, -4, 285);
      // Separate tile rotates rigidly about the end of the moon, on a real string.
      ctx.save(); ctx.translate(57, -92); ctx.rotate(Math.sin(t * 2.5) * .34);
      ctx.strokeStyle = '#f0d49a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 55); ctx.stroke();
      part(ctx, 4, 0, 83, 104); ctx.restore();
    } else {
      const lift = Math.abs(Math.sin((t - .4) * 1.7));
      part(ctx, 5, 0, 79, 230, Math.sin(t * .9) * .07);
      part(ctx, 4, 0, -13 - lift * 20, 178, Math.sin(t * 1.7) * .045);
    }
  } else if (id === 'qing_qi_dui') {
    // Bloom once in layers, then a small natural closing/reopening of the outer petals.
    const opening = clamp((t - .5) / 1.65);
    const progress = t < 2.15 ? opening : .9 + .1 * Math.cos((t - 2.15) * 2);
    poses(ctx, lotus, 0, 8, progress, 292.5, 'none');
  } else if (id === 'long_qi_dui' || id === 'qing_long_qi_dui' || id === 'qing_di_long') {
    const gold = id === 'long_qi_dui', earth = id === 'qing_di_long';
    // Nodding head, delayed mane and curling tail are drawn poses, not a displaced image.
    const speed = gold ? 2.2 : earth ? 1.35 : 1.7;
    const progress = (1 - Math.cos(Math.max(0, t - .6) * speed)) / 2;
    if (earth) ctx.translate(0, 24 * (1 - clamp((t - .3) / 1.6)));
    poses(ctx, dragon, variant * 4, 4, progress, 312, gold ? 'hue-rotate(285deg) saturate(.9)' : 'none');
  } else { ctx.restore(); return false; }
  ctx.restore(); return true;
}
