import type { AgentDecisionRequest, AgentDecisionResponse } from '@engine/agent/types';
import { isAgentDecisionResponse } from '@engine/agent/protocol';

export interface AgentClient {
  decide(request: AgentDecisionRequest, signal: AbortSignal): Promise<AgentDecisionResponse>;
}

export class HttpAgentClient implements AgentClient {
  constructor(private readonly endpoint = '/agent-api/v1/mahjong/decisions') {}

  async decide(request: AgentDecisionRequest, signal: AbortSignal): Promise<AgentDecisionResponse> {
    const controller = new AbortController();
    const abortFromParent = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abortFromParent, { once: true });
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      const value: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = value && typeof value === 'object' && 'error' in value
          ? String((value as { error: unknown }).error)
          : `HTTP ${response.status}`;
        throw new Error(message);
      }
      if (!isAgentDecisionResponse(value)) throw new Error('Agent 返回格式不合法');
      return value;
    } finally {
      signal.removeEventListener('abort', abortFromParent);
    }
  }
}
