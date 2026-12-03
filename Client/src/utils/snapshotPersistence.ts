import type { DecisionSnapshot } from '@engine/types/snapshot';
import type { AgentDecisionRecord } from '@engine/agent/types';
import { agentDecisionFileName, agentDecisionToYaml } from './agentDecisionYaml';
import { snapshotFileName, snapshotsToYaml } from './snapshotYaml';

const SESSION_ENDPOINT = '/api/snapshots/session';
const SNAPSHOT_ENDPOINT = '/api/snapshots';
const AGENT_DECISION_ENDPOINT = '/api/agent-decisions';

let persistenceQueue: Promise<void> = Promise.resolve();

export function initializeSnapshotSession(sessionId?: string): Promise<boolean> {
  return enqueuePersistence(async () => {
    await postJson(SESSION_ENDPOINT, { sessionId });
    return true;
  });
}

export function persistAgentDecisionRecord(record: AgentDecisionRecord): Promise<boolean> {
  return enqueuePersistence(async () => {
    await postJson(AGENT_DECISION_ENDPOINT, {
      fileName: agentDecisionFileName(record),
      yaml: agentDecisionToYaml(record),
    });
    return true;
  });
}

export function persistDecisionSnapshot(snapshot: DecisionSnapshot): Promise<boolean> {
  return enqueuePersistence(async () => {
    await postJson(SNAPSHOT_ENDPOINT, {
      fileName: snapshotFileName(snapshot),
      yaml: snapshotsToYaml([snapshot]),
    });
    return true;
  });
}

function enqueuePersistence(operation: () => Promise<boolean>): Promise<boolean> {
  const result = persistenceQueue.then(operation, operation).catch(error => {
    console.warn('牌局记录未能写入 ~/.majiang/session：', error);
    return false;
  });
  persistenceQueue = result.then(() => undefined);
  return result;
}

async function postJson(url: string, body: unknown): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `HTTP ${response.status}`);
  }
}
