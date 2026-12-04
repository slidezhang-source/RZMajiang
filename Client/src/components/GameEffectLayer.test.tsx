import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import GameEffectLayer, { GAME_EFFECT_PLAYBACK_RATE, gameEffectPlaybackDuration } from './GameEffectLayer';
import { CATCH_JI_ANIMATION_MS, GAME_EFFECT_CONFIG, SCORE_STAGE_DURATION_MS } from './gameEffectConfig';

describe('GameEffectLayer', () => {
  it('所有牌桌特效按二倍速播放，展示时长同步减半', () => {
    expect(GAME_EFFECT_PLAYBACK_RATE).toBe(2);
    expect(gameEffectPlaybackDuration(GAME_EFFECT_CONFIG.hu.duration)).toBe(1600);
    expect(gameEffectPlaybackDuration(GAME_EFFECT_CONFIG.gang.duration)).toBe(1050);
  });
  it('责任鸡特效明确展示责任来源、获得者和鸡牌', () => {
    const html = renderToStaticMarkup(
      <GameEffectLayer
        selfPlayerId={0}
        effect={{
          id: 1,
          kind: 'responsibility_ji',
          player: 2,
          sourcePlayer: 0,
          card: { suit: 'tiao', rank: 1 },
          detail: '碰牌转移',
        }}
        onComplete={() => {}}
      />,
    );

    expect(html).toContain('data-effect-kind="responsibility_ji"');
    expect(html).toContain('责任鸡');
    expect(html).toContain('你 → 玩家C · 一条');
    expect(html).toContain('aria-label="一条"');
    expect(html.match(/data-effect-position=/g)).toHaveLength(2);
    expect(html).toContain('data-chicken-role="escape"');
    expect(html).toContain('data-chicken-role="receive"');
    expect(html).not.toContain('责任鸡 · 跑走');
    expect(html).not.toContain('责任鸡 · 接住');
    expect(html).toContain('>责任鸡<');
  });

  it('冲锋鸡不再展示辅助文案', () => {
    const html = renderToStaticMarkup(
      <GameEffectLayer
        selfPlayerId={0}
        effect={{
          id: 2,
          kind: 'chong_feng_ji',
          player: 3,
          card: { suit: 'tong', rank: 8 },
          detail: '无人响应 · 冲锋成立',
        }}
        onComplete={() => {}}
      />,
    );

    expect(html).toContain('data-effect-kind="chong_feng_ji"');
    expect(html).toContain('冲锋鸡');
    expect(html).not.toContain('无人响应 · 冲锋成立');
  });
});


describe('GameEffectLayer seat anchoring', () => {
  it('责任鸡对所有自身座位、打出者与获得者组合均在双方展示', () => {
    const positions = ['bottom', 'right', 'top', 'left'];
    for (const self of [0,1,2,3] as const) for (const source of [0,1,2,3] as const) for (const player of [0,1,2,3] as const) {
      if (source === player) continue;
      const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={self} effect={{id:10,kind:'responsibility_ji',player,sourcePlayer:source,card:{suit:'tong',rank:8}}} onComplete={()=>{}}/>);
      expect(html.match(/data-effect-position=/g)).toHaveLength(2);
      expect(html).toContain(`data-effect-position="${positions[(source-self+4)%4]}"`);
      expect(html).toContain(`data-effect-position="${positions[(player-self+4)%4]}"`);
      expect(html.match(/data-chicken-role="escape"/g)).toHaveLength(1);
      expect(html.match(/data-chicken-role="receive"/g)).toHaveLength(1);
    }
  });
  for (const selfPlayerId of [0, 1, 2, 3] as const) {
    for (const player of [0, 1, 2, 3] as const) {
      it(`自身 ${selfPlayerId} / 动作玩家 ${player} 使用相对牌墙位置`, () => {
        const html = renderToStaticMarkup(<GameEffectLayer
          selfPlayerId={selfPlayerId}
          effect={{ id: 3, kind: 'peng', player, card: { suit: 'wan', rank: 2 } }}
          onComplete={() => {}}
        />);
        const position = ['bottom', 'right', 'top', 'left'][(player - selfPlayerId + 4) % 4];
        expect(html).toContain(`data-effect-position="${position}"`);
        expect(html).toContain(`aria-label="碰：${player === selfPlayerId ? '你' : ['玩家A', '玩家B', '玩家C', '玩家D'][player]} · 二万"`);
        expect(html).toContain('aria-live="polite"');
        expect(html).not.toMatch(/class="[^"]*(?:flash|rays|echo|transfer)/);
      });
    }
  }

  it('非零自身座位时责任鸡来源不会误称玩家 A 为你', () => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={2}
      effect={{ id: 4, kind: 'responsibility_ji', player: 2, sourcePlayer: 0, card: { suit: 'tiao', rank: 1 } }}
      onComplete={() => {}}
    />);
    expect(html).toContain('玩家A → 你 · 一条');
    expect(html).toContain('data-effect-position="bottom"');
  });
});

describe('GameEffectLayer tile choreography', () => {
  it.each(['ming', 'an', 'bu'] as const)('%s 使用同一张移动牌叠在三张底牌上方', gangType => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={2}
      effect={{ id: 50, kind: 'gang', gangType, player: 2, sourcePlayer: 0, card: { suit: 'tong', rank: 6 } }} onComplete={() => {}} />);
    expect(html).toContain(`data-kong-type="${gangType}"`);
    expect(html.match(/data-kong-cap/g)).toHaveLength(1);
    expect(html).not.toMatch(/<img[^>]+src="[^"]*\/tiles\//);
    expect(html.match(/<span data-tile-src=/g)).toHaveLength(4);
    expect(html.match(/aria-label="六筒"/g)).toHaveLength(gangType === 'an' ? 1 : 4);
    expect(html).toContain(gangType === 'ming' ? '--from-y:27%' : '--from-y:67%');
    expect(html.match(/aria-label="暗杠牌背"/g) ?? []).toHaveLength(gangType === 'an' ? 3 : 0);
    expect(html).toContain('/tiles/mahjong_tiles/6tong.png');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('data-motion="gang"');
  });
  it.each([
    ['peng', 3], ['hu', 2], ['chong_feng_ji', 1], ['responsibility_ji', 1], ['fan_ji', 1],
  ] as const)('%s 使用对应数量的牌面参与动画', (kind, count) => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{ id: 5, kind, player: 1, card: { suit: 'tiao', rank: 1 } }} onComplete={() => {}} />);
    expect(html.match(/<span data-tile-src=/g)).toHaveLength(count);
    expect(html).toContain(`data-motion="${kind}"`);
    expect(html).toContain('data-effect-position="right"');
  });

  it('自摸使用翻牌编排，时长高于普通动作', () => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{ id: 6, kind: 'hu', player: 3, card: { suit: 'wan', rank: 9 } }} onComplete={() => {}} />);

    expect(html).toContain('data-hu-choreography="zimo"');
    expect(html).toContain('data-effect-position="left"');
    expect(GAME_EFFECT_CONFIG.hu.duration).toBeGreaterThan(GAME_EFFECT_CONFIG.responsibility_ji.duration);
  });

  it('普通翻鸡展示翻牌和生效鸡牌，金鸡额外使用局部金色印记', () => {
    const regular = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{ id: 7, kind: 'fan_ji', player: 2, card: { suit: 'wan', rank: 3 }, relatedCards: [{ suit: 'wan', rank: 4 }] }}
      onComplete={() => {}} />);
    const gold = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{ id: 8, kind: 'fan_ji', player: 2, card: { suit: 'tong', rank: 9 }, relatedCards: [{ suit: 'tong', rank: 1 }], isGold: true }}
      onComplete={() => {}} />);

    expect(regular).toContain('>翻鸡<');
    expect(regular).not.toContain('goldJi');
    expect(gold).toContain('>金鸡<');
    expect(gold).toContain('goldJi');
    expect(GAME_EFFECT_CONFIG.fan_ji.duration).toBeLessThan(GAME_EFFECT_CONFIG.hu.duration);
  });

  it('捉鸡使用全桌扫描，计分阶段各播放 1.5 秒', () => {
    const html = renderToStaticMarkup(<GameEffectLayer selfPlayerId={0}
      effect={{
        id: 9,
        kind: 'catch_ji',
        player: 2,
        card: { suit: 'tong', rank: 7 },
        relatedCards: [{ suit: 'tiao', rank: 1 }, { suit: 'tong', rank: 8 }],
        goldCards: [{ suit: 'tiao', rank: 1 }],
      }} onComplete={() => {}} />);

    expect(html).toContain('data-catch-ji-stage="legend-highlight-dismiss"');
    expect(gameEffectPlaybackDuration(GAME_EFFECT_CONFIG.score_pair.duration)).toBe(SCORE_STAGE_DURATION_MS);
    expect(html).toContain('>捉 鸡<');
    expect(html).toContain('>金鸡<');
    expect(gameEffectPlaybackDuration(GAME_EFFECT_CONFIG.catch_ji.duration)).toBe(
      CATCH_JI_ANIMATION_MS,
    );
    expect(gameEffectPlaybackDuration(GAME_EFFECT_CONFIG.score_pattern.duration)).toBe(SCORE_STAGE_DURATION_MS);
    expect(SCORE_STAGE_DURATION_MS).toBe(1500);
  });
});
