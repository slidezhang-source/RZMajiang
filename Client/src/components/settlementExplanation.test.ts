import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import type { PlayerId, SettlementPlayerCards, SettlementResult } from '@engine/types/game';
import SettlementModal, { ScoreDetailsDialog } from './SettlementModal';
import { explainJiPayment } from './settlementExplanation';

const zero = { 0: 0, 1: 0, 2: 0, 3: 0 };
function playerCards(id: PlayerId): SettlementPlayerCards {
  return { id, hand: id === 1 ? [{ suit: 'tiao', rank: 1 }] : [], pengArea: [], gangArea: [], revealedJi: [] };
}
const result: SettlementResult = {
  huPlayer: 1, huPlayers: [1], patterns: ['bao_ting_hu'], specialHu: [],
  patternScore: 13, finalPatternScore: 13, paymentType: 'dianpao', dianPaoPlayer: 0,
  winningCard: { suit: 'tong', rank: 5 }, isSuGuaDou: false,
  jiScores: { ...zero, 1: 2 }, gangScores: zero,
  tingStatus: { 0: false, 1: true, 2: false, 3: false },
  pairResults: [{ from: 0, to: 1, amount: 15, breakdown: { fromJi: 0, toJi: 2, fromGang: 0, toGang: 0, patternPay: 13 } }],
  totals: { ...zero, 0: -15, 1: 15 },
  scoreBreakdowns: {
    0: { pattern: -13, ji: -2, gang: 0, total: -15 },
    1: { pattern: 13, ji: 2, gang: 0, total: 15 },
    2: { pattern: 0, ji: 0, gang: 0, total: 0 },
    3: { pattern: 0, ji: 0, gang: 0, total: 0 },
  },
  playerCards: { 0: playerCards(0), 1: playerCards(1), 2: playerCards(2), 3: playerCards(3) },
};

describe('结算原因与鸡分解释', () => {
  it('结算首页移除本局摘要，保留四家牌面', () => {
    const html = renderToStaticMarkup(createElement(SettlementModal, { result, onNewGame() {}, onViewTable() {} }));
    expect(html).not.toContain('打出五筒');
    expect(html).toContain('玩家结算牌面');
  });

  it('明细同时列出双方牌面和实际配对牌值，支持自定义鸡分', () => {
    const html = renderToStaticMarkup(createElement(ScoreDetailsDialog, { result, playerId: 0, onClose() {} }));
    expect(html).toContain('无计分鸡牌 · 本组牌值 0');
    expect(html).toContain('常鸡：一条×1 · 本组牌值 2');
    expect(html).toContain('支付双方鸡牌值：0 + 2 = 2分');
  });

  it('按听牌状态选择相抵、支付、收取或不结算', () => {
    const base = { selfName: '你', opponentName: '玩家B', selfValue: 3, opponentValue: 2, selfTing: false, opponentTing: true, isDraw: false };
    expect(explainJiPayment(base)).toContain('支付双方鸡牌值：3 + 2 = 5分');
    expect(explainJiPayment({ ...base, selfTing: true })).toContain('3 − 2 = 1分');
    expect(explainJiPayment({ ...base, selfTing: true, opponentTing: false })).toContain('收取双方鸡牌值');
    expect(explainJiPayment({ ...base, opponentTing: false })).toContain('双方未听');
    expect(explainJiPayment({ ...base, isDraw: true })).toContain('流局不捉鸡');
  });

  it('责任鸡调整后使用该组实际牌值解释，而非本人原始牌值', () => {
    const adjusted: SettlementResult = {
      ...result,
      pairResults: [{ ...result.pairResults[0], amount: 18,
        breakdown: { ...result.pairResults[0].breakdown, toJi: 5 } }],
      scoreBreakdowns: { ...result.scoreBreakdowns, 0: { pattern: -13, ji: -5, gang: 0, total: -18 } },
    };
    const html = renderToStaticMarkup(createElement(ScoreDetailsDialog, { result: adjusted, playerId: 0, onClose() {} }));
    expect(html).toContain('本组牌值已包含责任鸡调整');
    expect(html).toContain('支付双方鸡牌值：0 + 5 = 5分');
  });
});
