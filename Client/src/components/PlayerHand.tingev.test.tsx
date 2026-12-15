import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import PlayerHand from './PlayerHand';
import type { TingHint } from './tingHints';

const w5: Card = { suit: 'wan', rank: 5 };
const w8: Card = { suit: 'wan', rank: 8 };
const t2: Card = { suit: 'tong', rank: 2 };
const w1: Card = { suit: 'wan', rank: 1 };
const hint: TingHint = { waits: [], totalRemaining: 0 };
const hand = [w5, w8, t2, w1];
const base = {
  hand, lastDrawnIndex: 3, canDiscard: true, bestKey: 'T2',
  legalDiscards: hand.map(card => ({ type: 'discard' as const, card })),
  tingHints: new Map([['w5', hint], ['w8', hint], ['T2', hint]]),
  onDiscard: () => {},
};

function tileOf(html: string, key: string) {
  return html.match(new RegExp(`<(?:img|span)[^>]+data-card-key="${key}"[^>]*>`))?.[0] ?? '';
}

it('TC-TINGEV-14 AI 推荐张等于 bestKey 时只保留最优张一套金色', () => {
  const html = renderToStaticMarkup(<PlayerHand {...base} recommendedAction={{ type: 'discard', card: t2 }} />);
  const best = tileOf(html, 'T2');
  expect(best).toContain('data-recommended="true"');
  expect(best).toMatch(/class="[^"]*bestTile/);
  expect(best).not.toMatch(/class="[^"]*recommended(?!-)/);
  expect(html.match(/data-best="true"/g)).toHaveLength(1);
  expect(html.match(/data-best-ring="true"/g)).toHaveLength(1);
});

it('TC-TINGEV-13 AI 推荐张不在候选集时不出现金色', () => {
  const html = renderToStaticMarkup(<PlayerHand {...base} recommendedAction={{ type: 'discard', card: w1 }} />);
  const recommended = tileOf(html, 'w1');
  expect(recommended).toContain('data-recommended="true"');
  expect(recommended).not.toMatch(/class="[^"]*bestTile/);
  const best = tileOf(html, 'T2');
  expect(best).toMatch(/class="[^"]*bestTile/);
  expect(html.match(/data-best="true"/g)).toHaveLength(1);
});
