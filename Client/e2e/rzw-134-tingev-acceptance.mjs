// RZW-134 / REQ-2026-1204-02 浏览器验收：TC-TINGEV-07/08/09/10/11/12/13
// 被测：feat/req-2026-1204-02-ting-hint-ev @ 6bb10b6，服务 http://127.0.0.1:15173
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:15173';
const EVIDENCE = process.env.EVIDENCE_DIR ?? './evidence';
await mkdir(EVIDENCE, { recursive: true });
const SEED = 13175;
const GREEN = ['rgb(230, 255, 240)', 'rgb(143, 240, 180)', 'rgb(47, 158, 99)', 'rgb(184, 245, 207)'];
const GOLD = ['rgb(255, 241, 205)', 'rgb(230, 200, 135)', 'rgb(181, 139, 73)', 'rgb(233, 204, 145)'];
const GOLD_GLOW = ['rgb(244, 205, 116)', 'rgba(244, 205, 116, 0.95)', 'rgb(233, 204, 145)'];
let failures = 0;
const results = [];
const check = (ok, label, detail = '') => {
  results.push({ ok, label, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ' | ' + detail : ''}`);
  if (!ok) failures++;
};

const browser = await chromium.launch();

async function newPage(viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.addInitScript(() => localStorage.setItem('rz-mahjong-ai-action-interval-ms', '80'));
  return page;
}

const passButton = page => page.locator('[role="group"][aria-label="报听决策"] button', { hasText: '过' });

async function startGame(page, seed) {
  await page.goto(base);
  await page.getByRole('button', { name: '设置随机数种子' }).click();
  await page.locator('#local-game-seed').fill(String(seed));
  await page.getByRole('button', { name: '单机开始' }).click();
  await page.waitForTimeout(3600);
  if (await passButton(page).count()) await passButton(page).click();
  await page.locator('[data-game-table][data-waiting-for-self="true"]').waitFor({ timeout: 25_000 });
  await page.waitForTimeout(400);
}

async function snapshot(page) {
  return page.evaluate(() => {
    const markers = [...document.querySelectorAll('[data-ting-marker="glow"]')].map(el => {
      const img = el.parentElement?.querySelector('[data-card-key]');
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        key: img?.dataset.cardKey, best: el.dataset.best,
        ring: Boolean(el.querySelector('[data-best-ring="true"]')),
        width: Math.round(r.width * 100) / 100, height: Math.round(r.height * 100) / 100,
        mark1: cs.getPropertyValue('--mark-1').trim(),
        markGlow: cs.getPropertyValue('--mark-glow').trim(),
        stops: [...el.querySelectorAll('stop')].map(s => getComputedStyle(s).stopColor),
        tileClass: img?.className ?? '',
        recommended: img?.dataset.recommended ?? null,
        tileBorder: img ? getComputedStyle(img).borderColor : null,
        tileShadow: img ? getComputedStyle(img).boxShadow : null,
      };
    });
    return {
      markers,
      bestTrue: document.querySelectorAll('[data-best="true"]').length,
      bestFalse: document.querySelectorAll('[data-best="false"]').length,
      recommended: [...document.querySelectorAll('[data-recommended="true"]')].map(el => ({
        key: el.dataset.cardKey, cls: el.className,
        border: getComputedStyle(el).borderColor, shadow: getComputedStyle(el).boxShadow,
      })),
    };
  });
}

// ---------- 场景 A：1440×900 正常出牌阶段 ----------
{
  const page = await newPage({ width: 1440, height: 900 });
  await startGame(page, SEED);
  await page.screenshot({ path: `${EVIDENCE}/rzw134-table-1440x900.png` });
  const s = await page.evaluate(() => ({
    markers: [...document.querySelectorAll('[data-ting-marker="glow"]')].map(el => {
      const img = el.parentElement?.querySelector('[data-card-key]');
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        key: img?.dataset.cardKey, best: el.dataset.best,
        ring: Boolean(el.querySelector('[data-best-ring="true"]')),
        width: Math.round(r.width * 100) / 100, height: Math.round(r.height * 100) / 100,
        mark1: cs.getPropertyValue('--mark-1').trim(),
        markGlow: cs.getPropertyValue('--mark-glow').trim(),
        stops: [...el.querySelectorAll('stop')].map(x => getComputedStyle(x).stopColor),
        tileClass: img?.className ?? '',
        tileBorder: img ? getComputedStyle(img).borderColor : null,
        tileShadow: img ? getComputedStyle(img).boxShadow : null,
      };
    }),
    bestTrue: document.querySelectorAll('[data-best="true"]').length,
    bestFalse: document.querySelectorAll('[data-best="false"]').length,
  }));
  console.log('SCENARIO_A', JSON.stringify(s));
  const green = s.markers.filter(m => m.best === 'false');
  const gold = s.markers.filter(m => m.best === 'true');

  // TC-07
  check(s.markers.map(m => m.key).join(',') === 'w5,w8,T2', 'TC-07 三个候选角标 key = w5,w8,T2', JSON.stringify(s.markers.map(m => m.key)));
  check(s.bestTrue === 1 && s.bestFalse === 2, 'TC-07 data-best true=1 false=2', `true=${s.bestTrue} false=${s.bestFalse}`);
  check(gold.length === 1 && gold[0].key === 'T2', 'TC-07 金色唯一且为二筒', `gold=${gold.map(m => m.key)}`);
  // TC-08
  check(green.length > 0 && green.every(m => m.mark1 === '#e6fff0' && m.stops.join('|') === GREEN.join('|')),
    'TC-08 绿色候选渐变/光晕命中 --ting-green-* 令牌', JSON.stringify(green.map(m => ({ key: m.key, mark1: m.mark1, glow: m.markGlow, stops: m.stops }))));
  check(gold.length === 1 && gold[0].mark1 === '#fff1cd' && gold[0].stops.join('|') === GOLD.join('|') && gold[0].markGlow === 'rgba(244,205,116,.95)',
    'TC-08 金色最优渐变/光晕命中 --ting-gold-* 令牌', JSON.stringify(gold.map(m => ({ mark1: m.mark1, glow: m.markGlow, stops: m.stops }))));
  // TC-09
  const ratio = gold.length && green.length ? gold[0].width / green[0].width : 0;
  check(gold.length === 1 && green.length > 0 && ratio >= 1.1, 'TC-09 金色尺寸 ≥ 绿色 1.1 倍', `gold=${gold[0]?.width} green=${green[0]?.width} ratio=${ratio.toFixed(3)}`);
  check(gold.length === 1 && gold[0].ring && green.every(m => !m.ring), 'TC-09 仅金色存在 data-best-ring="true"', JSON.stringify(s.markers.map(m => ({ key: m.key, ring: m.ring }))));
  check(gold.length === 1 && /bestTile/.test(gold[0].tileClass) && gold[0].tileBorder === 'rgb(233, 204, 145)',
    'TC-09 金色张有金色描边 bestTile', `class=${gold[0]?.tileClass} border=${gold[0]?.tileBorder}`);
  const goldenInShadow = s.markers.filter(m => m.tileShadow && (m.tileShadow.includes('244, 205, 116') || m.tileShadow.includes('214, 186, 126')));
  check(goldenInShadow.length === 1 && goldenInShadow[0].key === 'T2', 'TC-08/REQ-4 金色光晕只出现在最优张', JSON.stringify(goldenInShadow.map(m => m.key)));

  // TC-12 悬停听牌面板（先悬停二筒：听口多，可能带牌型标签）
  const readPanel = () => page.evaluate(() => {
    const p = document.querySelector('[role="tooltip"]');
    if (!p) return null;
    const color = sel => { const el = p.querySelector(sel); return el ? { color: getComputedStyle(el).color, border: getComputedStyle(el).borderColor } : null; };
    return {
      text: p.innerText.slice(0, 120),
      waitNumber: color('[class*="waitNumber"]'),
      tags: color('[class*="tags"] span'),
      total: color('[class*="total"] b'),
      panelBorder: getComputedStyle(p).borderColor,
      panelText: getComputedStyle(p).color,
    };
  });
  const goldMark = page.locator('[data-ting-marker="glow"][data-best="true"]');
  await goldMark.locator('xpath=preceding-sibling::*[@data-card-key][1]').hover();
  await page.waitForTimeout(500);
  let panel = await readPanel();
  if (!panel?.tags) {
    await page.mouse.move(5, 5);
    await page.waitForTimeout(200);
    const firstMark = page.locator('[data-ting-marker="glow"]').first();
    await firstMark.locator('xpath=preceding-sibling::*[@data-card-key][1]').hover();
    await page.waitForTimeout(500);
    const alt = await readPanel();
    if (alt?.tags) panel = alt;
  }
  console.log('TC12_PANEL', JSON.stringify(panel));
  await page.screenshot({ path: `${EVIDENCE}/rzw134-tingpanel-1440x900.png` });
  // tags 标签未出现在该听口时，退到样式规则断言（仍是浏览器加载的 CSS 令牌）
  const cssTags = await page.evaluate(() => {
    const out = [];
    const walk = rules => { for (const rule of rules) {
      if (rule.cssRules) walk(rule.cssRules);
      if (rule.selectorText && /tags/.test(rule.selectorText) && !rule.selectorText.includes('baoTing')) {
        out.push({ selector: rule.selectorText, color: rule.style.color, border: rule.style.borderColor || rule.style.border });
      }
    } };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch {} }
    return out.filter(r => r.color);
  });
  console.log('TC12_CSS_TAGS', JSON.stringify(cssTags));
  const alphaOk = v => { const m = /rgba?\(([^)]+)\)/.exec(v || ''); if (!m) return false; const parts = m[1].split(',').map(s => s.trim()); return parts[0] === '127' && parts[1] === '216' && parts[2] === '164' && Math.abs(Number(parts[3]) - 0x60 / 255) < 0.01; };
  check(Boolean(panel), 'TC-12 悬停候选牌出现听牌面板', panel ? panel.text.replace(/\n/g, ' ') : 'no tooltip');
  check(panel && panel.waitNumber?.color === 'rgb(169, 240, 196)', 'TC-12 .waitNumber 绿色 #a9f0c4', JSON.stringify(panel?.waitNumber));
  check(panel && panel.total?.color === 'rgb(169, 240, 196)', 'TC-12 .total 绿色 #a9f0c4', JSON.stringify(panel?.total));
  const tagsOk = panel?.tags
    ? panel.tags.color === 'rgb(169, 232, 194)' && /127, 216, 164/.test(panel.tags.border)
    : cssTags.some(r => r.color === 'rgb(169, 232, 194)' && /127, 216, 164/.test(r.border || ''));
  check(Boolean(tagsOk), 'TC-12 .tags 文字/边框绿色 #a9e8c2 / #7fd8a430', panel?.tags ? JSON.stringify(panel.tags) : JSON.stringify(cssTags));
  check(panel && alphaOk(panel.panelBorder), 'TC-12 面板边框绿色 #7fd8a460', panel?.panelBorder);
  const golden = ['232, 208, 156', '237, 212, 158', '215, 195, 149', '188, 161, 107', '214, 186, 126', '255, 241, 205', '230, 200, 135'];
  const dump = JSON.stringify(panel) + JSON.stringify(cssTags);
  check(panel && !golden.some(g => JSON.stringify(panel).includes(g)), 'TC-12 面板内无金色像素值', golden.filter(g => JSON.stringify(panel).includes(g)).join(',') || 'none');
  await page.mouse.move(5, 5);

  // TC-11 打出金色张后重算
  const bestTile = page.locator('[data-ting-marker="glow"][data-best="true"]').locator('xpath=preceding-sibling::*[@data-card-key][1]');
  const bestKey = await bestTile.getAttribute('data-card-key');
  await bestTile.click();
  await page.waitForTimeout(1000);
  const after = await snapshot(page);
  console.log('TC11_AFTER_DISCARD', JSON.stringify(after));
  check(!after.markers.some(m => m.key === bestKey), 'TC-11 原金色张角标随出牌消失', `bestKey=${bestKey} left=${after.markers.map(m => m.key)}`);
  check(after.bestTrue <= 1, 'TC-11 出牌后 data-best=true ≤ 1', `true=${after.bestTrue}`);
  // 等到下一次自己出牌（对手回合由本地算法自动推进）
  let guard = 0;
  while (guard++ < 40) {
    if (await passButton(page).count()) { await passButton(page).click(); }
    const ready = await page.locator('[data-game-table][data-waiting-for-self="true"]').count();
    if (ready && await page.locator('[data-ting-marker="glow"]').count() >= 0) break;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(600);
  const next = await snapshot(page);
  console.log('TC11_NEXT_TURN', JSON.stringify(next));
  const nextTrue = next.markers.filter(m => m.best === 'true');
  check(nextTrue.length === next.bestTrue && next.bestTrue <= 1, 'TC-11 新候选集金色仍唯一', `markers=${next.markers.map(m => `${m.key}:${m.best}`)} bestTrue=${next.bestTrue}`);
  await page.context().close();
}

// ---------- 场景 B：报听选择模式全绿 ----------
{
  const page = await newPage({ width: 1440, height: 900 });
  await page.goto(base);
  await page.getByRole('button', { name: '设置随机数种子' }).click();
  await page.locator('#local-game-seed').fill(String(SEED));
  await page.getByRole('button', { name: '单机开始' }).click();
  const baoBtn = page.locator('[role="group"][aria-label="报听决策"] button', { hasText: '报听' });
  await baoBtn.waitFor({ timeout: 25_000 });
  await baoBtn.click();
  await page.waitForTimeout(900);
  const s = await snapshot(page);
  console.log('SCENARIO_B', JSON.stringify(s));
  check(s.markers.length > 0, 'TC-10 报听选择模式出现候选角标', `n=${s.markers.length}`);
  check(s.bestTrue === 0 && s.markers.every(m => m.best === 'false'), 'TC-10 报听模式 data-best 全为 false', JSON.stringify(s.markers.map(m => m.best)));
  check(s.markers.every(m => !m.ring), 'TC-10 报听模式无金色外环', JSON.stringify(s.markers.map(m => m.ring)));
  check(s.markers.every(m => m.mark1 === '#e6fff0' && m.stops.join('|') === GREEN.join('|')), 'TC-10 报听模式全部绿色令牌', JSON.stringify(s.markers.map(m => m.stops)));
  await page.screenshot({ path: `${EVIDENCE}/rzw134-baoting-1440x900.png` });
  await page.context().close();
}

// ---------- 场景 C：托管不显示提示 ----------
{
  const page = await newPage({ width: 1440, height: 900 });
  await startGame(page, SEED);
  const before = await page.locator('[data-ting-marker="glow"]').count();
  await page.getByRole('button', { name: '开启托管' }).click();
  await page.waitForTimeout(1200);
  const markers = await page.locator('[data-ting-marker="glow"]').count();
  const bestTrue = await page.locator('[data-best="true"]').count();
  console.log('SCENARIO_C', JSON.stringify({ before, markers, bestTrue }));
  check(before === 3, '托管前 3 个候选角标', `before=${before}`);
  check(markers === 0 && bestTrue === 0, '托管开启后手牌提示与金色全部不显示', `markers=${markers} bestTrue=${bestTrue}`);
  await page.screenshot({ path: `${EVIDENCE}/rzw134-trusteeship-1440x900.png` });
  await page.context().close();
}

// ---------- 场景 D：390×844 视口 ----------
{
  const page = await newPage({ width: 390, height: 844 });
  await startGame(page, SEED);
  const s = await snapshot(page);
  console.log('SCENARIO_D', JSON.stringify(s));
  const green = s.markers.filter(m => m.best === 'false');
  const gold = s.markers.filter(m => m.best === 'true');
  const ratio = gold.length && green.length ? gold[0].width / green[0].width : 0;
  check(s.bestTrue === 1 && gold[0]?.key === 'T2', 'TC-07/09 390 视口金色唯一且为二筒', JSON.stringify(s.markers.map(m => `${m.key}:${m.best}`)));
  check(gold.length === 1 && green.length === 2 && ratio >= 1.1, 'TC-09 390 视口金绿尺寸比 ≥ 1.1', `gold=${gold[0]?.width} green=${green[0]?.width} ratio=${ratio.toFixed(3)}`);
  check(gold.length === 1 && gold[0].ring && green.every(m => !m.ring), 'TC-09 390 视口金色外环唯一', JSON.stringify(s.markers.map(m => m.ring)));
  await page.screenshot({ path: `${EVIDENCE}/rzw134-table-390x844.png` });
  await page.context().close();
}

// ---------- 场景 E：TC-13 AI 推荐张不在候选集 ----------
{
  const page = await newPage({ width: 1440, height: 900 });
  await startGame(page, 1);
  const before = await snapshot(page);
  const hintBtn = page.getByRole('button', { name: '获取决策提示' });
  check(!(await hintBtn.isDisabled()), 'TC-13 提示按钮可用（无报听 offer 的种子 1 开局）', `disabled=${await hintBtn.isDisabled()}`);
  await hintBtn.click();
  await page.waitForTimeout(2000);
  const s = await snapshot(page);
  console.log('SCENARIO_E', JSON.stringify({ before, after: s }));
  check(before.markers.length === 0, 'TC-13 种子 1 开局无听牌候选', `n=${before.markers.length}`);
  check(s.recommended.length === 1, 'TC-13 点提示后出现 AI 推荐张 data-recommended', JSON.stringify(s.recommended));
  const rec = s.recommended[0];
  const golden = ['233, 204, 145', '230, 200, 135', '255, 241, 205', '181, 139, 73', '244, 205, 116', '214, 186, 126'];
  const recDump = rec ? `${rec.border} ${rec.shadow} ${rec.cls}` : '';
  check(rec && !/bestTile/.test(rec.cls), 'TC-13 推荐张无 bestTile 金色类', rec?.cls);
  check(rec && !golden.some(g => recDump.includes(g)), 'TC-13 推荐张无金色边框/光晕', `border=${rec?.border} shadow=${rec?.shadow}`);
  check(s.bestTrue === 0, 'TC-13 无候选集时全屏无金色', `bestTrue=${s.bestTrue}`);
  await page.screenshot({ path: `${EVIDENCE}/rzw134-ai-recommend-1440x900.png` });
  await page.context().close();
}

await browser.close();
console.log('RESULT', JSON.stringify({ total: results.length, passed: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok).map(r => r.label) }, null, 1));
process.exit(failures ? 1 : 0);
