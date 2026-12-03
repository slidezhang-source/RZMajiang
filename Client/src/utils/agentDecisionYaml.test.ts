import { describe, expect, it } from 'vitest';
import type { AgentDecisionRecord } from '@engine/agent/types';
import { agentDecisionFileName, agentDecisionToYaml } from './agentDecisionYaml';

describe('agentDecisionYaml', () => {
  it('生成稳定文件名和结构化 YAML', () => {
    const record = {
      format: 'rzmajiang-agent-decision',
      schemaVersion: 1,
      decisionId: 14,
      playerId: 0,
      recommendation: {
        source: 'fallback',
        rationale: 'Agent 服务不可用，使用本地策略。',
      },
      execution: {
        status: 'applied',
        finalAction: { type: 'discard', card: { suit: 'wan', rank: 1 } },
      },
    } as AgentDecisionRecord;

    expect(agentDecisionFileName(record)).toBe('rzmajiang-decision-14-player-0.yaml');
    const yaml = agentDecisionToYaml(record);
    expect(yaml).toContain('format: "rzmajiang-agent-decision"');
    expect(yaml).toContain('source: "fallback"');
    expect(yaml).toContain('status: "applied"');
    expect(yaml).toContain('type: "discard"');
  });
});
