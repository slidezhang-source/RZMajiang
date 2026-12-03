import { describe, expect, it } from 'vitest';
import { buildSystemPrompt, STRATEGY_VERSION, type RulesMemory } from './prompt';

const rules: RulesMemory = {
  text: '测试规则',
  version: 'test-rules',
  hash: 'test-hash',
};

describe('Agent prompt', () => {
  it('用新策略版本明确告知模型杠上炮会同时烧鸡和烧杠', () => {
    const prompt = buildSystemPrompt(rules, 'high_variance');

    expect(STRATEGY_VERSION).toBe('strategy-v3-response');
    expect(prompt).toContain('点炮者被烧鸡且烧杠');
    expect(prompt).toContain('本局全部鸡分、杠分作废');
    expect(prompt).toContain('杠上炮被烧鸡且烧杠的风险');
  });
});
