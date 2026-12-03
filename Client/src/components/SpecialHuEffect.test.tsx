import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SettlementResult, SpecialHu } from '@engine/types/game';
import { winningEffects, settlementEffects } from './settlementEffects';
import GameEffectLayer from './GameEffectLayer';

const card = { suit: 'tong' as const, rank: 9 };
const result = (specialHu: SpecialHu[], selfDraw = false) => ({
  huPlayer: 2, huPlayers: [2], winningCard: card, patterns: ['normal'], specialHu,
  paymentType: selfDraw ? 'zimo' : 'dianpao', dianPaoPlayer: selfDraw ? undefined : 0,
} as SettlementResult);

describe('普通胡牌花式', () => {
  it.each([[0, 'plum'], [0.5, 'orchid'], [0.999, 'lotus']] as const)('随机值 %s 选中 %s', (value, variant) => {
    for (const selfDraw of [true, false]) {
      let draws = 0;
      const [effect] = winningEffects(result([], selfDraw), () => { draws++; return value; });
      expect(draws).toBe(1);
      const html = renderToStaticMarkup(<GameEffectLayer effect={{ ...effect, id: 1 }} selfPlayerId={0} onComplete={() => {}} />);
      expect(html.split(`data-hu-variant="${variant}"`).length - 1).toBe(selfDraw ? 1 : 2);
    }
  });
});

describe('特殊胡从结算到座位动画', () => {
  it.each([
    ['gang_shang_hua', true], ['gang_shang_pao', false], ['qiang_gang', false],
  ] as const)('%s 完整结算队列只播放特殊胡，不混入自摸或点炮动画', (kind, selfDraw) => {
    const settlement = { ...result([kind], selfDraw), flippedCard: card, fanPaiJiCards: [card] };
    const queue = [...winningEffects(settlement), ...settlementEffects(settlement)];
    expect(queue.filter(effect => effect.kind === kind)).toHaveLength(1);
    expect(queue.some(effect => effect.kind === 'hu')).toBe(false);
    expect(queue.some(effect => effect.kind === 'fan_ji')).toBe(true);
    const html = winningEffects(settlement).map((effect, id) => renderToStaticMarkup(
      <GameEffectLayer effect={{ ...effect, id }} selfPlayerId={0} onComplete={() => {}} />
    )).join('');
    expect(html).not.toContain('data-hu-choreography');
  });
  it.each(['gang_shang_pao', 'qiang_gang'] as const)('%s 双方同一次特效播放，支持观察者座位转换', kind => {
    const effects = winningEffects(result([kind]));
    expect(effects).toHaveLength(1);
    expect(effects[0]).toMatchObject({ kind, player: 2, sourcePlayer: 0 });
    const html = renderToStaticMarkup(<GameEffectLayer effect={{ ...effects[0], id: 7 }} selfPlayerId={1} onComplete={() => {}} />);
    expect(html).toContain(`data-kong-phase="${kind}"`);
    expect(html).toContain('--x:19%');
    expect(html).toContain('--win-x:81%');
    expect(html).toContain('--duel-duration:1900ms');
    expect(html).not.toContain('data-hu-choreography');
  });
  it('杠上花只在胡牌者座位绽放，普通自摸仍使用普通动画', () => {
    const [effect] = winningEffects(result(['gang_shang_hua'], true));
    const html = renderToStaticMarkup(<GameEffectLayer effect={{ ...effect, id: 1 }} selfPlayerId={0} onComplete={() => {}} />);
    expect(html.match(/data-effect-position=/g)).toHaveLength(1);
    expect(html).toContain('>杠上花<');
    expect(winningEffects(result([], true))[0]).toMatchObject({ kind: 'hu', sourcePlayer: undefined });
    expect(winningEffects(result([]))[0]).toMatchObject({ kind: 'hu', sourcePlayer: 0 });
  });
  it('天胡不叠加自摸动画，地胡不叠加点炮动画', () => {
    expect(winningEffects({ ...result([], true), patterns: ['tian_hu'] })).toEqual([]);
    expect(winningEffects({ ...result([]), patterns: ['di_hu'] })).toEqual([]);
    expect(settlementEffects({ ...result([], true), patterns: ['tian_hu'] })
      .some(effect => effect.kind === 'big_hand' && effect.pattern === 'tian_hu')).toBe(true);
    expect(settlementEffects({ ...result([]), patterns: ['di_hu'] })
      .some(effect => effect.kind === 'big_hand' && effect.pattern === 'di_hu')).toBe(true);
  });
  it('逐赢家使用各自特殊胡，接续大牌与翻鸡；流局不播放胡牌', () => {
    const settlement = { ...result(['qiang_gang']), huPlayers: [1, 2],
      huDetails: { 1: { playerId: 1, patternScore: 1, finalPatternScore: 1, isSuGuaDou: false, specialHu: [], patterns: ['normal'], winningCard: card },
        2: { playerId: 2, patternScore: 10, finalPatternScore: 20, isSuGuaDou: false, specialHu: ['qiang_gang'], patterns: ['qing_yi_se'], winningCard: card } },
      flippedCard: card, fanPaiJiCards: [card],
    } as SettlementResult;
    expect([...winningEffects(settlement), ...settlementEffects(settlement)].map(({ kind, player }) => [kind, player]))
      .toEqual([
        ['hu', 1], ['qiang_gang', 2], ['big_hand', 2],
        ['fan_ji', 2], ['catch_ji', 2],
        ['score_pattern', 1], ['score_pattern_pair', 1],
        ['score_pattern', 2], ['score_pattern_pair', 2],
        ['score_ji', 2], ['score_pair', 2],
      ]);
    expect(winningEffects({ ...settlement, huPlayer: null, paymentType: 'liuju' })).toEqual([]);
    expect(winningEffects({ ...result([]), winningCard: undefined })).toEqual([]);
  });
});
