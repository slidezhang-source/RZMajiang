import { cachedSprite, drawMovingSprite } from './celebrationMotion';
import lotusAtlasUrl from '../assets/lotus-settlement-atlas-v4.png';

// One atlas holds the natural lotus (left) and the celadon lotus (right).
// Both are 2D painted compositions with restrained lotus-leaf accents.
const atlas = typeof Image === 'undefined' ? null : new Image();
if (atlas) atlas.src = lotusAtlasUrl;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => 1 - (1 - clamp(value)) ** 3;

export function drawIllustratedLotus(
  ctx: CanvasRenderingContext2D,
  time: number,
  clear: boolean,
  style: 'ink' | 'jade' | 'gold',
  opacity: number,
) {
  if (!atlas?.complete || !atlas.naturalWidth) return;

  const appear = ease((time - .45) / 1.15);
  if (appear <= 0) return;
  const cellWidth = atlas.naturalWidth / 2;
  const aspect = cellWidth / atlas.naturalHeight;
  // Optical correction: the broad lotus fills more of its cell than the slender motifs.
  const size = 292.5 * .84;
  const width = aspect >= 1 ? size : size * aspect;
  const height = aspect >= 1 ? size / aspect : size;
  const settle = .85 + appear * .15;
  const breath = clear ? 1 : 1 + Math.sin(Math.max(0, time - 1.8) * 1.8) * .006 * appear;

  ctx.save();
  ctx.globalAlpha = opacity * appear;
  ctx.translate(500, 245 + (1 - appear) * 16);
  ctx.rotate(clear ? 0 : (1 - appear) * -.025);
  ctx.scale(settle * breath, settle * breath);
  const sprite = cachedSprite(atlas, clear ? cellWidth : 0, 0, cellWidth, atlas.naturalHeight, style === 'ink' ? 'saturate(.78)' : 'none');
  drawMovingSprite(ctx, sprite, width, height, time, clear ? 'qing_qi_dui' : 'qi_dui');
  ctx.restore();
}
