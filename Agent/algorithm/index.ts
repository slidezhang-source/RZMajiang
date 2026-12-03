import { resolveAgentStrategyConfig } from '../../Engine/agent/protocol';
import type { AgentDecisionRequest, MahjongAlgorithmRuleSet } from '../../Engine/agent/types';
import { decideGuizhou } from './guizhou';
import type { AlgorithmDecision } from './types';

export class MahjongLogicDecisionEngine {
  decide(request: AgentDecisionRequest): AlgorithmDecision {
    const strategy = resolveAgentStrategyConfig(request.strategy);
    const resolvedRequest = { ...request, strategy };
    return decideGuizhou(resolvedRequest);
  }
}

export function algorithmRuleVersion(_ruleSet: MahjongAlgorithmRuleSet): string {
  return 'guizhou-zhuoji-v1';
}

export { decideGuizhou } from './guizhou';
