import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const componentCss = (fileName: string) => readFileSync(
  new URL(`./${fileName}`, import.meta.url),
  'utf8',
);

describe('手机牌桌响应式约束', () => {
  it('手机视口使用动态高度和安全区，避免浏览器工具栏与刘海遮挡', () => {
    const tableCss = componentCss('GameTable.module.css');

    expect(tableCss).toContain('height: 100dvh');
    expect(tableCss).toContain('env(safe-area-inset-top)');
    expect(tableCss).toContain('@media (max-width: 900px), (max-height: 600px)');
    expect(tableCss).toContain('"left top right"');
    expect(tableCss).toContain('padding-top: 46px;');
    expect(tableCss).toContain('grid-template-rows: 120px minmax(0, 1fr) auto;');
  });

  it('紧凑牌桌的手牌与碰杠牌共用尺寸', () => {
    for (const file of ['PlayerHand', 'PlayerMeldArea', 'OpponentArea']) {
      const css = componentCss(file + '.module.css');
      expect(css).toContain('width: var(--rack-width)');
      expect(css).toContain('height: var(--rack-height)');
    }
  });

  it('紧凑视口保留居中的动作组，并将 AI 辅助停靠在右侧', () => {
    const actionCss = componentCss('ActionBar.module.css');
    const dockCss = componentCss('AIDecisionDock.module.css');
    const tableCss = componentCss('GameTable.module.css');

    expect(actionCss).toContain('overflow-x: auto');
    expect(actionCss).toContain('grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr)');
    expect(tableCss).toContain('right: calc(100% + 4px);');
    expect(tableCss).toMatch(/\.actions\s*\{[^}]*grid-area: center;[^}]*position: absolute;[^}]*pointer-events: none;/);
    expect(tableCss).toMatch(/\.actions button\s*\{[^}]*pointer-events: auto;/);
    expect(dockCss).toContain('height: var(--table-tool-height, 36px);');
    expect(actionCss).not.toMatch(/hintFeedback|withFeedback/);
    const bubbleCss = componentCss('AIHintBubble.module.css');
    expect(bubbleCss).toContain('position: absolute;');
    expect(bubbleCss).toContain('bottom: calc(100% + 8px);');
    expect(bubbleCss).toContain('max-width: min(320px, calc(100vw - 32px));');
  });

  it('顶部控件共用标题栏基线，快照面板在触发器下方完整展开', () => {
    const tableCss = componentCss('GameTable.module.css');
    const snapshotCss = componentCss('SnapshotPanel.module.css');

    expect(tableCss).toContain('top: max(4px, env(safe-area-inset-top));');
    expect(tableCss).toContain('.tools > section { top: calc(100% + 6px); left: auto; right: 0; }');
    expect(snapshotCss).toContain('max-height: min(300px, calc(100dvh - 120px));');
    expect(snapshotCss).toContain('width: min(270px, calc(100vw - 16px));');
    expect(snapshotCss).toContain('max-height: min(180px, calc(100dvh - 86px));');
  });

  it('竖屏时本家和对家的碰杠区各自朝桌心叠放', () => {
    expect(componentCss('GameTable.module.css')).toContain('.handRow { flex-direction: column; align-items: center; }');
    expect(componentCss('OpponentArea.module.css')).toContain('.top .rack { flex-direction: column; }');
  });

  it('紧凑视口的设置可以滚动，听牌详情停靠在牌桌内', () => {
    const tableCss = componentCss('GameTable.module.css');
    const tingCss = componentCss('TingStatusHint.module.css');

    expect(componentCss('TableSettingsDialog.module.css')).toContain('max-height: 100%;\n  overflow: auto;');
    expect(tableCss).toContain('inset: 40px 0 49px;');
    expect(tingCss).toContain('bottom: calc(100% + 8px);');
    expect(tingCss).toContain('transform: none;');
  });

  it('紧凑横屏让左右两家的碰杠列朝向桌心', () => {
    const css = componentCss('OpponentArea.module.css');
    expect(css).toContain('.left .rack { flex-direction: row; }');
    expect(css).toContain('.right .rack { flex-direction: row-reverse; }');
  });

  it('左右玩家特效主体朝向座位并缩窄占位，避免覆盖手牌和牌墙', () => {
    const effectCss = componentCss('GameEffectLayer.module.css');

    expect(effectCss).toContain('.left .badge, .right .badge { width: 132px; }');
    expect(effectCss).toContain('.left .scene, .left .patternScene, .left .fanJiCards { rotate: 90deg; }');
    expect(effectCss).toContain('.right .scene, .right .patternScene, .right .fanJiCards { rotate: -90deg; }');
  });

  it('特效覆盖整个牌桌，上下水平居中、左右垂直居中', () => {
    const effectCss = componentCss('GameEffectLayer.module.css');

    expect(effectCss).not.toContain('grid-area: center');
    expect(effectCss).toMatch(/\.layer\s*\{[^}]*position: absolute;[^}]*inset: 0;/);
    expect(effectCss).toContain('.top .badge { top: 29%; left: 50%; translate: -50% 0; }');
    expect(effectCss).toContain('.bottom .badge { bottom: 29%; left: 50%; translate: -50% 0; }');
    expect(effectCss).toContain('.left .badge { left: 14%; top: 50%; translate: 0 -50%; }');
    expect(effectCss).toContain('.right .badge { right: 14%; top: 50%; translate: 0 -50%; }');
    expect(effectCss).toContain('.fan_ji.bottom .badge { bottom: 29%; }');
  });
});

it('拖拽时牌桌不显示落牌区描边', () => {
  expect(componentCss('GameTable.module.css')).not.toContain('data-drop-active');
});
