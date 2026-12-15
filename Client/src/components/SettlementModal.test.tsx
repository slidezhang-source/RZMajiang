// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlayerId, SettlementResult } from '@engine/types/game';
import SettlementModal, { buildOpponentScoreDetails } from './SettlementModal';

const emptyScores = { 0: 0, 1: 0, 2: 0, 3: 0 } as Record<PlayerId, number>;
const result: SettlementResult = {
  huPlayer: null,
  patterns: [],
  specialHu: [],
  patternScore: 0,
  finalPatternScore: 0,
  paymentType: 'liuju',
  fanPaiJi: { suit: 'tong', rank: 9 },
  isSuGuaDou: false,
  jiScores: emptyScores,
  gangScores: emptyScores,
  tingStatus: { 0: true, 1: false, 2: false, 3: false },
  pairResults: [],
  totals: emptyScores,
  scoreBreakdowns: {
    0: { pattern: 9, ji: 14, gang: 0, total: 23 },
    1: { pattern: -3, ji: 2, gang: 0, total: -1 },
    2: { pattern: -3, ji: 6, gang: 0, total: 3 },
    3: { pattern: -3, ji: -22, gang: 0, total: -25 },
  },
  playerCards: {
    0: {
      id: 0,
      hand: [{ suit: 'wan', rank: 1 }, { suit: 'tiao', rank: 1 }],
      pengArea: [],
      gangArea: [{
        type: 'ming',
        cards: Array.from({ length: 4 }, () => ({ suit: 'tong' as const, rank: 9 })),
        fromPlayer: 2,
      }],
      revealedJi: [
        { card: { suit: 'tong', rank: 9 }, isChongFengJi: false },
        { card: { suit: 'tiao', rank: 1 }, isChongFengJi: true },
        { card: { suit: 'tiao', rank: 1 }, isChongFengJi: false },
        { card: { suit: 'tong', rank: 8 }, isChongFengJi: true },
        { card: { suit: 'tong', rank: 8 }, isChongFengJi: false },
      ],
    },
    1: { id: 1, hand: [{ suit: 'wan', rank: 2 }], pengArea: [], gangArea: [], revealedJi: [] },
    2: {
      id: 2,
      hand: [{ suit: 'wan', rank: 3 }, { suit: 'tiao', rank: 1 }],
      pengArea: [],
      gangArea: [{
        type: 'an',
        cards: Array.from({ length: 4 }, () => ({ suit: 'tong' as const, rank: 8 })),
      }],
      revealedJi: [],
    },
    3: { id: 3, hand: [{ suit: 'wan', rank: 4 }], pengArea: [], gangArea: [], revealedJi: [] },
  },
};

describe('SettlementModal', () => {
  it('按对家拆分牌型、鸡和杠的净收付', () => {
    const detailedResult: SettlementResult = {
      ...result,
      huPlayer: 1,
      huPlayers: [1],
      paymentType: 'zimo',
      patterns: ['normal'],
      patternScore: 3,
      finalPatternScore: 3,
      jiScores: { 0: 8, 1: 2, 2: 0, 3: 1 },
      gangScores: emptyScores,
      tingStatus: { 0: true, 1: true, 2: true, 3: true },
      pairResults: [
        { from: 1, to: 0, amount: 3, breakdown: { fromJi: 2, fromGang: 0, toJi: 8, toGang: 0, patternPay: 3 } },
        { from: 2, to: 0, amount: 8, breakdown: { fromJi: 0, fromGang: 0, toJi: 8, toGang: 0, patternPay: 0 } },
        { from: 3, to: 0, amount: 7, breakdown: { fromJi: 1, fromGang: 0, toJi: 8, toGang: 0, patternPay: 0 } },
      ],
    };

    expect(buildOpponentScoreDetails(detailedResult, 0)).toEqual([
      { opponentId: 1, pattern: -3, ji: 6, gang: 0, total: 3 },
      { opponentId: 2, pattern: 0, ji: 8, gang: 0, total: 8 },
      { opponentId: 3, pattern: 0, ji: 7, gang: 0, total: 7 },
    ]);
  });

  it('把四家得分与牌面融合展示，并移除独立收付区', () => {
    const html = renderToStaticMarkup(<SettlementModal result={result} onNewGame={() => {}} onViewTable={() => {}} />);

    expect(html).toContain('玩家结算牌面');
    expect(html).not.toContain('玩家明细');
    expect(html).toContain('>明细</button>');
    expect(html).not.toContain('牌型实际净收付');
    expect(html).not.toContain('逐家收付');
    expect(html).not.toContain('其他玩家最终牌面');
    expect(html).toContain('查看牌桌');
    expect(html).toContain('再来一局');
    expect(html).toContain('data-entrance="deferred-settlement"');
    expect(html).toContain('你结算牌面');
    expect(html).toContain('玩家D结算牌面');
    expect(html).toContain('你手牌：一万');
    expect(html).toContain('玩家B手牌：二万');
    expect(html).toContain('玩家C手牌：三万');
    expect(html).toContain('玩家D手牌：四万');
    expect(html).not.toContain('你牌单家收取或反赔 0');
    expect(html).not.toContain('你鸡单家收取或反赔 0');
    expect(html).not.toContain('你杠单家收取或反赔 0');
    expect(html).toContain('你获得分数 +23');
    expect(html).toContain('玩家B获得分数 -1');
    expect(html).toContain('玩家C获得分数 +3');
    expect(html).toContain('玩家D获得分数 -25');
    expect(html).toContain('aria-label="明杠，来源：玩家C"');
    expect(html).toContain('title="明杠，来源：玩家C · 九筒"');
    expect(html).not.toMatch(/<span[^>]*>(手牌|碰杠|碰|暗杠|补杠|明杠)<\/span>/);
    expect(html.indexOf('data-card-zone="hand"')).toBeLessThan(html.indexOf('data-card-zone="meld"'));
    expect(html).toMatch(/<span[^>]*>明牌鸡<\/span>/);
    expect(html).not.toContain('data-ji="true"');
    expect(html).not.toContain('data-chong-feng-ji="true"');
    const dom = new DOMParser().parseFromString(html, 'text/html');
    expect(dom.querySelector('img[src*="/tiles/"]')).toBeNull();
    expect(dom.querySelectorAll('[data-tile-src]')).not.toHaveLength(0);
    const hiddenJi = html.match(/<span data-tile-src=[^>]*aria-label="玩家C手牌：一条"[^>]*>/)?.[0];
    expect(hiddenJi).toBeTruthy();
    expect(hiddenJi).not.toContain('data-ji');
    expect(html.match(/aria-label="玩家C暗杠：八筒"[^>]*data-ji="true"/g) ?? []).toHaveLength(0);
  });

  it('为胡牌、听牌和未听输出相互独立的状态样式标记', () => {
    const statusResult: SettlementResult = {
      ...result,
      huPlayer: 1,
      patterns: ['normal'],
      specialHu: [],
      patternScore: 3,
      finalPatternScore: 3,
      paymentType: 'zimo',
    };

    const html = renderToStaticMarkup(
      <SettlementModal result={statusResult} onNewGame={() => {}} onViewTable={() => {}} />,
    );

    expect(html.match(/data-status="win"/g)).toHaveLength(1);
    expect(html.match(/data-status="ting"/g)).toHaveLength(1);
    expect(html.match(/data-status="not-ting"/g)).toHaveLength(2);
  });

  it('把计分鸡、反赔鸡和金鸡映射为不同的牌面状态', () => {
    const styledResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      paymentType: 'zimo',
      patterns: ['normal'],
      flippedCard: { suit: 'tiao', rank: 9 },
      fanPaiJiCards: [{ suit: 'tiao', rank: 1 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }],
      jinJiEnabled: true,
      playerCards: {
        ...result.playerCards,
        2: {
          ...result.playerCards[2],
          gangArea: [{
            type: 'an',
            cards: Array.from({ length: 4 }, () => ({ suit: 'tiao' as const, rank: 1 })),
          }],
        },
      },
    };

    const html = renderToStaticMarkup(
      <SettlementModal result={styledResult} onNewGame={() => {}} onViewTable={() => {}} />,
    );

    expect(html).toContain('data-ji-status="gold"');
    expect(html).toContain('data-gold-chicken-material="true"');
    expect(html.match(/data-ji-status="gold"/g)).toHaveLength(4);
    expect(html.match(/data-ji-status="reverse"/g)).toHaveLength(4);
    expect(html).toContain('一条（金鸡）');
    expect(html).toContain('一条（反赔鸡）');
    const invalidHandJi = html.match(/<span data-tile-src=[^>]*aria-label="玩家C手牌：一条"[^>]*>/)?.[0];
    expect(invalidHandJi).toBeTruthy();
    expect(invalidHandJi).not.toContain('data-ji');
  });

  it('未听玩家的冲锋鸡仍保持暗淡，不显示红色光晕', () => {
    const notTingResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      paymentType: 'zimo',
      patterns: ['normal'],
      flippedCard: { suit: 'wan', rank: 1 },
      fanPaiJiCards: [{ suit: 'wan', rank: 2 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }],
      playerCards: {
        ...result.playerCards,
        1: {
          ...result.playerCards[1],
          revealedJi: [{ card: { suit: 'tiao', rank: 1 }, isChongFengJi: true }],
        },
      },
    };

    const html = renderToStaticMarkup(
      <SettlementModal
        result={notTingResult}
        specialChicken={{
          kind: 'chong_feng_ji',
          playerId: 1,
          card: { suit: 'tiao', rank: 1 },
          zone: 'revealed',
        }}
        onNewGame={() => {}}
        onViewTable={() => {}}
      />,
    );

    expect(html).toContain('aria-label="玩家B打出的明牌鸡：一条"');
    expect(html).toMatch(/data-ji-status="reverse"[^>]*><span data-tile-src=[^>]*aria-label="玩家B打出的明牌鸡：一条"/);
  });

  it('分别标记普通翻牌鸡和常鸡，保留每张牌的类别提示', () => {
    const ordinaryResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      paymentType: 'zimo',
      patterns: ['normal'],
      fanPaiJiCards: [{ suit: 'tong', rank: 9 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }],
      playerCards: {
        ...result.playerCards,
        0: {
          id: 0,
          hand: [
            { suit: 'tong', rank: 9 },
            { suit: 'tong', rank: 9 },
            { suit: 'tiao', rank: 1 },
            { suit: 'tiao', rank: 1 },
          ],
          pengArea: [],
          gangArea: [],
          revealedJi: [],
        },
      },
    };

    const html = renderToStaticMarkup(
      <SettlementModal result={ordinaryResult} onNewGame={() => {}} onViewTable={() => {}} />,
    );

    expect(html.match(/data-ji-status="fan"/g)).toHaveLength(3);
    expect(html.match(/data-ji-status="chang"/g)).toHaveLength(2);
    expect(html).toContain('九筒（翻牌鸡）');
    expect(html).toContain('一条（常鸡）');
  });

  it('明牌鸡同时为冲锋鸡与金鸡时优先使用金鸡材质', () => {
    const goldChargeResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      paymentType: 'zimo',
      flippedCard: { suit: 'tiao', rank: 9 },
      fanPaiJiCards: [{ suit: 'tiao', rank: 1 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }],
      jinJiEnabled: true,
      playerCards: {
        ...result.playerCards,
        0: { ...result.playerCards[0], revealedJi: [{ card: { suit: 'tiao', rank: 1 }, isChongFengJi: true }] },
      },
    };
    const html = renderToStaticMarkup(<SettlementModal result={goldChargeResult} onNewGame={() => {}} onViewTable={() => {}} />);
    expect(html).toMatch(/data-gold-chicken-material="true"[^>]*data-ji-status="gold"[^>]*data-chong-feng-ji="true"/);
    expect(html).not.toContain('data-ji-status="special"');
  });

  it('结算牌面按常鸡种类分别给成立的冲锋鸡加朱印', () => {
    const chargeResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      paymentType: 'zimo',
      patterns: ['normal'],
      flippedCard: { suit: 'wan', rank: 1 },
      fanPaiJiCards: [{ suit: 'wan', rank: 2 }],
      changJiCards: [{ suit: 'tiao', rank: 1 }, { suit: 'tong', rank: 8 }],
    };

    const html = renderToStaticMarkup(
      <SettlementModal result={chargeResult} onNewGame={() => {}} onViewTable={() => {}} />,
    );

    expect(html.match(/data-ji-status="special"/g)).toHaveLength(2);
    expect(html.match(/data-chong-feng-ji="true"/g)).toHaveLength(2);
    expect(html.match(/>冲<\/b>/g)).toHaveLength(2);
  });

  it('把牌型与特殊胡做成标签并入身份区，并标出点炮者', () => {
    const huResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      patterns: ['normal'],
      specialHu: ['gang_shang_pao'],
      patternScore: 3,
      finalPatternScore: 6,
      paymentType: 'dianpao',
      dianPaoPlayer: 2,
    };

    const html = renderToStaticMarkup(<SettlementModal result={huResult} onNewGame={() => {}} onViewTable={() => {}} />);

    expect(html).toContain('小牌');
    expect(html).toContain('杠上炮');
    expect(html).toContain('点炮');
    expect(html).not.toContain('玩家C点炮');
    expect(html).not.toContain('牌型分');
    expect(html).toContain('data-winner="true"');
    expect(html).toContain('data-dian-pao="true"');
    expect(html).toContain('>胡牌<');
  });

  it('自摸者徽章写明自摸，不再显示点炮', () => {
    const zimoResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0],
      patterns: ['normal'],
      paymentType: 'zimo',
    };

    const html = renderToStaticMarkup(<SettlementModal result={zimoResult} onNewGame={() => {}} onViewTable={() => {}} />);

    expect(html).toContain('>自摸<');
    expect(html).not.toContain('>胡牌<');
    expect(html).not.toContain('>点炮<');
  });

  it('同时展示默认下一点、本鸡与上一点翻牌鸡', () => {
    const multiFanResult: SettlementResult = {
      ...result,
      flippedCard: { suit: 'tong', rank: 7 },
      fanPaiJiCards: [
        { suit: 'tong', rank: 8 },
        { suit: 'tong', rank: 7 },
        { suit: 'tong', rank: 6 },
      ],
    };

    const html = renderToStaticMarkup(
      <SettlementModal result={multiFanResult} onNewGame={() => {}} onViewTable={() => {}} />,
    );

    expect(html).toContain('aria-label="翻牌鸡：八筒、七筒、六筒"');
    expect(html.match(/<span data-tile-src=[^>]*aria-label="翻牌鸡：/g)).toHaveLength(3);
  });

  it('一炮多响时同时标记全部胡牌者并展示各自牌型', () => {
    const huResult: SettlementResult = {
      ...result,
      huPlayer: 0,
      huPlayers: [0, 1],
      huDetails: {
        0: {
          playerId: 0,
          patterns: ['normal'],
          specialHu: [],
          patternScore: 3,
          finalPatternScore: 3,
          isSuGuaDou: false,
        },
        1: {
          playerId: 1,
          patterns: ['qing_yi_se'],
          specialHu: [],
          patternScore: 10,
          finalPatternScore: 10,
          isSuGuaDou: false,
        },
      },
      patterns: ['normal'],
      specialHu: [],
      patternScore: 3,
      finalPatternScore: 3,
      paymentType: 'dianpao',
      dianPaoPlayer: 2,
    };

    const html = renderToStaticMarkup(<SettlementModal result={huResult} onNewGame={() => {}} onViewTable={() => {}} />);

    expect(html).toContain('一炮多响');
    expect(html.match(/data-winner="true"/g)).toHaveLength(2);
    const selfRow = html.slice(html.indexOf('你结算牌面'), html.indexOf('玩家B结算牌面'));
    const opponentRow = html.slice(html.indexOf('玩家B结算牌面'), html.indexOf('玩家C结算牌面'));
    expect(selfRow).toContain('小牌');
    expect(opponentRow).toContain('清一色');
  });
});
