import atlasUrl from '../assets/heaven-earth-v1.png';
import { loadEffectImage } from './effectImage';

export { atlasUrl as heavenEarthAtlasUrl };
export const heavenEarthImage = loadEffectImage(atlasUrl);
const cells = new Map<number, HTMLCanvasElement>();
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;
function art(ctx: CanvasRenderingContext2D, index: number, x: number, y: number, size: number, alpha = 1) {
  if (!heavenEarthImage?.complete || !heavenEarthImage.naturalWidth) return;
  let cell = cells.get(index);
  if (!cell) {
    cell = document.createElement('canvas'); cell.width = cell.height = 384;
    const sw = heavenEarthImage.naturalWidth / 4, sh = heavenEarthImage.naturalHeight / 2;
    cell.getContext('2d')!.drawImage(heavenEarthImage, index % 4 * sw, Math.floor(index / 4) * sh, sw, sh, 0, 0, 384, 384); cells.set(index, cell);
  }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(cell, x - size / 2, y - size / 2, size, size); ctx.restore();
}
const lights = new Map<boolean, HTMLCanvasElement>();
function radiance(ctx: CanvasRenderingContext2D, heaven: boolean, alpha: number) {
  let light = lights.get(heaven);
  if (!light) {
    light = document.createElement('canvas'); light.width = light.height = 512;
    const c = light.getContext('2d')!, g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, heaven ? '#ffe9ae69' : '#8bdfcc59'); g.addColorStop(.45, heaven ? '#e5b35c29' : '#57acb129'); g.addColorStop(1, '#00000000');
    c.fillStyle = g; c.fillRect(0, 0, 512, 512); lights.set(heaven, light);
  }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(light, 245, 5, 510, 510); ctx.restore();
}
function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath(); ctx.moveTo(x, y - size * 2); ctx.lineTo(x + size * .55, y); ctx.lineTo(x, y + size * 2); ctx.lineTo(x - size * .55, y); ctx.closePath(); ctx.fill();
}

/** Distinct architectural and landscape choreography, cached art and bounded particles. */
export function drawHeavenEarth(ctx: CanvasRenderingContext2D, t: number, heaven: boolean, variant: number) {
  const life = 1 - clamp((t - 4.55) / .65), show = ease((t - .25) / 1.25);
  ctx.save(); ctx.globalAlpha = life;
  radiance(ctx, heaven, show * (.85 + Math.sin(t * 2) * .1));
  ctx.save(); ctx.translate(500, 250); ctx.scale(1.18, 1.18); ctx.translate(-500, -250);
  if (heaven) {
    art(ctx, 3, 500, 195, 270, show * .64);
    // Crown rays appear in sequence. Four broad beams descend from the sky.
    ctx.save(); ctx.translate(500, 220); ctx.rotate(t * .035);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI * 2 / 32, pulse = ease((t - .45 - i * .014) / .7);
      ctx.strokeStyle = '#f4d899'; ctx.globalAlpha = life * pulse * (i % 4 ? .22 : .48); ctx.lineWidth = i % 4 ? .8 : 1.6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); ctx.lineTo(Math.cos(a) * (i % 4 ? 172 : 197), Math.sin(a) * (i % 4 ? 172 : 197)); ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= show * .075; ctx.fillStyle = '#ffedb6';
    for (let i = 0; i < 4; i++) { const x = 400 + i * 65; ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x + 12, 20); ctx.lineTo(x + 45, 340); ctx.lineTo(x - 30, 340); ctx.fill(); } ctx.restore();
    if (variant === 0) {
      // The building descends and settles as clouds open on both sides.
      art(ctx, 0, 500, 252 - (1 - show) * 60, 315, show);

    } else {
      // A layered palace rises out of the cloud terrace; the rear sun appears first.
      const palace = ease((t - .7) / 1.15);
      art(ctx, 1, 500, 260 + (1 - palace) * 65, 335, palace);

    }
    // Staggered lifetimes hide wrapping; every cloud has its own speed and path.
    for (let i = 0; i < 9; i++) {
      const p = (t * (.12 + (i % 3) * .025) + i * .381) % 1;
      const direction = i % 2 ? 1 : -1;
      const opacity = Math.sin(Math.PI * p) ** .7;
      art(ctx, 2, 500 + direction * (p - .5) * 430,
        315 + (i % 3) * 17 + Math.sin(t * .9 + i) * 5,
        100 + (i % 3) * 28, show * opacity * .8);
    }
    for (let i = 0; i < 22; i++) {
      const p = (t * .18 + i / 22) % 1, x = 500 + Math.sin(i * 2.4) * 190;
      ctx.save(); ctx.globalAlpha *= show * Math.sin(p * Math.PI) * .8; ctx.fillStyle = i % 3 ? '#ffe7b1' : '#fff9e9'; star(ctx, x, 95 + p * 265, i % 4 ? 1.1 : 2.5); ctx.restore();
    }
  } else {
    art(ctx, 3, 560, 167, 165, show * .48);
    if (variant === 0) {
      // Distant peaks reveal first, foreground follows; no rubbery mountain movement.
      const near = ease((t - .8) / 1);
      art(ctx, 4, 500, 235 + (1 - show) * 70, 330, show);
      art(ctx, 6, 500, 305 + (1 - near) * 45, 300, near);
    } else {
      art(ctx, 5, 500, 255 + (1 - show) * 45, 350, show);
    }
    // Overlapping wave fronts travel toward the viewer and dissolve at the shore.
    for (let i = 0; i < 3; i++) {
      const phase = (t * .38 + i / 3) % 1;
      art(ctx, 7, 500 + Math.sin(t * .8 + i * 2) * 12,
        322 + phase * 48, 250 + phase * 85,
        show * Math.sin(phase * Math.PI) * .65);
    }
    // Three streams follow different routes and converge into one sea.
    const routes = [[-100,-15,-70,60,-25,65], [0,-60,40,15,10,80], [100,0,65,45,20,78]];
    for (let i = 0; i < routes.length; i++) {
      const [x0,y0,x1,y1,x2,y2] = routes[i];
      ctx.save(); ctx.translate(500, 245); ctx.globalAlpha *= show * .9;
      ctx.strokeStyle = '#fff1c3'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.setLineDash([15, 26]); ctx.lineDashOffset = -t * (60 + i * 12);
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.quadraticCurveTo(x1,y1,x2,y2); ctx.stroke(); ctx.restore();
    }
    for (let i = 0; i < 3; i++) {
      const p = (t * .25 + i / 3) % 1;
      ctx.save(); ctx.globalAlpha *= show * (1 - p) * .55; ctx.strokeStyle = i % 2 ? '#91dfdf' : '#ffe0a0'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(500,365,60 + p * 150,7 + p * 19,0,0,Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (let i = 0; i < 22; i++) {
      const p = (t * .22 + i / 22) % 1;
      ctx.save(); ctx.globalAlpha *= show * Math.sin(p * Math.PI) * .8; ctx.fillStyle = i % 3 ? '#b9f4e1' : '#ffe3a2';
      star(ctx,500 + Math.sin(i * 2.4) * (170 - p * 30),365 - p * 245,i % 4 ? 1 : 2.2); ctx.restore();
    }
  }
  ctx.restore();
  ctx.globalAlpha = life * ease((t - 1.65) / .6); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '500 54px STKaiti, KaiTi, "Songti SC", serif'; ctx.fillStyle = heaven ? '#fff0c5' : '#d0f1dc'; ctx.fillText(heaven ? '天胡' : '地胡',500,446);
  ctx.restore();
}
