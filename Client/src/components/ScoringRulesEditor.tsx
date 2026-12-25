import { useState } from 'react';
import {
  DEFAULT_TIER_SCORES,
  DEFAULT_SCORING_RULES,
  type PatternScoreKey,
  type ScoringRules,
  type ScoringRulesOverrides,
} from '@engine/config/scoring';
import type { GangType, SpecialHu } from '@engine/types/game';
import styles from './ScoringRulesEditor.module.css';

const PATTERN_FIELDS: ReadonlyArray<[PatternScoreKey, string]> = [
  ['normal', '小牌'],
  ['da_dui_zi', '大对子'],
  ['qing_yi_se', '清一色 / 单吊'],
  ['qi_dui', '七对'],
  ['long_qi_dui', '龙七对'],
  ['tian_di_hu', '天胡 / 地胡'],
  ['bao_ting_hu', '报听胡 / 杀报胡'],
];

const SPECIAL_FIELDS: ReadonlyArray<[SpecialHu, string]> = [
  ['qiang_gang', '抢杠胡'], ['gang_shang_hua', '杠上花'],
  ['gang_shang_pao', '杠上炮'], ['tong_xing_zheng', '通行证'],
];
const GANG_FIELDS: ReadonlyArray<[GangType, string]> = [
  ['ming', '明杠'], ['an', '暗杠'], ['bu', '补杠'],
];
export function defaultEditableScoringRules(): ScoringRules {
  return {
    schemaVersion: 3,
    scoringMode: DEFAULT_SCORING_RULES.scoringMode,
    tierScores: [...DEFAULT_TIER_SCORES],
    patternScores: { ...DEFAULT_SCORING_RULES.patternScores },
    specialHuMultipliers: { ...DEFAULT_SCORING_RULES.specialHuMultipliers },
    suGuaDouMultiplier: DEFAULT_SCORING_RULES.suGuaDouMultiplier,
    enabledPatterns: { ...DEFAULT_SCORING_RULES.enabledPatterns },
    ji: { ...DEFAULT_SCORING_RULES.ji },
    gangScores: { ...DEFAULT_SCORING_RULES.gangScores },
  };
}

export function scoringRulesOverrides(rules: ScoringRules): ScoringRulesOverrides {
  return {
    ...(rules.fixedScores && { fixedScores: { ...rules.fixedScores } }),
    ...(rules.suGuaDouEnabled !== undefined && { suGuaDouEnabled: rules.suGuaDouEnabled }),
    scoringMode: rules.scoringMode,
    tierScores: [...rules.tierScores],
    patternScores: { ...rules.patternScores },
    specialHuMultipliers: { ...rules.specialHuMultipliers },
    suGuaDouMultiplier: rules.suGuaDouMultiplier,
    enabledPatterns: { ...rules.enabledPatterns },
    ji: { ...rules.ji },
    gangScores: { ...rules.gangScores },
  };
}

interface Props { value: ScoringRules; onChange: (value: ScoringRules) => void; showOptions?: boolean; }

function ScoreInput({ label, unit, value, onChange }: {
  label: string; unit: string; value: number; onChange: (value: number) => void;
}) {
  const [inputValue, setInputValue] = useState(() => Number.isNaN(value) ? '' : String(value));

  return (
    <label className={styles.scoreField}>
      <span>{label}</span>
      <span className={styles.inputShell}>
        <input aria-label={`${label}${unit}`} type="text" inputMode="decimal" value={inputValue}
          onChange={event => {
            setInputValue(event.target.value);
            const nextValue = event.target.value.trim() === '' ? Number.NaN : Number(event.target.value);
            onChange(nextValue);
          }} />
        <small>{unit}</small>
      </span>
    </label>
  );
}

export function ScoringModeEditor({value,onChange}: Props) {
  return (<div className={`${styles.group} ${styles.modeGroup}`}>
        <h3>牌型分模式</h3>
        <div className={styles.modeSwitch} role="group" aria-label="牌型分模式">
          <button type="button" aria-pressed={value.scoringMode === 'detailed'}
            onClick={() => onChange({ ...value, scoringMode: 'detailed' })}>详细模式</button>
          <button type="button" aria-pressed={value.scoringMode === 'simple'}
            onClick={() => onChange({ ...value, scoringMode: 'simple' })}>简要模式</button>
        </div>
        <p className={styles.note}>{value.scoringMode === 'simple'
          ? '累计最高按8阶封顶；鸡分、杠分另计。'
          : '配置基础分、特殊胡倍率与素瓜豆倍率。'}</p>
      </div>);
}

export function OptionalPatternsEditor({value,onChange}: Props) {
  return <div className={`${styles.group} ${styles.optionalGroup}`}>
    <h3>可选牌型</h3>
    <label className={styles.toggleField}>
      <input aria-label="启用地龙" type="checkbox" checked={value.enabledPatterns.diLong}
        onChange={event => onChange({...value,enabledPatterns:{...value.enabledPatterns,diLong:event.target.checked}})} />
      <span><strong>地龙</strong><small>{value.scoringMode === 'simple'
        ? '地龙计3阶；与清一色同时成立时共计5阶'
        : '碰一次且未杠，五对单听所碰牌；分值跟随龙七对'}</small></span>
    </label>
  </div>;
}

export default function ScoringRulesEditor({ value, onChange, showOptions = true }: Props) {
  const updatePattern = (key: PatternScoreKey, score: number) => onChange({
    ...value, patternScores: { ...value.patternScores, [key]: score },
  });
  const updateSpecial = (key: SpecialHu, score: number) => onChange({
    ...value, specialHuMultipliers: { ...value.specialHuMultipliers, [key]: score },
  });
  const updateGang = (key: GangType, score: number) => onChange({
    ...value, gangScores: { ...value.gangScores, [key]: score },
  });
  const updateTier = (tier: number, score: number) => {
    const tierScores = [...value.tierScores];
    tierScores[tier] = score;
    onChange({ ...value, tierScores: tierScores as unknown as ScoringRules['tierScores'] });
  };

  return (
    <section className={styles.editor} aria-label="计分规则">
      {showOptions && <ScoringModeEditor value={value} onChange={onChange} />}
      {value.scoringMode === 'detailed' ? <>
      <div className={`${styles.group} ${styles.baseGroup}`}>
        <h3>胡牌基础分</h3>
        <div className={styles.grid}>{PATTERN_FIELDS.map(([key, label]) => (
          <ScoreInput key={key} label={label} unit="分" value={value.patternScores[key]} onChange={score => updatePattern(key, score)} />
        ))}</div>
      </div>
      <div className={`${styles.group} ${styles.specialGroup}`}>
        <h3>特殊胡倍率</h3>
        <div className={styles.grid}>
          {SPECIAL_FIELDS.map(([key, label]) => <ScoreInput key={key} label={label} unit="倍" value={value.specialHuMultipliers[key]} onChange={score => updateSpecial(key, score)} />)}
          <ScoreInput label="素瓜豆" unit="倍" value={value.suGuaDouMultiplier} onChange={suGuaDouMultiplier => onChange({ ...value, suGuaDouMultiplier })} />
        </div>
      </div>
      </> : <div className={`${styles.group} ${styles.tierGroup}`}>
        <h3>阶分</h3>
        <div className={styles.grid}>{value.tierScores.map((score, tier) => (
          <ScoreInput key={tier} label={`${tier}阶`} unit="分" value={score}
            onChange={next => updateTier(tier, next)} />
        ))}</div>
      </div>}
      {showOptions && <OptionalPatternsEditor value={value} onChange={onChange} />}
      <div className={`${styles.group} ${styles.gangGroup}`}>
        <h3>杠分</h3>
        <div className={styles.grid}>
          {GANG_FIELDS.map(([key, label]) => <ScoreInput key={key} label={label} unit="分" value={value.gangScores[key]} onChange={score => updateGang(key, score)} />)}
        </div>
      </div>
    </section>
  );
}
