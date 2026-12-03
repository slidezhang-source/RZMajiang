import { validateGameRules, type GameRules } from '@engine/config/game';
import type { Suit } from '@engine/types/card';
import styles from './GameRulesEditor.module.css';

const modes = [
  ['standard', '标准模式 · 四人'], ['three', '三丁拐 · 三人'], ['two', '二丁拐 · 两人'],
] as const;
const suits: ReadonlyArray<[Suit, string]> = [['wan', '万'], ['tiao', '条'], ['tong', '筒']];

export default function GameRulesEditor({ value, onChange, disabled = false, book = false }: {
  value?: GameRules;
  onChange: (rules: GameRules) => void;
  disabled?: boolean;
  book?: boolean;
}) {
  const rules = validateGameRules(value);
  const tileCount = rules.allowedSuits.length * 36;
  const suitChoices = suits.map(([suit, name]) => {
    const selected = rules.allowedSuits.includes(suit);
    return <label key={suit}>
      <input type="checkbox" checked={selected} disabled={selected && rules.allowedSuits.length === 2}
        onChange={event => onChange({ ...rules, allowedSuits: event.target.checked
          ? [...rules.allowedSuits, suit] : rules.allowedSuits.filter(item => item !== suit) })} />
      <span>{name}</span>
    </label>;
  });
  const missingSuit = <input type="checkbox" aria-label="缺一门" checked={rules.missingSuit}
    onChange={event => onChange({ ...rules, missingSuit: event.target.checked })} />;
  const help = '手牌和碰杠牌凑齐三种花色即为花猪，不能听牌或胡牌。流局按天胡基础分赔付听牌者。';
  const excluded = '未选花色的常鸡和冲锋／责任鸡不参与本局';

  const sea = rules.seaBottom;
  const seaFields = <section className={styles.sea}>
    <label><strong>海底捞月</strong><input type="checkbox" checked={Boolean(sea)}
      onChange={e => onChange({ ...rules, seaBottom: e.target.checked ? { multiplier: 2, mustWin: false } : undefined })} /></label>
    <p>从摸走倒数第 4 张起，自摸和点炮胡的最终牌型分乘以海底倍率。海底抢杠胡必胡。</p>
    <label>海底倍率<input type="number" min="0.01" step="any" disabled={!sea}
      key={sea?.multiplier ?? 'off'} defaultValue={sea?.multiplier ?? 2} onBlur={event => {
        const multiplier = event.target.valueAsNumber;
        if (sea && Number.isFinite(multiplier) && multiplier > 0) onChange({ ...rules, seaBottom: { ...sea, multiplier } });
        else event.target.value = String(sea?.multiplier ?? 2);
      }} /></label>
    <label>海底必胡<input type="checkbox" disabled={!sea} checked={sea?.mustWin ?? false}
      onChange={e => sea && onChange({ ...rules, seaBottom: { ...sea, mustWin: e.target.checked } })} /></label>
  </section>;

  if (book) return <fieldset className={styles.book} disabled={disabled} aria-label="对局设置">
    <section>
      <h3>游戏模式</h3>
      <div className={styles.modes} role="group" aria-label="游戏模式">{modes.map(([mode, name]) =>
        <button type="button" key={mode} aria-pressed={mode === rules.mode}
          onClick={() => onChange({ ...rules, mode })}>{name}</button>)}</div>
    </section>
    <section>
      <div className={styles.suitHeading}><h3>可选花色</h3><small>本局 {tileCount} 张牌</small></div>
      <div className={styles.tiles}>{suitChoices}</div>
      <p>至少选择两种花色{rules.allowedSuits.length === 2 && ' · ' + excluded}</p>
    </section>
    <section className={styles.missing}>
      <div><h3>缺一门</h3><p>{rules.missingSuit ? help : '开启后，手牌和碰杠牌凑齐三种花色不能听牌或胡牌。'}</p></div>
      {missingSuit}
    </section>
    {seaFields}
  </fieldset>;

  return <fieldset className={styles.editor} disabled={disabled}>
    <legend>对局规则</legend>
    <label>游戏模式<select value={rules.mode} onChange={event =>
      onChange({ ...rules, mode: event.target.value as GameRules['mode'] })}>
      {modes.map(([mode, name]) => <option key={mode} value={mode}>{name}</option>)}
    </select></label>
    <label>{missingSuit}缺一门</label>
    {rules.missingSuit && <p>{help}</p>}
    <div className={styles.suits}><span>可选花色</span>{suitChoices}</div>
    {seaFields}
    <p>至少两种花色 · 本局 {tileCount} 张牌{rules.allowedSuits.length === 2 && ' · ' + excluded}</p>
  </fieldset>;
}
