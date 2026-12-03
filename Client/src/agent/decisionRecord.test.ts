import { describe, expect, it } from 'vitest';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import {
  MAHJONG_AGENT_PROTOCOL_VERSION,
  type ResolvedAgentDecision,
} from '@engine/agent/types';
import { createAgentDecisionRecord, finalizeHintDecisionRecord } from './decisionRecord';

const snapshot = {
  snapshotVersion: 2,
  decisionId: 6,
  playerId: 2,
  phase: 'response',
} as DecisionSnapshot;

const result: ResolvedAgentDecision = {
  requestId: 'request-1',
  actionId: 'a0',
  action: { type: 'peng', discard: { suit: 'wan', rank: 7 } },
  response: {
    protocolVersion: MAHJONG_AGENT_PROTOCOL_VERSION,
    requestId: 'request-1',
    sessionId: 'session-1',
    decisionId: 6,
    playerId: 2,
    actionId: 'a0',
    confidence: 0.82,
    reasonCode: 'IMPROVE_TING_SPEED',
    rationale: '碰七万后更接近听牌。',
    model: 'deepseek-chat',
    decisionMode: 'agent',
    algorithmRuleSet: null,
    latencyMs: 1200,
  },
  source: 'model',
  attempts: 1,
};

describe('Agent decision record', () => {
  it('记录模型建议及引擎实际接受的动作', () => {
    const record = createAgentDecisionRecord({
      sessionId: 'session-1',
      snapshot,
      strategy: { profile: 'conservative' },
      triggerMode: 'ai_player',
      result,
      action: result.action,
      status: 'applied',
      actor: 'agent',
      executionResult: { accepted: true },
      now: new Date('2026-08-19T08:00:00.000Z'),
    });

    expect(record.recommendation).toMatchObject({
      source: 'model',
      reasonCode: 'IMPROVE_TING_SPEED',
      model: 'deepseek-chat',
    });
    expect(record.execution).toMatchObject({
      status: 'applied', actor: 'agent', finalAction: result.action, legalValidation: 'passed',
    });
    expect(record.snapshot.file).toBe('rzmajiang-snapshot-6-player-2.yaml');
  });

  it('区分 AI 提示与玩家最终覆盖动作', () => {
    const suggested = createAgentDecisionRecord({
      sessionId: 'session-1',
      snapshot,
      strategy: { profile: 'balanced' },
      triggerMode: 'hint',
      result,
      action: result.action,
      status: 'suggested',
      actor: 'agent',
      now: new Date('2026-08-19T08:00:00.000Z'),
    });
    const finalized = finalizeHintDecisionRecord({
      record: suggested,
      finalAction: { type: 'pass' },
      sameAsRecommendation: false,
      executionResult: { accepted: true },
      now: new Date('2026-08-19T08:00:05.000Z'),
    });

    expect(finalized.recommendation.action.type).toBe('peng');
    expect(finalized.execution).toMatchObject({
      status: 'overridden', actor: 'human', finalAction: { type: 'pass' },
    });
  });

  it('把引擎拒绝原因记录为失败而不是已执行', () => {
    const record = createAgentDecisionRecord({
      sessionId: 'session-1',
      snapshot,
      strategy: { profile: 'balanced' },
      triggerMode: 'trusteeship',
      result: { ...result, response: null, source: 'fallback', fallbackReason: 'Agent 离线' },
      action: result.action,
      status: 'applied',
      actor: 'agent',
      executionResult: { accepted: false, reason: 'illegal_action' },
    });

    expect(record.recommendation.source).toBe('fallback');
    expect(record.execution).toMatchObject({
      status: 'rejected', finalAction: null, rejectionReason: 'illegal_action',
    });
  });

  it('不把服务商原始错误正文或密钥写入文件', () => {
    const record = createAgentDecisionRecord({
      sessionId: 'session-1',
      snapshot,
      strategy: { profile: 'balanced' },
      triggerMode: 'ai_player',
      result: {
        ...result,
        response: null,
        source: 'fallback',
        fallbackReason: 'DeepSeek 请求失败 HTTP 401: {"key":"sk-secret-value"}',
      },
      action: result.action,
      status: 'applied',
      actor: 'agent',
      executionResult: { accepted: true },
    });

    expect(record.recommendation.fallbackReason).toBe('DeepSeek 请求失败 HTTP 401');
    expect(JSON.stringify(record)).not.toContain('sk-secret-value');
  });
});
