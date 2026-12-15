// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChickenRules } from '@engine/config/chicken';
import { getPatternScore } from '@engine/config/scoring';
import { RULE_GUIDE_DENSITY_KEY, RULE_GUIDE_ENTRIES, type RuleContext } from '../rules/ruleGuide';
import { DEFAULT_RULE_PRESET, resolveRuleProfileGameRules, RULE_PRESETS } from '../rules/ruleProfiles';
import RulesGuidePanel from './RulesGuidePanel';

const defaultRules = { ...DEFAULT_RULE_PRESET, gameRules: resolveRuleProfileGameRules(DEFAULT_RULE_PRESET) };
let container: HTMLDivElement;
let trigger: HTMLButtonElement;
let root: Root;

function renderGuide(rules: Partial<RuleContext> = defaultRules, ruleName = DEFAULT_RULE_PRESET.name) {
  act(() => root.render(<RulesGuidePanel
    rules={rules} ruleName={ruleName} trigger={trigger}
    onClose={() => root.render(null)}
  />));
  return container.querySelector('dialog')!;
}

function click(element: HTMLElement) {
  act(() => element.click());
}

function key(element: HTMLElement, key: string, shiftKey = false) {
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  act(() => element.dispatchEvent(event));
  return event.defaultPrevented;
}

function tabs(dialog: HTMLDialogElement) {
  return [...dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
}

function button(dialog: HTMLDialogElement, text: string) {
  return [...dialog.querySelectorAll('button')].find(item => item.textContent === text)!;
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // jsdom lacks showModal; real focus navigation and the top layer are also checked in Chromium.
  const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
  restoreDialog = () => {
    for (const [name, original] of [['showModal', showModal], ['close', close]] as const) {
      if (original) Object.defineProperty(HTMLDialogElement.prototype, name, original);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
  };
  container = document.createElement('div');
  trigger = document.createElement('button');
  document.body.append(trigger, container);
  root = createRoot(container);
  trigger.focus();
});

let restoreDialog: () => void;

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  trigger.remove();
  restoreDialog();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('规则速查面板', () => {
  it('默认牌型与简略，箭头切组并把内容滚回顶部', () => {
    const dialog = renderGuide();
    const [basic, patterns, chicken, special] = tabs(dialog);
    expect(dialog.open).toBe(true);
    expect(document.activeElement?.textContent).toBe('规则速查');
    expect(document.body.style.overflow).toBe('hidden');
    expect([basic, patterns, chicken, special].map(tab => tab.textContent)).toEqual(['基础', '牌型', '捉鸡', '特殊']);
    expect(patterns.getAttribute('aria-selected')).toBe('true');
    const content = dialog.querySelector<HTMLElement>('[role="tabpanel"]')!;
    expect(content.getAttribute('aria-labelledby')).toBe(patterns.id);
    expect(patterns.getAttribute('aria-controls')).toBe(content.id);
    content.scrollTop = 120;
    patterns.focus();
    expect(key(patterns, 'ArrowRight')).toBe(true);
    expect(chicken.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(chicken);
    expect(content.scrollTop).toBe(0);
    key(chicken, 'ArrowLeft');
    expect(patterns.getAttribute('aria-selected')).toBe('true');
    content.scrollTop = 120;
    click(basic);
    expect(basic.getAttribute('aria-selected')).toBe('true');
    expect(content.scrollTop).toBe(0);
  });

  it('正向和反向 Tab 循环，Esc 关闭并恢复入口焦点与页面滚动', () => {
    const dialog = renderGuide();
    const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), [role="tabpanel"]')];
    focusable[0].focus();
    // jsdom 不实现浏览器默认 Tab，手动补上默认移动后检查循环。
    for (let i = 0; i < 20; i++) {
      const active = document.activeElement as HTMLElement;
      if (!key(active, 'Tab')) focusable[focusable.indexOf(active) + 1]?.focus();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    focusable[0].focus();
    expect(key(focusable[0], 'Tab', true)).toBe(true);
    expect(document.activeElement).toBe(focusable.at(-1));
    act(() => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(container.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe('');
  });

  it('切简略与详细保留当前分组、重置滚动，重开记忆显示密度', () => {
    let dialog = renderGuide();
    click(tabs(dialog)[2]);
    const content = dialog.querySelector<HTMLElement>('[role="tabpanel"]')!;
    content.scrollTop = 120;
    expect(dialog.querySelectorAll('[aria-label="细则"]')).toHaveLength(0);
    click(button(dialog, '详细'));
    expect(localStorage.getItem(RULE_GUIDE_DENSITY_KEY)).toBe('detail');
    expect(content.scrollTop).toBe(0);
    expect(tabs(dialog)[2].getAttribute('aria-selected')).toBe('true');
    expect(button(dialog, '详细').getAttribute('aria-pressed')).toBe('true');
    expect([...dialog.querySelectorAll('[aria-label="细则"]')].map(list => list.children.length))
      .toEqual(RULE_GUIDE_ENTRIES.filter(entry => entry.group === 'chicken').map(entry => entry.details.length));
    content.scrollTop = 120;
    click(button(dialog, '简略'));
    expect(localStorage.getItem(RULE_GUIDE_DENSITY_KEY)).toBe('brief');
    expect(content.scrollTop).toBe(0);
    expect(dialog.querySelectorAll('[aria-label="细则"]')).toHaveLength(0);
    click(button(dialog, '详细'));
    click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
    dialog = renderGuide();
    expect(button(dialog, '详细').getAttribute('aria-pressed')).toBe('true');
    expect(tabs(dialog)[1].getAttribute('aria-selected')).toBe('true');
    click(dialog);
    expect(container.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('非法密度与存储不可用都回落简略，仍可切换', () => {
    localStorage.setItem(RULE_GUIDE_DENSITY_KEY, 'unknown');
    let dialog = renderGuide();
    expect(button(dialog, '简略').getAttribute('aria-pressed')).toBe('true');
    click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
    const inaccessibleStorage = () => { throw new DOMException('Blocked', 'SecurityError'); };
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(inaccessibleStorage);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(inaccessibleStorage);
    try {
      dialog = renderGuide();
      expect(button(dialog, '简略').getAttribute('aria-pressed')).toBe('true');
      click(button(dialog, '详细'));
      expect(button(dialog, '详细').getAttribute('aria-pressed')).toBe('true');
      click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
      expect(button(renderGuide(), '简略').getAttribute('aria-pressed')).toBe('true');
    } finally {
      read.mockRestore();
      write.mockRestore();
    }
  });

  it('只有显示密度可写入，面板没有规则编辑控件', () => {
    localStorage.setItem('rz-mahjong-rule-profile', '现有规则数据');
    const dialog = renderGuide();
    const original = { ...localStorage };
    for (const tab of tabs(dialog)) {
      click(tab);
      expect(dialog.querySelector('input, textarea, select, a, [role="switch"]')).toBeNull();
      expect(dialog.textContent).not.toMatch(/保存|导入|导出|编辑规则/);
    }
    click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
    expect({ ...localStorage }).toEqual(original);
    const reopened = renderGuide();
    click(button(reopened, '详细'));
    expect({ ...localStorage }).toEqual({ ...original, [RULE_GUIDE_DENSITY_KEY]: 'detail' });
  });

  it('按生效方案展示分组条目和静态图片，打开期间固定分值与可见性', () => {
    const dialog = renderGuide();
    const countCards = () => tabs(dialog).map(tab => {
      click(tab);
      const cards = [...dialog.querySelectorAll('[role="tabpanel"] > ul > li')];
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) {
        const images = [...card.querySelectorAll('[data-tile-src]')];
        expect(images.length).toBeGreaterThan(0);
        for (const image of images) {
          expect(image.getAttribute('data-tile-src')).toMatch(/\/tiles\/mahjong_tiles\//);
          expect(image.getAttribute('aria-label')).toBeTruthy();
        }
      }
      return cards.length;
    });

    expect(countCards()).toEqual([5, 11, 5, 7]);
    const seaBottom = dialog.querySelector('[role="tabpanel"] > ul > li:nth-last-child(2)')!;
    expect(seaBottom.querySelectorAll('[data-tile-src$="/back.png"]')).toHaveLength(3);
    const noSea = { ...defaultRules, gameRules: { ...defaultRules.gameRules, seaBottom: undefined } };
    renderGuide(noSea);
    expect(countCards()).toEqual([5, 11, 5, 7]);
    click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
    renderGuide(noSea);
    const reopened = container.querySelector('dialog')!;
    expect(tabs(reopened).map(tab => {
      click(tab);
      return reopened.querySelectorAll('[role="tabpanel"] > ul > li').length;
    })).toEqual([5, 11, 5, 6]);
  });

  it('重开使用新预设分值，并在常鸡和翻牌鸡关闭时隐藏捉鸡 tab', () => {
    let dialog = renderGuide();
    const daDuiZi = () => [...dialog.querySelectorAll('[role="tabpanel"] > ul > li')]
      .find(card => card.querySelector('h3')?.textContent === '大对子')!;
    expect(daDuiZi().textContent).toContain(`${getPatternScore(defaultRules.scoringRules, 'da_dui_zi')} 分`);
    click(dialog.querySelector('[aria-label="关闭规则速查"]')!);
    const preset = RULE_PRESETS[0];
    dialog = renderGuide({
      ...preset,
      gameRules: resolveRuleProfileGameRules(preset),
      chickenRules: createChickenRules({ enabled: { changJi: false, fanPaiJi: false } }),
    }, preset.name);
    expect(dialog.textContent).toContain(preset.name);
    expect(daDuiZi().textContent).toContain(`${getPatternScore(preset.scoringRules, 'da_dui_zi')} 分`);
    expect(dialog.querySelectorAll('[role="tabpanel"] > ul > li')).toHaveLength(10);
    expect(tabs(dialog).map(tab => tab.textContent)).toEqual(['基础', '牌型', '特殊']);
  });
});
