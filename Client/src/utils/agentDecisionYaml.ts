import type { AgentDecisionRecord } from '@engine/agent/types';
import { serializeYaml, type YamlValue } from './snapshotYaml';

export const AGENT_DECISION_FORMAT = 'rzmajiang-agent-decision' as const;
export const AGENT_DECISION_SCHEMA_VERSION = 1 as const;

export function agentDecisionFileName(
  decision: Pick<AgentDecisionRecord, 'decisionId' | 'playerId'>,
): string {
  return `rzmajiang-decision-${decision.decisionId}-player-${decision.playerId}.yaml`;
}

export function agentDecisionToYaml(decision: AgentDecisionRecord): string {
  return `---\n${serializeYaml(decision as unknown as YamlValue)}\n`;
}
