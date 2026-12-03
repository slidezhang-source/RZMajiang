import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ScoreLedgerModal from './ScoreLedgerModal';
import type { LocalScoreLedger } from '../state/localScoreLedger';

describe('总得分面板', () => {
  it('展示累计排名和从新到旧的逐局四家得分', () => {
    const ledger: LocalScoreLedger = { version: 1, games: [
      { id: '1', playedAt: 1000, seed: 11, paymentType: 'zimo', winners: [0], scores: [9, -3, -3, -3] },
      { id: '2', playedAt: 2000, seed: 22, paymentType: 'dianpao', winners: [2], dianPaoPlayer: 1, scores: [-1, -8, 10, -1] },
    ] };
    const html = renderToStaticMarkup(<ScoreLedgerModal ledger={ledger} onClose={() => {}} onClear={() => {}} />);
    expect(html).toContain('截至目前得分概览');
    expect(html).toContain('已记录 2 局');
    expect(html).toContain('玩家B点炮 · 玩家C胡牌');
    expect(html.indexOf('种子 22')).toBeLessThan(html.indexOf('种子 11'));
    expect(html).toContain('清零记录');
    expect(html.match(/第 [12] 局/g)).toHaveLength(2);
  });

  it('空账本显示引导且禁用清零', () => {
    const html = renderToStaticMarkup(<ScoreLedgerModal ledger={{ version: 1, games: [] }} onClose={() => {}} onClear={() => {}} />);
    expect(html).toContain('完成一局后');
    expect(html).toContain('disabled=""');
  });
});
