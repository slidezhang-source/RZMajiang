import type {
  AgentStrategyProfile,
  MahjongAlgorithmRuleSet,
  MahjongDecisionMode,
  ResolvedAgentStrategyConfig,
} from '@engine/agent/types';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import {
  AI_HINT_STRATEGY_OPTIONS,
  MODEL_STRATEGY_OPTIONS,
  DECISION_MODE_OPTIONS,
  decisionConfigLabel,
  decisionStrategyLabel,
} from '../agent/agentHint';
import styles from './AIStrategyControl.module.css';

interface Props {
  actionLabel: string;
  groupLabel: string;
  decisionConfig: ResolvedAgentStrategyConfig;
  onAction: () => void;
  onDecisionConfigChange: (config: ResolvedAgentStrategyConfig) => void;
  disabled?: boolean;
  active?: boolean;
  compact?: boolean;
}

interface StrategySelectProps {
  groupLabel: string;
  decisionConfig: ResolvedAgentStrategyConfig;
  onDecisionConfigChange: (config: ResolvedAgentStrategyConfig) => void;
  compact?: boolean;
  showMode?: boolean;
}

export function DecisionStrategySelect({
  groupLabel,
  decisionConfig,
  onDecisionConfigChange,
  compact = false,
  showMode = false,
}: StrategySelectProps) {
  return (
    <select
      className={`${styles.strategy} ${compact ? styles.strategyCompact : ''}`}
      aria-label={`${groupLabel}决策方式与策略`}
      value={configValue(decisionConfig)}
      onChange={event => onDecisionConfigChange(parseConfigValue(event.target.value))}
    >
      {DECISION_MODE_OPTIONS.map(mode => (
        <optgroup key={`${mode.mode}:${mode.ruleSet}`} label={mode.label}>
          {(mode.mode === 'agent' ? MODEL_STRATEGY_OPTIONS : AI_HINT_STRATEGY_OPTIONS).map(strategy => {
            const config = resolveAgentStrategyConfig({
              decisionMode: mode.mode,
              algorithmRuleSet: mode.ruleSet,
              profile: strategy.profile,
            });
            return (
              <option key={configValue(config)} value={configValue(config)}>
                {showMode ? decisionConfigLabel(config) : decisionStrategyLabel(config)}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  );
}

export default function AIStrategyControl({
  actionLabel,
  groupLabel,
  decisionConfig,
  onAction,
  onDecisionConfigChange,
  disabled = false,
  active,
  compact = false,
}: Props) {
  return (
    <div
      className={`${styles.control} ${active === true ? styles.active : ''} ${compact ? styles.compact : ''}`}
      role="group"
      aria-label={groupLabel}
    >
      <button
        type="button"
        className={styles.action}
        onClick={onAction}
        disabled={disabled}
        aria-pressed={active === undefined ? undefined : active}
      >
        {actionLabel}
      </button>
      <DecisionStrategySelect
        groupLabel={groupLabel}
        decisionConfig={decisionConfig}
        onDecisionConfigChange={onDecisionConfigChange}
        compact={compact}
      />
    </div>
  );
}

function configValue(config: ResolvedAgentStrategyConfig): string {
  const resolved = resolveAgentStrategyConfig(config);
  const version = resolved.strategyVersion ? `:${resolved.strategyVersion}` : '';
  return `${resolved.decisionMode}:${resolved.algorithmRuleSet}:${resolved.profile}${version}`;
}

function parseConfigValue(value: string): ResolvedAgentStrategyConfig {
  const [mode, ruleSet, profile, strategyVersion] = value.split(':');
  return resolveAgentStrategyConfig({
    decisionMode: mode as MahjongDecisionMode,
    algorithmRuleSet: ruleSet as MahjongAlgorithmRuleSet,
    profile: profile as AgentStrategyProfile,
    ...(strategyVersion ? { strategyVersion } : {}),
  });
}
