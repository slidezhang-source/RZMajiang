import TileFace from './TileFace';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { cardName } from '@engine/types/card';
import {
  getRuleGuideGroups, RULE_GUIDE_DENSITY_KEY, type RuleContext, type RuleGuideEntry, type RuleGuideGroupId,
} from '../rules/ruleGuide';
import { tileBack, tileImage } from '../utils/tileMap';
import styles from './RulesGuidePanel.module.css';
import shell from './dialogShell.module.css';

interface Props {
  rules: Partial<RuleContext>;
  ruleName: string;
  trigger: HTMLButtonElement;
  onClose: () => void;
}

function RuleTiles({ example }: { example: RuleGuideEntry['example'] }) {
  const remainingHighlights = [...(example.highlight ?? [])];
  // 同牌面重复时，从最后一张起描边，保留胡张和被碰牌的视觉位置。
  const highlighted = example.tiles.map(() => false);
  for (let index = example.tiles.length - 1; index >= 0 && remainingHighlights.length > 0; index--) {
    const { suit, rank } = example.tiles[index];
    const highlight = remainingHighlights.findIndex(card => card.suit === suit && card.rank === rank);
    if (highlight < 0) continue;
    highlighted[index] = true;
    remainingHighlights.splice(highlight, 1);
  }

  return (
    <div className={styles.tiles}>
      {example.backCount
        ? Array.from({ length: example.backCount }, (_, index) => <TileFace key={index} src={tileBack()} alt="牌背" />)
        : example.tiles.map((card, index) => (
          <TileFace key={index} src={tileImage(card)} alt={cardName(card)} data-highlight={highlighted[index] || undefined} />
        ))}
    </div>
  );
}

export default function RulesGuidePanel({ rules, ruleName, trigger, onClose }: Props) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [guide] = useState(() => ({ groups: getRuleGuideGroups(rules), ruleName }));
  const [selected, setSelected] = useState<RuleGuideGroupId>('pattern');
  const [detailed, setDetailed] = useState(() => {
    try { return window.localStorage.getItem(RULE_GUIDE_DENSITY_KEY) === 'detail'; }
    catch { return false; }
  });
  const group = guide.groups.find(group => group.id === selected) ?? guide.groups[0];

  useEffect(() => {
    const dialog = dialogRef.current!;
    const { style } = document.body;
    const previousOverflow = style.overflow;
    dialog.showModal();
    style.overflow = 'hidden';
    titleRef.current?.focus();
    return () => {
      dialog.close();
      style.overflow = previousOverflow;
      trigger.focus();
    };
  }, [trigger]);

  function selectGroup(next: RuleGuideGroupId) {
    setSelected(next);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }

  function switchDensity(showDetails: boolean) {
    if (showDetails === detailed) return;
    setDetailed(showDetails);
    try { window.localStorage.setItem(RULE_GUIDE_DENSITY_KEY, showDetails ? 'detail' : 'brief'); }
    catch { /* 存储不可用时仍可切换当前面板。 */ }
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const offset = event.key === 'ArrowLeft' ? -1 : 1;
    const next = guide.groups[(index + offset + guide.groups.length) % guide.groups.length];
    selectGroup(next.id);
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-group="${next.id}"]`)?.focus();
  }

  function trapFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([tabindex="-1"]), [role="tabpanel"]',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey ? active === first || active === titleRef.current : active === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return (
    <dialog
      className={`${shell.theme} ${shell.surface} ${shell.nativeBackdrop} ${styles.dialog}`}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={trapFocus}
    >
      <div className={styles.panel}>
        <header className={`${shell.header} ${styles.header}`}>
          <div className={styles.heading}>
            <h2 id={`${id}-title`} className={shell.title} ref={titleRef} tabIndex={-1}>规则速查</h2>
            <span>{guide.ruleName}</span>
          </div>
          <div className={styles.viewSwitch} role="group" aria-label="规则显示方式">
            <button type="button" aria-pressed={!detailed} onClick={() => switchDensity(false)}>简略</button>
            <button type="button" aria-pressed={detailed} onClick={() => switchDensity(true)}>详细</button>
          </div>
          <button type="button" className={styles.close} aria-label="关闭规则速查" onClick={onClose}>×</button>
        </header>
        <div className={styles.tabs} role="tablist" aria-label="规则分组">
          {guide.groups.map(({ id: groupId, label }, index) => (
            <button
              key={groupId}
              id={`${id}-${groupId}`}
              data-group={groupId}
              type="button"
              role="tab"
              tabIndex={group.id === groupId ? 0 : -1}
              aria-selected={group.id === groupId}
              aria-controls={`${id}-content`}
              onClick={() => selectGroup(groupId)}
              onKeyDown={event => moveTab(event, index)}
            >{label}</button>
          ))}
        </div>
        <div
          id={`${id}-content`}
          ref={contentRef}
          className={styles.content}
          role="tabpanel"
          aria-labelledby={`${id}-${group.id}`}
          tabIndex={0}
        >
          <ul className={styles.entries} role="list">
            {group.entries.map(entry => (
              <li key={entry.id} className={styles.entry}>
                <div className={styles.entryHead}>
                  <h3>{entry.title}</h3>
                  {entry.scoreLabel && <span>{entry.scoreLabel}</span>}
                </div>
                <p>{entry.summary}</p>
                <figure>
                  <RuleTiles example={entry.example} />
                  <figcaption>{entry.example.caption}</figcaption>
                </figure>
                {detailed && <ul aria-label="细则">{entry.details.map(detail => <li key={detail}>{detail}</li>)}</ul>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
