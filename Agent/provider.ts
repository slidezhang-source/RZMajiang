import type { AgentDecisionRequest } from '../Engine/agent/types';
import { chooseFallbackCandidate } from '../Engine/agent/fallback';
import type { AgentServiceConfig } from './config';
import {
  buildSystemPrompt,
  buildUserPrompt,
  type RulesMemory,
} from './prompt';

export interface ProviderDecision {
  actionId: string;
  confidence: number;
  reasonCode: string;
  rationale: string;
  model: string;
}

export interface ModelProvider {
  decide(request: AgentDecisionRequest, signal: AbortSignal): Promise<ProviderDecision>;
}

interface AnthropicToolUseBlock {
  type?: unknown;
  name?: unknown;
  input?: unknown;
}

export function parseToolDecision(value: unknown, model: string): ProviderDecision {
  if (!value || typeof value !== 'object') throw new Error('模型没有返回工具调用');
  const body = value as { content?: unknown; stop_reason?: unknown };
  if (!Array.isArray(body.content)) throw new Error('模型响应缺少 content');
  const tool = body.content.find(block => {
    const candidate = block as AnthropicToolUseBlock;
    return candidate?.type === 'tool_use' && candidate.name === 'submit_mahjong_decision';
  }) as AnthropicToolUseBlock | undefined;
  if (!tool || !tool.input || typeof tool.input !== 'object') {
    const blockTypes = body.content
      .map(block => (block && typeof block === 'object' ? String((block as { type?: unknown }).type) : typeof block))
      .join(',') || 'none';
    throw new Error(
      `模型没有调用 submit_mahjong_decision (stop_reason=${String(body.stop_reason)}; blocks=${blockTypes})`,
    );
  }
  const input = tool.input as Record<string, unknown>;
  if (typeof input.action_id !== 'string') throw new Error('工具调用缺少 action_id');
  const confidence = typeof input.confidence === 'number' ? input.confidence : 0.5;
  return {
    actionId: input.action_id,
    confidence: Math.max(0, Math.min(1, confidence)),
    reasonCode: typeof input.reason_code === 'string' ? input.reason_code : 'MODEL_SELECTION',
    rationale: typeof input.rationale === 'string' ? input.rationale.slice(0, 300) : '模型选择了该合法候选动作。',
    model,
  };
}

export class AnthropicCompatibleProvider implements ModelProvider {
  constructor(
    private readonly config: AgentServiceConfig,
    private readonly rules: RulesMemory,
  ) {}

  async decide(request: AgentDecisionRequest, signal: AbortSignal): Promise<ProviderDecision> {
    if (!this.config.apiKey) throw new Error('未配置 MAHJONG_AGENT_API_KEY');
    const response = await fetch(`${this.config.baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      signal,
      body: JSON.stringify({
        model: this.config.model,
        max_tokens: 500,
        temperature: 0.15,
        // DeepSeek Anthropic API 默认开启思考模式，而思考模式不支持强制工具选择。
        // 决策接口必须稳定返回结构化 action_id，因此显式关闭思考模式。
        thinking: { type: 'disabled' },
        system: buildSystemPrompt(this.rules, request.strategy.profile),
        messages: [{ role: 'user', content: buildUserPrompt(request) }],
        tools: [{
          name: 'submit_mahjong_decision',
          description: '提交本次麻将决策，只能选择给定候选动作。',
          input_schema: {
            type: 'object',
            properties: {
              action_id: { type: 'string' },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
              reason_code: { type: 'string' },
              rationale: { type: 'string', maxLength: 300 },
            },
            required: ['action_id', 'confidence', 'reason_code', 'rationale'],
            additionalProperties: false,
          },
        }],
        tool_choice: { type: 'tool', name: 'submit_mahjong_decision' },
      }),
    });
    if (!response.ok) {
      const message = (await response.text()).slice(0, 500);
      throw new Error(`DeepSeek 请求失败 HTTP ${response.status}: ${message}`);
    }
    return parseToolDecision(await response.json(), this.config.model);
  }
}

export class FakeProvider implements ModelProvider {
  async decide(request: AgentDecisionRequest): Promise<ProviderDecision> {
    const selected = chooseFallbackCandidate(
      request.snapshot,
      request.strategy.profile,
      request.candidates,
    );
    return {
      actionId: selected.actionId,
      confidence: 1,
      reasonCode: 'FAKE_PROVIDER_BASELINE',
      rationale: '使用确定性策略基线完成本次决策。',
      model: 'deterministic-fake',
    };
  }
}
