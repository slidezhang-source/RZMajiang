import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Card } from '@engine/types/card';
import DebugTilePicker from './DebugTilePicker';

const wan1: Card = { suit: 'wan', rank: 1 };
const tong8: Card = { suit: 'tong', rank: 8 };

describe('DebugTilePicker', () => {
  it('按牌墙实体数量展示选项，并禁用牌墙中不存在的牌', () => {
    const html = renderToStaticMarkup(
      <DebugTilePicker
        replacedCard={wan1}
        wallCards={[wan1, tong8, wan1]}
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(html).toContain('aria-label="一万，牌墙剩余2张"');
    expect(html).toContain('aria-label="八筒，牌墙剩余1张"');
    expect(html).toMatch(/disabled=""[^>]*aria-label="二万，牌墙剩余0张"/);
    expect(html.match(/class="[^" ]*tileChoice/g)).toHaveLength(27);
  });
});
