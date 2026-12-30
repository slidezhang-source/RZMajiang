import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createChickenRules } from '@engine/config/chicken';
import { DEFAULT_GAME_RULES } from '@engine/config/game';
import { createScoringRules } from '@engine/config/scoring';
import { canDeclareShiSanLan, getPlayerPatterns, getTingCards, isDiLong, isValidHu14 } from '@engine/core/rules';
import { cardsToCountMap } from '@engine/types/card';
import type { PlayerState } from '@engine/types/game';
import { DEFAULT_RULE_PRESET, resolveRuleProfileGameRules, RULE_PRESETS } from './ruleProfiles';
import { getRuleGuideGroups, isEntryVisible, RULE_GUIDE_ENTRIES, type RuleContext } from './ruleGuide';

const defaultRules: RuleContext = {
  ...DEFAULT_RULE_PRESET,
  gameRules: resolveRuleProfileGameRules(DEFAULT_RULE_PRESET),
};
const noSeaBottom = { ...DEFAULT_GAME_RULES, seaBottom: undefined };
const appendix = readFileSync(new URL('../../../docs/PRD-rules-guide.md', import.meta.url), 'utf8');
const settlement = readFileSync(new URL('../components/SettlementModal.tsx', import.meta.url), 'utf8');
const groupsCount = (rules: RuleContext) => getRuleGuideGroups(rules).map(group => group.entries.length);

describe('规则速查数据', () => {
  it('自定义分数、报听与素瓜豆开关以及最后一张与本局规则一致', () => {
    const entries = getRuleGuideGroups({
      gameRules: { ...DEFAULT_GAME_RULES, baoTing: false, shiSanLan: false, seaBottom: { range: 'last', multiplier: 1, mustWin: true } },
      scoringRules: createScoringRules({
        suGuaDouEnabled: false,
        fixedScores: { dan_diao: 21, seaBottom: 5, jinJi: 7, qiang_gang: 4 },
      }),
    }).flatMap(group => group.entries);
    const find = (title: string) => entries.find(entry => entry.title === title);
    for (const title of ['报听', '报听胡', '十三烂', '杀报胡', '素瓜豆']) expect(find(title)).toBeUndefined();
    expect(find('单吊')?.scoreLabel).toBe('21 分');
    expect(find('金鸡')?.scoreLabel).toBe('7 分');
    expect(find('抢杠胡')?.scoreLabel).toBe('4 分');
    expect(find('海底捞月')).toMatchObject({ scoreLabel: '5 分', example: { backCount: 1 } });
  });

  it('逐条复录附录 A、B 的 30 条文案，并符合 Unicode 字数上限', () => {
    const rows = [...appendix.matchAll(/^\| ((?:basic|pattern|chicken|special)\.\w+) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \|/gm)];
    const details = new Map([...appendix.matchAll(/^`((?:basic|pattern|chicken|special)\.\w+)`\n((?:- .+\n?)+)/gm)]
      .map(([, id, items]) => [id, items.trimEnd().split('\n').map(item => item.slice(2))]));
    expect(rows).toHaveLength(30);
    expect(RULE_GUIDE_ENTRIES.map(entry => entry.id)).toEqual(rows.map(([, id]) => id));
    for (const [index, entry] of RULE_GUIDE_ENTRIES.entries()) {
      const [, , title, summary, , caption] = rows[index];
      expect(entry).toMatchObject({ title, summary, example: { caption }, details: details.get(entry.id) });
      for (const [value, max] of [[title, 6], [summary, 40], [caption, 20]] as const) {
        expect([...value].length, entry.id).toBeLessThanOrEqual(max);
      }
      expect(entry.details.length).toBeGreaterThanOrEqual(1);
      expect(entry.details.length).toBeLessThanOrEqual(4);
      for (const detail of entry.details) expect([...detail].length, entry.id).toBeLessThanOrEqual(30);
    }
    expect(JSON.stringify(RULE_GUIDE_ENTRIES)).not.toMatch(/docs\/|详见|报叫|金钩钓/);
  });

  it('牌型名及特殊胡名称与结算术语逐字符一致', () => {
    for (const [group, source] of [['pattern', 'PATTERN_NAMES'], ['special', 'SPECIAL_NAMES']] as const) {
      const block = settlement.split(`const ${source}:`)[1].split('};')[0];
      const names = Object.fromEntries([...block.matchAll(/(\w+): '([^']+)'/g)].map(([, id, title]) => [id, title]));
      const guideNames = Object.fromEntries(RULE_GUIDE_ENTRIES
        .filter(entry => entry.group === group).map(entry => [entry.id.split('.')[1], entry.title]));
      if (group === 'pattern') expect(guideNames).toEqual(names);
      else expect(guideNames).toMatchObject(names);
    }
  });

  it('示例牌为 1–14 张，每个牌面最多四张，描边属于示例牌，海底有三张牌背', () => {
    for (const { id, example } of RULE_GUIDE_ENTRIES) {
      if (example.backCount) {
        expect(id).toBe('special.sea_bottom');
        expect(example.backCount).toBe(3);
        expect(example.tiles).toHaveLength(0);
        continue;
      }
      expect(example.tiles.length, id).toBeGreaterThanOrEqual(1);
      expect(example.tiles.length, id).toBeLessThanOrEqual(14);
      const counts = cardsToCountMap(example.tiles);
      for (const count of counts.values()) expect(count, id).toBeLessThanOrEqual(4);
      for (const [key, count] of cardsToCountMap(example.highlight ?? [])) {
        expect(count, id).toBeLessThanOrEqual(counts.get(key) ?? 0);
      }
    }
  });

  it('12 条牌型示例均通过引擎判定', () => {
    const patterns = RULE_GUIDE_ENTRIES.filter(entry => entry.score?.kind === 'pattern');
    expect(patterns).toHaveLength(12);
    for (const { score, example: { tiles } } of patterns) {
      if (score?.kind !== 'pattern') throw new Error('Missing pattern key');
      const pattern = score.key;
      expect(tiles, pattern).toHaveLength(14);
      if (pattern === 'shi_san_lan') {
        expect(canDeclareShiSanLan({ id: 0, hand: tiles, pengArea: [], gangArea: [],
          discardHistory: [], isTing: false, isBaoTing: false, hasBaoTing: false })).toBe(true);
        continue;
      }
      // 这四种牌型取决于对局事件，示例只检验胡牌结构。
      if (['tian_hu', 'di_hu', 'bao_ting_hu', 'sha_bao_hu'].includes(pattern)) {
        expect(isValidHu14(tiles), pattern).toBe(true);
        continue;
      }
      const meldSize = pattern === 'dan_diao' ? 12 : pattern === 'di_long' ? 3 : 0;
      const player: PlayerState = {
        id: 1, hand: tiles.slice(meldSize, -1), pengArea: tiles.slice(0, meldSize),
        gangArea: [], discardHistory: [], isTing: false, isBaoTing: false, hasBaoTing: false,
      };
      const winningTile = tiles[tiles.length - 1];
      if (pattern === 'di_long') expect(isDiLong(player, winningTile, false, defaultRules.scoringRules)).toBe(true);
      else {
        if (meldSize === 0) expect(isValidHu14(tiles), pattern).toBe(true);
        expect(getPlayerPatterns(player, winningTile), pattern).toContain(pattern);
      }
    }
  });

  it('报听和流局查叫示例只听五条，通行证示例描边第四张杠牌', () => {
    for (const id of ['basic.bao_ting', 'special.liuju']) {
      const ready = RULE_GUIDE_ENTRIES.find(entry => entry.id === id)!;
      expect(getTingCards(ready.example.tiles), id).toEqual([{ suit: 'tiao', rank: 5 }]);
    }
    const kong = RULE_GUIDE_ENTRIES.find(entry => entry.id === 'special.tong_xing_zheng')!;
    expect([...cardsToCountMap(kong.example.tiles).values()]).toEqual([4]);
    expect(kong.example.highlight).toEqual([{ suit: 'wan', rank: 6 }]);
  });

  it.each([
    ['basic.exchange', { openingExchange: null }, { openingExchange: { mode: 'equal', count: 3, sameSuit: false, source: 'wall' } }],
    ['pattern.shi_san_lan', { gameRules: { ...DEFAULT_GAME_RULES, shiSanLan: false } }, {}],
    ['pattern.di_long', { scoringRules: RULE_PRESETS[0].scoringRules }, {}],
    ['special.sea_bottom', { gameRules: noSeaBottom }, {}],
    ['chicken.chang_ji', { chickenRules: createChickenRules({ enabled: { changJi: false } }) }, {}],
    ['chicken.fan_pai_ji', { chickenRules: createChickenRules({ enabled: { fanPaiJi: false } }) }, {}],
    ['chicken.jin_ji', { chickenRules: createChickenRules({ enabled: { jinJi: false } }) }, {}],
    ['chicken.chong_feng_ji', { chickenRules: createChickenRules({ enabled: { chongFengJi: false } }) }, {}],
    ['chicken.responsibility_ji', { chickenRules: createChickenRules({ enabled: { chongFengJi: false } }) }, {}],
  ] as const)('%s 随生效开关过滤', (id, disabled, enabled) => {
    const entry = RULE_GUIDE_ENTRIES.find(candidate => candidate.id === id)!;
    expect(isEntryVisible(entry, { ...defaultRules, ...disabled })).toBe(false);
    expect(isEntryVisible(entry, { ...defaultRules, ...enabled })).toBe(true);
  });

  it('默认见杠五为 29 条，关闭海底为 28 条，见杠三牌型 11 条；关闭常鸡与翻牌鸡移除整个捉鸡组', () => {
    expect(groupsCount(defaultRules)).toEqual([5, 12, 5, 7]);
    expect(groupsCount({ ...defaultRules, gameRules: noSeaBottom })).toEqual([5, 12, 5, 6]);
    expect(groupsCount({ ...RULE_PRESETS[0], gameRules: resolveRuleProfileGameRules(RULE_PRESETS[0]) }))
      .toEqual([5, 11, 5, 6]);
    expect(groupsCount({ ...defaultRules, openingExchange: { mode: 'equal', count: 3, sameSuit: false, source: 'wall' } }))
      .toEqual([6, 12, 5, 7]);
    for (const enabled of [{ changJi: false }, { fanPaiJi: false }]) {
      const ids = getRuleGuideGroups({ ...defaultRules, chickenRules: createChickenRules({ enabled }) })
        .find(group => group.id === 'chicken')?.entries.map(entry => entry.id);
      expect(ids).not.toContain('chicken.jin_ji');
      if ('changJi' in enabled) {
        expect(ids).not.toContain('chicken.chong_feng_ji');
        expect(ids).not.toContain('chicken.responsibility_ji');
      }
    }
    const noChicken = createChickenRules({ enabled: { changJi: false, fanPaiJi: false } });
    expect(getRuleGuideGroups({ ...defaultRules, chickenRules: noChicken }).map(group => group.id))
      .toEqual(['basic', 'pattern', 'special']);
  });

  it('简要计分读取当前档位分值', () => {
    const scoringRules = createScoringRules({ scoringMode: 'simple', tierScores: [5, 17, 25, 40, 60, 100, 150, 200, 300] });
    const patterns = getRuleGuideGroups({ ...defaultRules, scoringRules }).find(group => group.id === 'pattern');
    expect(patterns?.entries.find(entry => entry.id === 'pattern.da_dui_zi')?.scoreLabel).toBe('1 阶 · 17 分');
  });

  it('面板不依赖引擎牌型判定函数', () => {
    const panel = readFileSync(new URL('../components/RulesGuidePanel.tsx', import.meta.url), 'utf8');
    expect(panel).not.toMatch(/canHu|getPlayerPatterns|isDiLong|isValidHu14|@engine\/core/);
  });

  it('速查面板和数据不依赖规则存储或任何编辑器', () => {
    for (const path of ['../components/RulesGuidePanel.tsx', './ruleGuide.ts']) {
      const source = readFileSync(new URL(path, import.meta.url), 'utf8');
      expect(source).not.toMatch(/ruleProfileStorage|RulesEditorScreen|(?:Scoring|Chicken|Exchange|Game)RulesEditor/);
    }
  });
});
