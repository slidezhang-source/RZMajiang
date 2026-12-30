import { useState, type FormEvent } from 'react';
import type { LocalGameStartOptions } from '../types/localGame';
import { createRandomSeed, parseRandomSeed } from '../utils/randomSeed';
import { cloneRuleProfile, DEFAULT_RULE_PRESET, resolveRuleProfileGameRules, type RuleProfile } from '../rules/ruleProfiles';
import { loadRuleProfile, saveRuleProfile } from '../rules/ruleProfileStorage';
import { scoringRulesOverrides } from './ScoringRulesEditor';
import {
  chickenRulesOverrides,
} from './ChickenRulesEditor';
import DefaultEditor from './RulesEditorScreen';
import RulesGuidePanel from './RulesGuidePanel';
import styles from './GameStartPanel.module.css';

interface Props {
  RulesEditorScreen?: typeof DefaultEditor;
  onStart: (options: LocalGameStartOptions) => void;
  onOnline?: () => void;
}

export default function GameStartPanel({ onStart, onOnline, RulesEditorScreen = DefaultEditor }: Props) {
  const preview = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('cover');
  const cover = preview === 'paper' || preview === 'lacquer' ? preview : 'ink';
  const [seed, setSeed] = useState(() => String(createRandomSeed()));
  const [seedOpen, setSeedOpen] = useState(false);
  const [ruleProfile, setRuleProfile] = useState<RuleProfile>(
    () => loadRuleProfile() ?? cloneRuleProfile(DEFAULT_RULE_PRESET),
  );
  const [rulesPopup, setRulesPopup] = useState<'editor' | HTMLButtonElement | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedSeed = parseRandomSeed(seed);
    if (parsedSeed === null) {
      setSeedOpen(true);
      return;
    }
    onStart({
      ruleProfileName: ruleProfile.name,
      gameRules: resolveRuleProfileGameRules(ruleProfile),
      humanSeat: 1,
      seed: parsedSeed,
      scoringRules: scoringRulesOverrides(ruleProfile.scoringRules),
      chickenRules: chickenRulesOverrides(ruleProfile.chickenRules),
      ...(ruleProfile.openingExchange ? {openingExchange:ruleProfile.openingExchange} : {}),
    });
  };

  return (
    <main className={styles.lobby} data-cover={cover}>
      <header className={styles.brand}><span>黔中牌室<small>GUIZHOU · MAHJONG</small></span></header>
      <div className={styles.content}>
        <section className={styles.hero}>
          <h1 className={styles.title}>好牌，慢慢来。</h1>
        </section>
        <form aria-label="入座 · 开局" className={styles.panel} onSubmit={handleSubmit}>
          <div className={styles.actions}>
            <div className={styles.startControl}>
              <button className={styles.startButton} type="submit">单机开始</button>
              <button
                className={styles.seedToggle}
                type="button"
                aria-label="设置随机数种子"
                title="设置随机数种子"
                aria-expanded={seedOpen}
                aria-controls="local-seed-settings"
                onClick={() => setSeedOpen(open => !open)}
              >
                <span aria-hidden="true" className={styles.seedDie} />
              </button>
            </div>
            {seedOpen && (
              <div className={styles.seedSettings} id="local-seed-settings">
                <label htmlFor="local-game-seed">
                  <span>随机数种子</span>
                  <small>输入 0–4294967295，可复现同一局牌。</small>
                </label>
                <div className={styles.seedInputRow}>
                  <input
                    id="local-game-seed"
                    name="seed"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={seed}
                    aria-invalid={parseRandomSeed(seed) === null}
                    onChange={event => setSeed(event.target.value)}
                  />
                  <button type="button" onClick={() => setSeed(String(createRandomSeed()))}>随机</button>
                </div>
                {parseRandomSeed(seed) === null && <p className={styles.seedError}>请输入有效的 uint32 整数。</p>}
              </div>
            )}
            {onOnline && <button className={styles.onlineButton} type="button" onClick={onOnline}>联机对战</button>}
          </div>
          <div className={styles.advanced}>
            <div className={styles.ruleActions}>
              <button
                className={styles.rulesButton}
                type="button"
                aria-label="打开规则速查"
                aria-haspopup="dialog"
                onClick={event => setRulesPopup(event.currentTarget)}
              >
                <span><strong>规则速查</strong></span>
              </button>
              <button className={styles.rulesButton} type="button" onClick={() => setRulesPopup('editor')}>
                <span><strong>规则编辑</strong></span>
              </button>
            </div>
          </div>
        </form>
      </div>
      {rulesPopup === 'editor' && (
          <RulesEditorScreen
          profile={ruleProfile}
          onClose={() => setRulesPopup(null)}
          onSave={nextProfile => {
            if (!saveRuleProfile(nextProfile)) throw new Error('无法保存规则，请检查浏览器存储空间');
            setRuleProfile(nextProfile);
            setRulesPopup(null);
          }}
        />
      )}
      {rulesPopup && rulesPopup !== 'editor' && (
        <RulesGuidePanel
          rules={{ ...ruleProfile, gameRules: resolveRuleProfileGameRules(ruleProfile) }}
          ruleName={ruleProfile.name}
          trigger={rulesPopup}
          onClose={() => setRulesPopup(null)}
        />
      )}
    </main>
  );
}
