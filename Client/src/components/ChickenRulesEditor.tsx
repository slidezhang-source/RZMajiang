import TileFace from './TileFace';
import { useState } from 'react';
import {
  DEFAULT_CHICKEN_RULES,
  type ChickenRules,
  type ChickenRulesOverrides,
} from '@engine/config/chicken';
import type { ScoringRules } from '@engine/config/scoring';
import { cardEq, cardName, type Card, type Suit } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './ChickenRulesEditor.module.css';

const SUITS: ReadonlyArray<[Suit, string]> = [['wan', '万'], ['tiao', '条'], ['tong', '筒']];

export function defaultEditableChickenRules(): ChickenRules {
  return {
    enabled: { ...DEFAULT_CHICKEN_RULES.enabled },
    changJiCards: DEFAULT_CHICKEN_RULES.changJiCards.map(card => ({ ...card })),
    fanPai: { ...DEFAULT_CHICKEN_RULES.fanPai },
  };
}

export function chickenRulesOverrides(rules: ChickenRules): ChickenRulesOverrides {
  return {
    enabled: { ...rules.enabled },
    changJiCards: rules.changJiCards.map(card => ({ ...card })),
    fanPai: { ...rules.fanPai },
  };
}

interface Props {
  value: ChickenRules;
  scoringRules: ScoringRules;
  onChange: (value: ChickenRules) => void;
  onScoringChange: (value: ScoringRules) => void;
  onReset: () => void;
}

function RuleToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className={styles.toggle} onClick={event => event.stopPropagation()}>
    <input aria-label={`启用${label}`} type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
    <span aria-hidden="true" />
  </label>;
}

function ScoreInput({ label, unit, value, enabled, onChange }: {
  label: string; unit: '分' | '倍'; value: number; enabled: boolean; onChange: (value: number) => void;
}) {
  const [inputValue, setInputValue] = useState(() => Number.isNaN(value) ? '' : String(value));

  return <span className={styles.inputShell} onClick={event => event.stopPropagation()}>
    <input aria-label={`${label}${unit}`} disabled={!enabled} type="text" inputMode="decimal" value={inputValue}
      onChange={event => {
        setInputValue(event.target.value);
        const nextValue = event.target.value.trim() === '' ? Number.NaN : Number(event.target.value);
        onChange(nextValue);
      }} />
    <small>{unit}</small>
  </span>;
}

export default function ChickenRulesEditor({ value, scoringRules, onChange, onScoringChange, onReset }: Props) {
  const setEnabled = (key: keyof ChickenRules['enabled'], enabled: boolean) => onChange({
    ...value, enabled: { ...value.enabled, [key]: enabled },
  });
  const setJiScore = (key: keyof ScoringRules['ji'], score: number) => onScoringChange({
    ...scoringRules, ji: { ...scoringRules.ji, [key]: score },
  });
  const toggleChangJi = (target: Card) => {
    const selected = value.changJiCards.some(card => cardEq(card, target));
    onChange({ ...value, changJiCards: selected
      ? value.changJiCards.filter(card => !cardEq(card, target))
      : [...value.changJiCards, target] });
  };

  return (
    <section className={styles.editor} aria-label="捉鸡规则">
      <header className={styles.header}>
        <div><small>勾选后规则才会参与本局判定与计分</small></div>
        <button type="button" onClick={onReset}>恢复默认</button>
      </header>

      <div className={`${styles.ruleCard} ${styles.changJiCard}`}>
        <div className={styles.ruleSummary}>
          <RuleToggle label="常鸡" checked={value.enabled.changJi} onChange={checked => setEnabled('changJi', checked)} />
          <span className={styles.ruleName}><strong>常鸡</strong><small>已选 {value.changJiCards.length} 种牌</small></span>
          <ScoreInput label="常鸡" unit="分" enabled={value.enabled.changJi} value={scoringRules.ji.changJiScore} onChange={score => setJiScore('changJiScore', score)} />
        </div>
        <div className={styles.collapsible}>
          <div className={styles.tilePicker}>{SUITS.map(([suit, suitName]) => (
            <div className={styles.suitRow} key={suit}><span>{suitName}</span><div>
              {Array.from({ length: 9 }, (_, index) => ({ suit, rank: index + 1 } as Card)).map(card => {
                const selected = value.changJiCards.some(candidate => cardEq(candidate, card));
                return <button key={`${card.suit}-${card.rank}`} type="button" className={selected ? styles.selectedTile : ''}
                  aria-label={`${selected ? '取消' : '选择'}${cardName(card)}为常鸡`} aria-pressed={selected} onClick={() => toggleChangJi(card)}>
                  <TileFace src={tileImage(card)} alt="" draggable={false} />
                </button>;
              })}
            </div></div>
          ))}</div>
          <p className={styles.help}>所选牌参与常鸡、冲锋鸡和责任鸡判定。</p>
        </div>
      </div>

      <div className={`${styles.ruleCard} ${styles.fanPaiCard}`}>
        <div className={styles.ruleSummary}>
          <RuleToggle label="翻牌鸡" checked={value.enabled.fanPaiJi} onChange={checked => setEnabled('fanPaiJi', checked)} />
          <span className={styles.ruleName}><strong>翻牌鸡</strong><small>默认取翻牌的 +1</small></span>
          <ScoreInput label="翻牌鸡" unit="分" enabled={value.enabled.fanPaiJi} value={scoringRules.ji.fanPaiJiScore} onChange={score => setJiScore('fanPaiJiScore', score)} />
        </div>
        <div className={styles.collapsible}>
          <div className={styles.options}>
            <label><input type="checkbox" checked={value.fanPai.benJi} onChange={event => onChange({ ...value, fanPai: { ...value.fanPai, benJi: event.target.checked } })} /><span><strong>本鸡</strong><small>翻出的牌本身也算翻牌鸡</small></span></label>
            <label><input type="checkbox" checked={value.fanPai.shangXiaJi} onChange={event => onChange({ ...value, fanPai: { ...value.fanPai, shangXiaJi: event.target.checked } })} /><span><strong>上下鸡</strong><small>默认 +1 之外，再加入 -1</small></span></label>
          </div>
          <p className={styles.help}>点数按同花色循环：九的 +1 是一，一的 -1 是九。</p>
        </div>
      </div>

      <div className={styles.ruleCardRow}>
        <RuleToggle label="金鸡" checked={value.enabled.jinJi} onChange={checked => setEnabled('jinJi', checked)} />
        <span className={styles.ruleName}><strong>金鸡</strong><small>常鸡与翻牌鸡重合时生效</small></span>
        <ScoreInput label="金鸡" unit="倍" enabled={value.enabled.jinJi} value={scoringRules.ji.jinJiMultiplier} onChange={score => setJiScore('jinJiMultiplier', score)} />
      </div>
      <div className={styles.ruleCardRow}>
        <RuleToggle label="跟冲" checked={value.enabled.followChong} onChange={checked => setEnabled('followChong', checked)} />
        <span className={styles.ruleName}><strong>跟冲</strong><small>每名玩家第一次打出的常鸡（未被碰杠、且非碰后/杠后）也算一次冲锋鸡</small></span>
      </div>
      <div className={styles.ruleCardRow}>
        <RuleToggle label="冲锋鸡 / 责任鸡" checked={value.enabled.chongFengJi} onChange={checked => setEnabled('chongFengJi', checked)} />
        <span className={styles.ruleName}><strong>冲锋鸡 / 责任鸡</strong><small>首张常鸡的奖励与责任倍率</small></span>
        <ScoreInput label="冲锋鸡 / 责任鸡" unit="倍" enabled={value.enabled.chongFengJi} value={scoringRules.ji.chongFengJiMultiplier} onChange={score => setJiScore('chongFengJiMultiplier', score)} />
      </div>
    </section>
  );
}
