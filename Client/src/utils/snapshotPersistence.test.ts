import { describe, expect, it, vi } from 'vitest';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import {
  initializeSnapshotSession,
  persistAgentDecisionRecord,
  persistDecisionSnapshot,
} from './snapshotPersistence';
import type { AgentDecisionRecord } from '@engine/agent/types';

describe('snapshot persistence client', () => {
  it('初始化 session 后提交单个 YAML 快照', async () => {
    const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => (
      { ok: true, status: 200, text: async () => '' }
    ));
    vi.stubGlobal('fetch', fetchMock);
    const snapshot = {
      snapshotVersion: 2,
      decisionId: 8,
      playerId: 0,
    } as DecisionSnapshot;

    await initializeSnapshotSession('session-test');
    await persistDecisionSnapshot(snapshot);

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/snapshots/session', expect.objectContaining({
      method: 'POST',
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/snapshots', expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('rzmajiang-snapshot-8-player-0.yaml'),
    }));
    expect(fetchMock.mock.calls[0]?.[1]?.body).toContain('session-test');
  });

  it('提交 Agent 最终决策伴随文件', async () => {
    const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => (
      { ok: true, status: 200, text: async () => '' }
    ));
    vi.stubGlobal('fetch', fetchMock);
    const record = {
      format: 'rzmajiang-agent-decision',
      schemaVersion: 1,
      decisionId: 8,
      playerId: 2,
    } as AgentDecisionRecord;

    await persistAgentDecisionRecord(record);

    expect(fetchMock).toHaveBeenCalledWith('/api/agent-decisions', expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('rzmajiang-decision-8-player-2.yaml'),
    }));
  });
});
