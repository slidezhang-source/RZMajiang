import { useEffect, useRef } from 'react';
import type { AgentStrategyProfile, ResolvedAgentStrategyConfig } from '@engine/agent/types';
import type { PlayerId } from '@engine/types/game';
import { AI_HINT_STRATEGY_OPTIONS } from '../agent/agentHint';
import { DecisionStrategySelect } from './AIStrategyControl';
import styles from './TableSettingsDialog.module.css';

type Settings = {
  mode: 'local';
  intervalMs: number;
  onIntervalChange: (milliseconds: number) => void;
  noShuffle: boolean;
  onNoShuffleChange: (enabled: boolean) => void;
  strategies: { playerId: PlayerId; label: string; config: ResolvedAgentStrategyConfig }[];
  onStrategyChange: (playerId: PlayerId, config: ResolvedAgentStrategyConfig) => void;
} | {
  mode: 'online';
  strategy: AgentStrategyProfile;
  onStrategyChange: (profile: AgentStrategyProfile) => void;
};

export default function TableSettingsDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={dialogRef} className={styles.overlay} aria-labelledby="table-settings-title"
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <section className={styles.panel}>
        <header className={styles.header}>
          <h2 id="table-settings-title">设置</h2>
          <button type="button" aria-label="关闭设置" onClick={onClose}>×</button>
        </header>
        {settings.mode === 'local' ? <>
          <label className={styles.row}>
            <span>人机响应间隔</span>
            <span className={styles.interval}>
              <input type="number" min="0" max="5" step="0.1" aria-label="人机响应间隔（秒）"
                value={settings.intervalMs / 1000}
                onChange={event => settings.onIntervalChange(Number(event.target.value) * 1000)} />
              秒
            </span>
          </label>
          <label className={styles.row}>
            <span>不洗牌模式</span>
            <input type="checkbox" role="switch" checked={settings.noShuffle}
              onChange={event => settings.onNoShuffleChange(event.target.checked)} />
          </label>
          <section className={styles.strategies} aria-labelledby="table-strategies-title">
            <h3 id="table-strategies-title">决策策略</h3>
            {settings.strategies.map(({ playerId, label, config }) => (
              <label key={playerId} className={styles.row}>
                <span>{label}</span>
                <DecisionStrategySelect groupLabel={label} decisionConfig={config} compact showMode
                  onDecisionConfigChange={value => settings.onStrategyChange(playerId, value)} />
              </label>
            ))}
          </section>
        </> : (
          <label className={styles.row}>
            <span>我的托管策略</span>
            <select aria-label="我的联机托管策略" value={settings.strategy}
              onChange={event => settings.onStrategyChange(event.target.value as AgentStrategyProfile)}>
              {AI_HINT_STRATEGY_OPTIONS.map(option => (
                <option key={option.profile} value={option.profile}>{option.label}</option>
              ))}
            </select>
          </label>
        )}
      </section>
    </dialog>
  );
}
