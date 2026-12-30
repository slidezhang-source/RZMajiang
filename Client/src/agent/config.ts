import { AGENT_STRATEGY_PROFILES, DEFAULT_AGENT_STRATEGY } from '@engine/agent/types';
import type {
  AgentStrategyProfile,
  ResolvedAgentStrategyConfig,
} from '@engine/agent/types';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import type { PlayerId } from '@engine/types/game';

const PROFILES = new Set<AgentStrategyProfile>(AGENT_STRATEGY_PROFILES);

export function parseAgentPlayers(value: string | undefined): Set<PlayerId> {
  const source = value?.trim() || '1,2,3';
  return new Set(
    source.split(',')
      .map(item => Number(item.trim()))
      .filter((id): id is PlayerId => Number.isInteger(id) && id >= 0 && id <= 3),
  );
}

export function parseStrategyByPlayer(
  value: string | undefined,
  defaultProfile: string | undefined,
): (playerId: PlayerId) => AgentStrategyProfile {
  const fallback: AgentStrategyProfile = PROFILES.has(defaultProfile as AgentStrategyProfile)
    ? defaultProfile as AgentStrategyProfile
    : DEFAULT_AGENT_STRATEGY;
  const configured = new Map<PlayerId, AgentStrategyProfile>();
  for (const item of value?.split(',') ?? []) {
    const [idText, profileText] = item.split(':').map(part => part.trim());
    const id = Number(idText);
    if (Number.isInteger(id) && id >= 0 && id <= 3 && PROFILES.has(profileText as AgentStrategyProfile)) {
      configured.set(id as PlayerId, profileText as AgentStrategyProfile);
    }
  }
  return playerId => configured.get(playerId) ?? fallback;
}

export function parseDecisionConfig(
  profile: AgentStrategyProfile,
  mode: string | undefined,
  _ruleSet: string | undefined,
): ResolvedAgentStrategyConfig {
  return resolveAgentStrategyConfig({
    profile: mode === 'agent' && profile === 'expert' ? 'balanced' : profile,
    decisionMode: mode === 'agent' ? 'agent' : 'algorithm',
    algorithmRuleSet: 'guizhou',
  });
}

export type PlayerDecisionConfigs = Record<PlayerId, ResolvedAgentStrategyConfig>;

/** 创建四个席位各自独立的决策配置；三个电脑席位默认使用专家算法。 */
export function createPlayerDecisionConfigs(
  strategyForPlayer: (playerId: PlayerId) => AgentStrategyProfile,
  mode: string | undefined,
  ruleSet: string | undefined,
): PlayerDecisionConfigs {
  return {
    0: parseDecisionConfig(mode === 'agent' ? strategyForPlayer(0) : DEFAULT_AGENT_STRATEGY, mode, ruleSet),
    1: parseDecisionConfig(DEFAULT_AGENT_STRATEGY, 'algorithm', ruleSet),
    2: parseDecisionConfig(DEFAULT_AGENT_STRATEGY, 'algorithm', ruleSet),
    3: parseDecisionConfig(DEFAULT_AGENT_STRATEGY, 'algorithm', ruleSet),
  };
}
