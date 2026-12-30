import type { Action } from '@engine/types/action';
import { cardEq, cardName } from '@engine/types/card';
import type {
  AgentDecisionSource,
  AgentStrategyProfile,
  MahjongAlgorithmRuleSet,
  MahjongDecisionMode,
  ResolvedAgentStrategyConfig,
} from '@engine/agent/types';
import {
  GUIZHOU_CONSERVATIVE_V3_VERSION,
  GUIZHOU_HIGH_VARIANCE_V2_VERSION,
} from '@engine/agent/types';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import type { DecisionSnapshot } from '@engine/types/snapshot';

export const MODEL_STRATEGY_OPTIONS = [
  { profile: 'conservative', label: '保守' },
  { profile: 'balanced', label: '均衡' },
  { profile: 'high_variance', label: '赌狗' },
] as const;

export const AI_HINT_STRATEGY_OPTIONS: ReadonlyArray<{
  profile: AgentStrategyProfile;
  label: string;
}> = [
  { profile: 'expert', label: '专家' },
];

export function strategyLabel(profile: AgentStrategyProfile): string {
  return [...AI_HINT_STRATEGY_OPTIONS, ...MODEL_STRATEGY_OPTIONS].find(option => option.profile === profile)?.label ?? profile;
}

export function decisionStrategyLabel(config: ResolvedAgentStrategyConfig): string {
  const resolved = resolveAgentStrategyConfig(config);
  if (resolved.decisionMode === 'algorithm'
    && resolved.algorithmRuleSet === 'guizhou'
    && resolved.profile === 'conservative'
    && resolved.strategyVersion === GUIZHOU_CONSERVATIVE_V3_VERSION) {
    return '保守 V3';
  }
  if (resolved.decisionMode === 'algorithm'
    && resolved.algorithmRuleSet === 'guizhou'
    && resolved.profile === 'high_variance'
    && resolved.strategyVersion === GUIZHOU_HIGH_VARIANCE_V2_VERSION) {
    return '赌狗 V2';
  }
  return strategyLabel(resolved.profile);
}

export const DECISION_MODE_OPTIONS: ReadonlyArray<{
  mode: MahjongDecisionMode;
  ruleSet: MahjongAlgorithmRuleSet;
  label: string;
}> = [
  { mode: 'agent', ruleSet: 'guizhou', label: 'Agent' },
  { mode: 'algorithm', ruleSet: 'guizhou', label: '贵州算法' },
];

export function decisionConfigLabel(config: ResolvedAgentStrategyConfig): string {
  const mode = DECISION_MODE_OPTIONS.find(option => (
    option.mode === config.decisionMode
    && (option.mode === 'agent' || option.ruleSet === config.algorithmRuleSet)
  ))?.label ?? config.decisionMode;
  return `${mode} · ${decisionStrategyLabel(config)}`;
}

export type AIHintStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AIHintState {
  status: AIHintStatus;
  decisionId: number | null;
  thinkingSeconds: number;
  action: Action | null;
  rationale: string;
  source: AgentDecisionSource | null;
  confidence: number | null;
}

export const INITIAL_AI_HINT: AIHintState = {
  status: 'idle',
  decisionId: null,
  thinkingSeconds: 0,
  action: null,
  rationale: '',
  source: null,
  confidence: null,
};

export function canRequestAIHint(
  snapshot: Pick<DecisionSnapshot, 'playerId' | 'phase'> | null,
): snapshot is DecisionSnapshot {
  return snapshot?.playerId === 0
    && (snapshot.phase === 'discard' || snapshot.phase === 'response');
}

export function actionLabel(action: Action): string {
  switch (action.type) {
    case 'exchange': return `建议换${action.cards.length}张：${action.cards.map(cardName).join('、') || '不换牌'}`;
    case 'discard': return `建议打出 ${cardName(action.card)}`;
    case 'hu': return '建议胡牌';
    case 'peng': return `建议碰 ${cardName(action.discard)}`;
    case 'ming_gang': return `建议明杠 ${cardName(action.discard)}`;
    case 'an_gang': return `建议暗杠 ${cardName(action.cards[0])}`;
    case 'bu_gang': return `建议补杠 ${cardName(action.card)}`;
    case 'bao_ting': return `建议${action.shiSanLan ? '十三烂' : ''}报听并打出 ${cardName(action.card)}`;
    case 'pass': return '建议跳过';
  }
}

export function actionsMatch(left: Action, right: Action): boolean {
  if (left.type !== right.type) return false;
  if (left.type === 'exchange' && right.type === 'exchange') return left.cards.map(cardName).sort().join(',') === right.cards.map(cardName).sort().join(',');
  if (left.type === 'discard' && right.type === 'discard') return cardEq(left.card, right.card);
  if (left.type === 'peng' && right.type === 'peng') return cardEq(left.discard, right.discard);
  if (left.type === 'ming_gang' && right.type === 'ming_gang') return cardEq(left.discard, right.discard);
  if (left.type === 'bu_gang' && right.type === 'bu_gang') return cardEq(left.card, right.card);
  if (left.type === 'an_gang' && right.type === 'an_gang') {
    return left.cards.length === right.cards.length
      && left.cards.every((card, index) => cardEq(card, right.cards[index]));
  }
  if (left.type === 'bao_ting' && right.type === 'bao_ting') return left.shiSanLan === right.shiSanLan && cardEq(left.card, right.card);
  return true;
}
