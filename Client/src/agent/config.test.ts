import { describe, expect, it } from 'vitest';
import { createPlayerDecisionConfigs, parseAgentPlayers, parseDecisionConfig, parseStrategyByPlayer } from './config';

describe('Agent 客户端配置', () => {
  it('默认控制玩家 B、C、D，也支持托管玩家 0', () => {
    expect([...parseAgentPlayers(undefined)]).toEqual([1, 2, 3]);
    expect([...parseAgentPlayers('0,2,9,bad')]).toEqual([0, 2]);
  });

  it('支持按座位覆盖策略', () => {
    const strategy = parseStrategyByPlayer('1:conservative,2:high_variance', 'balanced');
    expect(strategy(0)).toBe('balanced');
    expect(strategy(1)).toBe('conservative');
    expect(strategy(2)).toBe('high_variance');
  });

  it('解析决策后端，国标或未知规则统一回落到贵州规则', () => {
    expect(parseDecisionConfig('conservative', 'algorithm', 'guobiao')).toEqual({
      profile: 'conservative',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
      strategyVersion: 'guizhou-conservative-v3',
    });
    expect(parseDecisionConfig('balanced', 'unknown', 'unknown')).toEqual({
      profile: 'balanced',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
      strategyVersion: 'guizhou-balanced-v1',
    });
    expect(parseDecisionConfig('conservative', 'algorithm', 'guizhou')).toEqual({
      profile: 'conservative',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
      strategyVersion: 'guizhou-conservative-v3',
    });
  });

  it('未配置策略时默认使用均衡策略', () => {
    const strategy = parseStrategyByPlayer(undefined, undefined);
    expect(strategy(1)).toBe('balanced');
    expect(strategy(2)).toBe('balanced');
    expect(strategy(3)).toBe('balanced');
  });

  it('三个默认电脑座位最终都解析为贵州均衡 算法', () => {
    const profileForPlayer = parseStrategyByPlayer(undefined, undefined);
    for (const playerId of [1, 2, 3] as const) {
      expect(parseDecisionConfig(profileForPlayer(playerId), undefined, undefined)).toEqual({
        profile: 'balanced',
        decisionMode: 'algorithm',
        algorithmRuleSet: 'guizhou',
        strategyVersion: 'guizhou-balanced-v1',
      });
    }
  });

  it('为四个席位创建互不共享的配置，电脑席位不受环境覆盖并固定从均衡 启动', () => {
    const configs = createPlayerDecisionConfigs(
      parseStrategyByPlayer('1:balanced,2:high_variance,3:balanced', 'balanced'),
      'agent',
      undefined,
    );

    expect(configs[0]).toMatchObject({
      profile: 'balanced',
      decisionMode: 'agent',
    });
    expect(configs[1]).toMatchObject({
      profile: 'balanced',
      decisionMode: 'algorithm',
      strategyVersion: 'guizhou-balanced-v1',
    });
    expect(configs[2]).not.toBe(configs[1]);
    expect(configs[3]).not.toBe(configs[2]);
  });
});
