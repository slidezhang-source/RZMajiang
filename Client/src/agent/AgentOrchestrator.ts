import { preferMissingSuitActions } from '@engine/agent/missingSuit';
import { chooseFallbackCandidate } from '@engine/agent/fallback';
import {
  actionFingerprint,
  createAgentDecisionRequest,
  resolveAgentStrategyConfig,
} from '@engine/agent/protocol';
import type {
  AgentDecisionRequest,
  AgentDecisionResponse,
  AgentPreviousRejection,
  AgentStrategyConfig,
  ResolvedAgentDecision,
} from '@engine/agent/types';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import { resolveLegalAction } from '../state/interaction';
import { createClientId } from '../utils/createClientId';
import type { AgentClient } from './agentClient';
import { decideWithLocalAlgorithm } from './localAlgorithmDecision';

export class AgentDecisionError extends Error {
  constructor(
    message: string,
    readonly rejection: AgentPreviousRejection,
  ) {
    super(message);
  }
}

export class AgentOrchestrator {
  constructor(
    private readonly client: AgentClient,
    private readonly options: {
      sessionId: string;
      strategyForPlayer: (playerId: DecisionSnapshot['playerId']) => AgentStrategyConfig;
      maxAttempts?: number;
    },
  ) {}

  async decide(snapshot: DecisionSnapshot, signal: AbortSignal): Promise<ResolvedAgentDecision> {
    const requestId = createClientId();
    const strategy = this.options.strategyForPlayer(snapshot.playerId);
    if (strategy.profile === 'expert' || snapshot.phase === 'exchange') {
      if(signal.aborted)throw new Error('决策已取消');
      return decideWithLocalAlgorithm(snapshot,{...strategy,decisionMode:'algorithm'},this.options.sessionId);
    }
    const maxAttempts = Math.max(1, this.options.maxAttempts ?? 2);
    let rejection: AgentPreviousRejection | null = null;
    let fallbackReason = '模型未返回可执行动作';

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const request = createAgentDecisionRequest({
        requestId,
        sessionId: this.options.sessionId,
        snapshot,
        strategy,
        attempt,
        previousRejection: rejection,
      });
      try {
        const response = await this.client.decide(request, signal);
        const selected = this.validateResponse(request, response);
        return {
          requestId,
          actionId: selected.actionId,
          action: selected.action,
          response,
          source: response.decisionMode === 'algorithm' ? 'algorithm' : 'model',
          attempts: attempt,
        };
      } catch (error) {
        if (signal.aborted) throw error;
        if (error instanceof AgentDecisionError) {
          rejection = error.rejection;
          fallbackReason = error.message;
        } else {
          fallbackReason = error instanceof Error ? error.message : 'Agent 请求失败';
          rejection = {
            code: 'MALFORMED_RESPONSE',
            message: fallbackReason,
            legalActionIds: request.candidates.map(candidate => candidate.actionId),
          };
        }
      }
    }

    const candidates = createAgentDecisionRequest({
      requestId,
      sessionId: this.options.sessionId,
      snapshot,
      strategy,
    }).candidates;
    const selected = chooseFallbackCandidate(snapshot, 'expert', candidates);
    return {
      requestId,
      actionId: selected.actionId,
      action: selected.action,
      response: null,
      source: 'fallback',
      attempts: maxAttempts,
      fallbackReason,
    };
  }

  private validateResponse(
    request: AgentDecisionRequest,
    response: AgentDecisionResponse,
  ): AgentDecisionRequest['candidates'][number] {
    const preferred = preferMissingSuitActions(request.snapshot, request.candidates, c => c.action);
    const legalActionIds = preferred.map(candidate => candidate.actionId);
    const expectedStrategy = resolveAgentStrategyConfig(request.strategy);
    if (
      response.requestId !== request.requestId
      || response.sessionId !== request.sessionId
      || response.decisionId !== request.decisionId
      || response.playerId !== request.playerId
    ) {
      throw new AgentDecisionError('Agent 响应与当前决策不匹配', {
        actionId: response.actionId,
        code: 'CORRELATION_MISMATCH',
        message: 'sessionId、requestId、decisionId 或 playerId 不匹配',
        legalActionIds,
      });
    }
    if (
      response.decisionMode !== expectedStrategy.decisionMode
      || (response.decisionMode === 'agent' && response.algorithmRuleSet !== null)
      || (
        response.decisionMode === 'algorithm'
        && response.algorithmRuleSet !== expectedStrategy.algorithmRuleSet
      )
    ) {
      throw new AgentDecisionError('Agent 响应使用了错误的决策模式', {
        actionId: response.actionId,
        code: 'CORRELATION_MISMATCH',
        message: 'decisionMode 或 algorithmRuleSet 与请求不匹配',
        legalActionIds,
      });
    }

    const selected = request.candidates.find(candidate => candidate.actionId === response.actionId);
    if (!selected) {
      throw new AgentDecisionError('Agent 返回了候选集合之外的动作', {
        actionId: response.actionId,
        code: 'ACTION_ID_NOT_FOUND',
        message: '返回的 actionId 不在本次候选动作中',
        legalActionIds,
      });
    }
    if (!preferred.includes(selected)) {
      throw new AgentDecisionError('缺一门时优先清门，避免花猪', {
        actionId: selected.actionId,
        code: 'ACTION_TYPE_MISMATCH',
        message: '请从优先清门的候选动作中选择',
        legalActionIds,
      });
    }
    if (actionFingerprint(selected.action) !== selected.fingerprint) {
      throw new AgentDecisionError('候选动作指纹已经变化', {
        actionId: selected.actionId,
        code: 'ACTION_TYPE_MISMATCH',
        message: '候选动作内容与发送时不一致',
        legalActionIds,
      });
    }
    if (
      request.strategy.profile === 'conservative'
      && selected.action.type === 'discard'
      && selected.features.wouldChargeChicken
      && selected.features.isTingAfter !== true
    ) {
      const safeAlternativeExists = preferred.some(candidate => (
        candidate.action.type === 'discard'
        && (!candidate.features.wouldChargeChicken || candidate.features.isTingAfter === true)
      ));
      if (safeAlternativeExists) {
        throw new AgentDecisionError('保守型未听牌时不能进行非必要冲鸡', {
          actionId: selected.actionId,
          code: 'ACTION_TYPE_MISMATCH',
          message: '存在不冲鸡或出牌后直接听牌的合法替代动作',
          legalActionIds,
        });
      }
    }
    const legalAction = resolveLegalAction(request.snapshot.availableActions, selected.action);
    if (!legalAction) {
      throw new AgentDecisionError('Agent 动作未通过客户端合法性校验', {
        actionId: selected.actionId,
        code: 'ENGINE_REJECTED_ACTION',
        message: '动作无法映射回引擎当前合法候选',
        legalActionIds,
      });
    }
    return selected;
  }
}
