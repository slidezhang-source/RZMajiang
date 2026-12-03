import type { OpeningExchangeRules } from '@engine/config/exchange';
import styles from './ExchangeRulesEditor.module.css';

const DEFAULT_EXCHANGE: OpeningExchangeRules = {
  mode: 'equal',
  count: 3,
  sameSuit: true,
  source: 'players',
};

export default function ExchangeRulesEditor({ value, onChange, disabled = false, book = false }: {
  value?: OpeningExchangeRules | null;
  onChange: (value: OpeningExchangeRules | null) => void;
  disabled?: boolean;
  book?: boolean;
}) {
  const enabled = Boolean(value);
  const rules = value ?? DEFAULT_EXCHANGE;
  const count = rules.mode === 'equal' ? rules.count : rules.maxCount;
  const max = rules.mode === 'equal' ? (rules.sameSuit ? 5 : 13) : 14;
  const controlsDisabled = disabled || !enabled;

  const setCount = (nextCount: number) => {
    if (!value) return;
    const minimum = value.mode === 'equal' ? 1 : 0;
    const bounded = Math.max(minimum, Math.min(max, Math.round(nextCount) || 0));
    onChange(value.mode === 'equal'
      ? { ...value, count: bounded }
      : { ...value, maxCount: bounded });
  };

  return (
    <section className={`${styles.editor} ${book ? styles.book : ''}`} aria-label="开局换牌规则">
      <header className={styles.header}>
        <span className={styles.ruleName}>
          <strong>{book ? '启用开局换牌' : '开局换牌'}</strong>
        </span>
        <label className={styles.toggle}>
          <input
            aria-label="启用开局换牌"
            type="checkbox"
            checked={enabled}
            disabled={disabled}
            onChange={event => onChange(event.target.checked ? { ...DEFAULT_EXCHANGE } : null)}
          />
          <span aria-hidden="true" />
        </label>
      </header>

      {book && !enabled && <p className={styles.help}>关闭后，本局跳过开局换牌。</p>}
      {(book || enabled) && <div className={styles.ruleCard} aria-disabled={controlsDisabled}>
        <label className={styles.field}>
          <span><strong>换牌模式</strong></span>
          <select
            aria-label="换牌模式"
            disabled={controlsDisabled}
            value={rules.mode}
            onChange={event => {
              if (!value) return;
              onChange(event.target.value === 'equal'
                ? {
                    mode: 'equal',
                    count: Math.max(1, Math.min(value.sameSuit ? 5 : 13, count)),
                    sameSuit: value.sameSuit,
                    source: 'wall',
                  }
                : { mode: 'free', maxCount: count, sameSuit: value.sameSuit, source: 'wall' });
            }}
          >
            <option value="equal">等量换牌</option>
            <option value="free">自由换牌</option>
          </select>
        </label>

        <label className={styles.field}>
          <span>
            <strong>{rules.mode === 'equal' ? '换牌数量' : '最多换牌数量'}</strong>
            {rules.mode === 'free' && <small>可选择不换牌</small>}
          </span>
          <span className={styles.inputShell}>
            <input
              aria-label={rules.mode === 'equal' ? '换牌数量' : '最多换牌数量'}
              type="number"
              min={rules.mode === 'equal' ? 1 : 0}
              max={max}
              step="1"
              value={count}
              disabled={controlsDisabled}
              onChange={event => setCount(Number(event.target.value))}
            />
            <small>张</small>
          </span>
        </label>

        <label className={styles.optionField}>
          <input
            type="checkbox"
            checked={rules.sameSuit}
            disabled={controlsDisabled}
            onChange={event => {
              if (!value) return;
              onChange(value.mode === 'equal'
                ? { ...value, sameSuit: event.target.checked, count: Math.min(event.target.checked ? 5 : 13, value.count) }
                : { ...value, sameSuit: event.target.checked });
            }}
          />
          <span><strong>要求同花色</strong><small>等量且同花色时最多 5 张</small></span>
        </label>

        <label className={styles.field}>
          <span><strong>换牌来源</strong><small>{rules.mode === 'equal' ? '玩家互换会随机选择顺／逆时针／对家' : '自由换牌只能从牌墙递补'}</small></span>
          <select
            aria-label="换牌来源"
            disabled={controlsDisabled || rules.mode === 'free'}
            value={rules.source}
            onChange={event => {
              if (value?.mode === 'equal') onChange({ ...value, source: event.target.value as 'players' | 'wall' });
            }}
          >
            <option value="wall">牌墙递补</option>
            {rules.mode === 'equal' && <option value="players">玩家互换</option>}
          </select>
        </label>

        <p className={styles.help}>牌墙递补后，换出的牌放回牌墙末尾。</p>
      </div>}
    </section>
  );
}
