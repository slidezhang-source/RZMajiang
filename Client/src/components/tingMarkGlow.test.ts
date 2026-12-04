import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('./PlayerHand.module.css', import.meta.url), 'utf8');
const marker = css.match(/\.tingMark\s*\{([^}]*)}/)?.[1] ?? '';

it('根据牌宽计算箭头尺寸和距牌顶的偏移', () => {
  expect(marker).toMatch(/--ting-mark-size:\s*min\(\s*24px,[^;]*-\s*6px/);
  const best = css.match(/\.tingMark\[data-best="true"\]\s*\{([^}]*)}/)?.[1] ?? '';
  expect(best).toContain('width: calc(var(--ting-mark-size) * 1.15)');
  expect(best).toContain('height: calc(var(--ting-mark-size) * 1.15)');
  expect(marker).toMatch(/top:\s*[^;]*var\(--ting-mark-size\)/);
  expect(css).not.toMatch(/\.tingMark\s*\{[^}]*(?:top:\s*-23px|width:\s*20px)/);
});

it('在 SVG 上绘制四层阴影，光晕独立呼吸', () => {
  const svg = css.match(/\.tingMark\s+svg\s*\{([^}]*)}/)?.[1] ?? '';
  expect(svg.match(/drop-shadow\(/g)).toHaveLength(4);
  expect(css).toMatch(/@keyframes\s+tingGlowPulse\s*\{/);
  expect(css).toMatch(/\.tingMark::before\s*\{[^}]*animation:\s*tingGlowPulse\s+1\.6s/);
});

it('减少动态时关闭浮动和呼吸', () => {
  expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\.tingMark\s*\{\s*animation:\s*none;\s*}\s*\.tingMark::before\s*\{\s*animation:\s*none;/);
});
