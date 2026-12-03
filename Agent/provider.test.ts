import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentDecisionRequest } from '../Engine/agent/types';
import type { AgentServiceConfig } from './config';
import { AnthropicCompatibleProvider, parseToolDecision } from './provider';
import type { RulesMemory } from './prompt';

const config: AgentServiceConfig = {
  host: '127.0.0.1',
  port: 8787,
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/anthropic',
  model: 'deepseek-v4-flash',
  apiKey: 'test-key',
  maxRequestBytes: 1024,
};

const rules: RulesMemory = {
  text: '测试规则',
  version: 'test-rules',
  hash: 'test-hash',
};

const request = {
  strategy: { profile: 'balanced' },
  snapshot: { availableActions: [] },
  candidates: [],
} as unknown as AgentDecisionRequest;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AnthropicCompatibleProvider', () => {
  it('关闭 DeepSeek 思考模式并强制返回决策工具', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      content: [{
        type: 'tool_use',
        name: 'submit_mahjong_decision',
        input: {
          action_id: 'discard:wan-1',
          confidence: 0.8,
          reason_code: 'FAST_TING',
          rationale: '尽快听牌。',
        },
      }],
      stop_reason: 'tool_use',
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const provider = new AnthropicCompatibleProvider(config, rules);
    const decision = await provider.decide(request, new AbortController().signal);

    expect(decision.actionId).toBe('discard:wan-1');
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(String(init.body));
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.tool_choice).toEqual({
      type: 'tool',
      name: 'submit_mahjong_decision',
    });
  });

  it('缺少工具调用时输出不含模型文本的诊断元数据', () => {
    expect(() => parseToolDecision({
      content: [{ type: 'text', text: '不应泄露的模型文本' }],
      stop_reason: 'end_turn',
    }, config.model)).toThrow('stop_reason=end_turn; blocks=text');
  });
});
