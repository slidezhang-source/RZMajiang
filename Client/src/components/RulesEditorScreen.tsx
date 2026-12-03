import GameRulesEditor from './GameRulesEditor';
import { validateGameExchange } from '@engine/config/game';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createChickenRules, validateChickenRules } from '@engine/config/chicken';
import { validateOpeningExchange } from '@engine/config/exchange';
import { validateScoringRules } from '@engine/config/scoring';
import {
  DEFAULT_RULE_PRESET,
  RULE_PRESETS,
  cloneRuleProfile,
  matchingRulePreset,
  parseRuleProfile,
  resolveRuleProfileGameRules,
  serializeRuleProfile,
  type RuleProfile,
} from '../rules/ruleProfiles';
import ChickenRulesEditor from './ChickenRulesEditor';
import ExchangeRulesEditor from './ExchangeRulesEditor';
import ScoringRulesEditor from './ScoringRulesEditor';
import styles from './RulesEditorScreen.module.css';

const chapters = ['对局规则', '开局换牌', '计分规则', '鸡牌规则'] as const;
type Chapter = typeof chapters[number];

interface Props {
  profile: RuleProfile;
  onSave: (profile: RuleProfile) => void;
  onClose: () => void;
}

export default function RulesEditorScreen({ profile, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<RuleProfile>(() => cloneRuleProfile(profile));
  const [lockedPresetId, setLockedPresetId] = useState<string | null>(
    () => matchingRulePreset(profile)?.id ?? null,
  );
  const [chapter, setChapter] = useState<Chapter>('对局规则');
  const dialog = useRef<HTMLDialogElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('');
  const [editorRevision, setEditorRevision] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const lockedPreset = RULE_PRESETS.find(preset => preset.id === lockedPresetId);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const applyPreset = (preset: (typeof RULE_PRESETS)[number]) => {
    setDraft(cloneRuleProfile(preset));
    setEditorRevision(revision => revision + 1);
    setLockedPresetId(preset.id);
    setMessage('');
  };

  const copyPreset = () => {
    const custom = cloneRuleProfile(draft);
    setDraft({ ...custom, name: `${custom.name} · 自定义` });
    setLockedPresetId(null);
    setMessage('已复制为自定义规则，可以修改全部选项');
  };

  const importRules = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const imported = parseRuleProfile(await file.text());
      setDraft(imported);
      setEditorRevision(revision => revision + 1);
      const importedPreset = matchingRulePreset(imported);
      setLockedPresetId(importedPreset?.id ?? null);
      setMessage(importedPreset
        ? `已导入内置预制“${imported.name}”，复制后才能修改`
        : `已导入“${imported.name}”`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '规则导入失败');
    }
  };

  const exportRules = () => {
    const blob = new Blob([serializeRuleProfile(draft)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${draft.name.replace(/[^\p{L}\p{N}-]+/gu, '-') || 'mahjong-rules'}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage('规则文件已导出');
  };

  const saveRules = () => {
    try {
      const name = draft.name.trim();
      if (!name) throw new Error('规则名称不能为空');
      const gameRules = resolveRuleProfileGameRules(draft);
      const openingExchange = validateOpeningExchange(draft.openingExchange);
      validateGameExchange(gameRules, openingExchange);
      onSave({
        ...draft,
        name,
        scoringRules: validateScoringRules(draft.scoringRules),
        chickenRules: validateChickenRules(draft.chickenRules),
        ...(draft.gameRules ? { gameRules } : {}),
        openingExchange,
      });
    } catch (error) {
      setMessage(error instanceof Error ? `保存失败：${error.message}` : '保存失败：规则数据无效');
    }
  };

  return (
    <dialog ref={dialog} className={styles.book} aria-labelledby="rules-title"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <div className={styles.screen}>
        <aside className={styles.sidebar}>
          <div className={styles.brand}>黔中牌室<small>GUIZHOU · MAHJONG</small></div>
          <h1 id="rules-title">规则编辑</h1>
          <nav aria-label="规则章节">
            {chapters.map(item => (
              <button key={item} type="button" aria-current={chapter === item ? 'page' : undefined}
                onClick={() => {
                  setChapter(item);
                  paper.current?.scrollTo(0, 0);
                }}>{item}</button>
            ))}
          </nav>
        </aside>

        <div className={styles.right}>
          <div ref={paper} className={styles.paper}>
            <header className={styles.topbar}>
              <div className={styles.state}>
                <span>{lockedPreset ? '只读预制' : '自定义规则'}</span>
                {lockedPreset && <button type="button" onClick={copyPreset}>复制为自定义规则</button>}
              </div>
              <div className={styles.actions}>
                <input ref={fileInput} hidden type="file" accept="application/json,.json" onChange={importRules} />
                <button type="button" onClick={() => fileInput.current?.click()}>导入</button>
                <button type="button" onClick={exportRules}>导出</button>
                <button type="button" className={styles.close} aria-label="关闭规则编辑" onClick={onClose}>×</button>
              </div>
            </header>
            <div className={styles.profile}>
              <label>切换预制规则
                <select value={lockedPresetId ?? ''} onChange={event => {
                  const preset = RULE_PRESETS.find(item => item.id === event.target.value);
                  if (preset) applyPreset(preset);
                }}>
                  <option disabled value="">选择预制</option>
                  {RULE_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                </select>
              </label>
              <label>规则名称<input value={draft.name} disabled={Boolean(lockedPreset)} maxLength={40}
                onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
            </div>
            <h2>{chapter}</h2>
            <fieldset className={styles.fields} disabled={Boolean(lockedPreset)} aria-label={chapter}>
              <div hidden={chapter !== '对局规则'}>
                <GameRulesEditor book value={resolveRuleProfileGameRules(draft)}
                  onChange={gameRules => setDraft({ ...draft, schemaVersion: 3, gameRules })} />
              </div>
              <div hidden={chapter !== '开局换牌'}>
                <ExchangeRulesEditor book value={draft.openingExchange} onChange={openingExchange =>
                  setDraft({ ...draft, schemaVersion: draft.gameRules ? 3 : 2, openingExchange })} />
              </div>
              <div hidden={chapter !== '计分规则'}>
                <ScoringRulesEditor key={editorRevision} value={draft.scoringRules}
                  onChange={scoringRules => setDraft({ ...draft, scoringRules })} />
              </div>
              <div hidden={chapter !== '鸡牌规则'}>
                <ChickenRulesEditor
                  key={`chicken-${editorRevision}`}
                  value={draft.chickenRules}
                  scoringRules={draft.scoringRules}
                  onChange={next => setDraft({ ...draft, chickenRules: next })}
                  onScoringChange={next => setDraft({ ...draft, scoringRules: next })}
                  onReset={() => {
                    setDraft({
                      ...draft,
                      chickenRules: createChickenRules(DEFAULT_RULE_PRESET.chickenRules),
                      scoringRules: { ...draft.scoringRules, ji: { ...DEFAULT_RULE_PRESET.scoringRules.ji } },
                    });
                    setEditorRevision(revision => revision + 1);
                  }}
                />
              </div>
            </fieldset>
          </div>

          <footer className={styles.footer}>
            <span role="status">{message}</span>
            <div>
              <button type="button" onClick={onClose}>取消</button>
              <button type="button" className={styles.saveButton} disabled={!draft.name.trim()} onClick={saveRules}>
                {lockedPreset ? '使用此预制规则' : '保存规则'}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </dialog>
  );
}
