import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/ai-hint-bubble.json', import.meta.url)));
const url = process.env.APP_URL ?? 'http://127.0.0.1:15176/';
const artifacts = process.env.ARTIFACT_DIR ?? '.runtime/rzw-57';
const roundKey = 'rz-mahjong-local-round';
const rationale = '从当前手牌的搭子与进张判断，保留有效牌形可以增加后续进张。';
const longRationale = '牌'.repeat(300);
const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };
const viewports = [
  desktop, { width: 1024, height: 768 }, { width: 844, height: 390 },
  mobile, { width: 360, height: 640 },
];
const screenshotViewports = new Set(['1440x900', '390x844', '844x390']);
const errors = [];
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });

async function openRound(scenario, viewport = desktop) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  await page.addInitScript(({ key, round }) => localStorage.setItem(key, JSON.stringify(round)), {
    key: roundKey, round: scenario.round,
  });
  let response = { rationale, delayMs: 0 };
  const requests = [];
  await page.route('**/agent-api/v1/mahjong/decisions', async route => {
    const request = route.request().postDataJSON();
    if (request.playerId !== 0) return route.continue();
    const { snapshot, candidates, protocolVersion, requestId, sessionId, decisionId, playerId } = request;
    requests.push(snapshot);
    const candidate = candidates.find(({ action }) =>
      action.type === scenario.action.type
      && (!scenario.action.card || (action.card?.suit === scenario.action.card.suit && action.card?.rank === scenario.action.card.rank)));
    if (!candidate) return route.continue();
    const { rationale, delayMs } = response;
    await delay(delayMs);
    await route.fulfill({ json: {
      protocolVersion, requestId, sessionId, decisionId, playerId, actionId: candidate.actionId,
      confidence: 1, reasonCode: 'fixture', rationale,
      model: 'fixture', decisionMode: 'algorithm', algorithmRuleSet: 'guizhou', latencyMs: delayMs,
    } });
  });
  await page.goto(url);
  const showTools = page.getByRole('button', { name: '展开牌桌辅助工具' });
  if (await showTools.isVisible()) await showTools.click();
  const hint = page.getByRole('button', { name: '获取决策提示', exact: true });
  await page.waitForFunction(() => {
    const button = document.querySelector('[aria-label="获取决策提示"]');
    return button && !button.disabled;
  });
  return {
    page, hint,
    bubble: page.getByTestId('ai-hint-bubble'),
    close: page.getByRole('button', { name: '关闭决策建议' }),
    requests,
    setResponse: value => { response = value; },
  };
}

async function layout(page) {
  return page.evaluate(() => ({
    hand: document.querySelector('[class*="_handArea_"]').getBoundingClientRect().top,
    actions: document.querySelector('[class*="_hintArea_"]').getBoundingClientRect().top,
  }));
}

async function geometry(page) {
  return page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const center = bounds => bounds.left + bounds.width / 2;
    const bubble = rect('[data-testid="ai-hint-bubble"]');
    const dock = rect('[role="group"][aria-label="决策辅助"]');
    const button = rect('[role="group"][aria-label="决策辅助"] button');
    const arrow = rect('[data-testid="ai-hint-arrow"]');
    const close = rect('[aria-label="关闭决策建议"]');
    const content = document.querySelector('[data-testid="ai-hint-bubble"] [role="status"]');
    const protectedAreas = [...document.querySelectorAll('[class*="_handArea_"], [class*="_actionGroup_"] button')];
    const overlap = protectedAreas.some(element => {
      const bounds = element.getBoundingClientRect();
      return bubble.left < bounds.right && bubble.right > bounds.left
        && bubble.top < bounds.bottom && bubble.bottom > bounds.top;
    });
    return {
      viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      gap: dock.top - bubble.bottom,
      bubbleLeft: bubble.left, bubbleRight: bubble.right, dockRight: dock.right,
      diff: Math.abs(bubble.right - dock.right), width: bubble.width, height: bubble.height,
      arrowDelta: Math.abs(center(arrow) - center(button)),
      arrowEdgeGap: Math.min(arrow.left - bubble.left, bubble.right - arrow.right),
      arrowWidth: arrow.width, arrowHeight: arrow.height,
      arrowTop: arrow.top, bubbleBottom: bubble.bottom,
      contentOverflow: content.scrollWidth - content.clientWidth,
      closeWidth: close.width, closeHeight: close.height, overlap,
    };
  });
}

function assertGeometry(metrics, { clamped = false } = {}) {
  assert.equal(metrics.dockRight - 320 < 8, clamped, JSON.stringify(metrics));
  if (clamped) assert.ok(Math.abs(metrics.bubbleLeft - 8) <= 1, JSON.stringify(metrics));
  else assert.ok(metrics.diff <= 1, JSON.stringify(metrics));
  assert.ok(metrics.gap >= 7 && metrics.gap <= 10, JSON.stringify(metrics));
  assert.ok(metrics.bubbleLeft >= 0 && metrics.bubbleRight <= metrics.viewport, JSON.stringify(metrics));
  assert.ok(metrics.arrowWidth >= 10 && metrics.arrowWidth <= 14);
  assert.ok(metrics.arrowHeight >= 6 && metrics.arrowHeight <= 10);
  assert.equal(metrics.arrowTop, metrics.bubbleBottom);
  assert.ok(metrics.arrowDelta <= 2 && metrics.arrowEdgeGap >= 6, JSON.stringify(metrics));
  assert.ok(metrics.scrollWidth <= metrics.viewport && !metrics.overlap, JSON.stringify(metrics));
  assert.ok(metrics.contentOverflow <= 1, JSON.stringify(metrics));
  assert.ok(metrics.closeWidth >= 24 && metrics.closeHeight >= 24);
}

async function ready({ page, hint }, timeout = 6000) {
  await hint.click();
  await page.getByTestId('ai-hint-conclusion').waitFor({ timeout });
}

async function captureAlignment(page, viewport) {
  const markers = await page.evaluateHandle(() => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    for (const [selector, label, color] of [
      ['[data-testid="ai-hint-bubble"]', '气泡右边', '#ffd660'],
      ['[role="group"][aria-label="决策辅助"]', '胶囊右边', '#79f4e3'],
    ]) {
      const { left, right, top, height } = document.querySelector(selector).getBoundingClientRect();
      const bubble = selector === '[data-testid="ai-hint-bubble"]';
      const line = document.createElement('div');
      line.style.cssText = `position:absolute;left:${right}px;top:${top}px;height:${height}px;border-left:2px solid ${color}`;
      const marker = document.createElement('div');
      marker.style.cssText = `position:absolute;right:${innerWidth - (bubble ? right : left) + 5}px;top:${top + (bubble ? -22 : 4)}px;background:#11241e;color:${color};padding:2px 5px;font:700 12px system-ui;white-space:nowrap`;
      marker.textContent = `${label} x=${right.toFixed(2)}px`;
      overlay.append(line, marker);
    }
    document.body.append(overlay);
    return overlay;
  });
  try {
    await page.screenshot({ path: join(artifacts, `rzw-57-${viewport}.png`) });
  } finally {
    await markers.evaluate(overlay => overlay.remove());
    await markers.dispose();
  }
}

async function assertResponsiveAlignment() {
  const measurements = [];
  for (const viewport of viewports) {
    const run = await openRound(fixtures.discard, viewport);
    await ready(run);
    const metrics = await geometry(run.page);
    const label = `${viewport.width}x${viewport.height}`;
    measurements.push({ label, metrics });
    if (screenshotViewports.has(label)) await captureAlignment(run.page, label);
    await run.page.close();
  }
  console.table(measurements.map(({ label, metrics }) => ({
    viewport: label, bubbleRight: metrics.bubbleRight, dockRight: metrics.dockRight, diff: metrics.diff,
    bubbleLeft: metrics.bubbleLeft, arrowDelta: metrics.arrowDelta,
    arrowEdgeGap: metrics.arrowEdgeGap, gap: metrics.gap, scrollWidth: metrics.scrollWidth,
  })));
  for (const { label, metrics } of measurements) {
    assert.equal(metrics.width, 320);
    // The dock ends at x=321 at 360x640, so this viewport exercises the 8px left clamp.
    assertGeometry(metrics, { clamped: label === '360x640' });
  }
}

async function nextFrameWithoutBubble(page) {
  assert.equal(await page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => resolve(document.querySelector('[data-testid="ai-hint-bubble"]') === null)))), true);
}

async function actionRecorded(page, scenario, type) {
  await page.waitForFunction(({ key, index, type }) =>
    JSON.parse(localStorage.getItem(key))?.commands[index]?.action.type === type, {
    key: roundKey, index: scenario.round.commands.length, type,
  });
}

async function assertBubble() {
  mkdirSync(artifacts, { recursive: true });
  await assertResponsiveAlignment();
  const discard = fixtures.discard;
  const desktopRun = await openRound(discard);
  const desktopPage = desktopRun.page;
  const desktopBefore = await layout(desktopPage);
  await ready(desktopRun);
  const desktopGeometry = await geometry(desktopPage);
  assertGeometry(desktopGeometry);
  assert.deepEqual(await layout(desktopPage), desktopBefore);
  console.log('TC-22-01/03/14/15 desktop', JSON.stringify(desktopGeometry));
  const { decisionId, playerId, phase, self, availableActions } = desktopRun.requests[0];
  assert.deepEqual({ decisionId, playerId, phase, hand: self.hand, availableActions }, discard.decision);
  assert.equal(await desktopPage.getByTestId('ai-hint-conclusion').textContent(), discard.label);
  assert.equal(await desktopPage.getByTestId('ai-hint-rationale').textContent(), rationale);
  assert.equal(await desktopPage.getByText(discard.label, { exact: true }).count(), 1);
  assert.equal(await desktopPage.locator('[class*="hintFeedback"], [class*="hintResult"]').count(), 0);
  assert.match(await desktopPage.locator('[data-recommended="true"]').getAttribute('class'), /recommended/);
  console.log('TC-22-05 fixture seed', discard.round.start.seed, 'decision', decisionId, discard.label);
  await desktopPage.close();

  const run = await openRound(discard, mobile);
  const { page, hint, bubble, close, requests, setResponse } = run;
  const mobileBefore = await layout(page);
  await ready(run);
  const mobileGeometry = await geometry(page);
  assertGeometry(mobileGeometry);
  assert.deepEqual(await layout(page), mobileBefore);
  console.log('TC-22-04/14/15 mobile', JSON.stringify(mobileGeometry));

  await hint.focus();
  await page.keyboard.press('Tab');
  assert.equal(await close.evaluate(button => document.activeElement === button), true);
  await page.keyboard.press('Enter');
  await nextFrameWithoutBubble(page);
  assert.equal(await hint.evaluate(button => document.activeElement === button), true);
  assert.deepEqual(await layout(page), mobileBefore);
  await ready(run, 200);
  assert.equal(requests.at(-1).decisionId, decisionId);
  console.log('TC-22-06/07/15 keyboard close, focus return, same-decision reopen, mobile top deltas 0');

  await close.click();
  setResponse({ rationale: longRationale, delayMs: 1600 });
  await hint.click();
  await bubble.getByText('正在分析当前牌局，已思考 1 秒…', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: '决策提示思考中，已用时1秒' }).count(), 1);
  assertGeometry(await geometry(page));
  await close.click();
  await nextFrameWithoutBubble(page);
  await page.locator('[data-recommended="true"]').waitFor();
  assert.equal(await bubble.count(), 0);
  console.log('TC-22-08/09 loading at 1 second, ready continues hidden');

  setResponse({ rationale: longRationale, delayMs: 0 });
  await ready(run);
  const clamp = await page.getByTestId('ai-hint-rationale').evaluate(node => ({
    scrollHeight: node.scrollHeight, clientHeight: node.clientHeight,
    lines: Number(getComputedStyle(node).webkitLineClamp),
    lineHeight: parseFloat(getComputedStyle(node).lineHeight),
  }));
  assert.equal(await page.getByTestId('ai-hint-rationale').textContent(), longRationale);
  assert.equal(clamp.lines, 4);
  assert.ok(clamp.scrollHeight > clamp.clientHeight && clamp.clientHeight <= 4 * clamp.lineHeight);
  const longGeometry = await geometry(page);
  assert.ok(longGeometry.height <= 96);
  assertGeometry(longGeometry);
  console.log('TC-22-16', JSON.stringify(clamp), 'bubble height', longGeometry.height);

  await page.locator('[data-recommended="true"]').click();
  await nextFrameWithoutBubble(page);
  await actionRecorded(page, discard, 'discard');
  console.log('TC-22-11 recommended 九万 discarded, bubble absent next frame');
  await page.close();

  const managed = await openRound(discard);
  await ready(managed);
  await managed.page.getByRole('button', { name: '开启托管' }).click();
  await nextFrameWithoutBubble(managed.page);
  await managed.page.close();
  console.log('TC-22-12 enabling trusteeship hides bubble');

  const winning = await openRound(fixtures.hu);
  await ready(winning);
  assert.equal(await winning.page.getByTestId('ai-hint-conclusion').textContent(), fixtures.hu.label);
  const box = await winning.bubble.boundingBox();
  await winning.page.getByRole('button', { name: '胡', exact: true }).click();
  await winning.page.locator('#settlement-title').waitFor({ timeout: 20000 });
  assert.equal(await winning.page.evaluate(({ x, y }) =>
    Boolean(document.elementFromPoint(x, y)?.closest('[data-entrance="deferred-settlement"]')),
  { x: box.x + box.width / 2, y: box.y + box.height / 2 }), true);
  assert.equal(await winning.bubble.count(), 0);
  await winning.page.getByRole('button', { name: '再来一局' }).click();
  await nextFrameWithoutBubble(winning.page);
  await winning.page.close();
  console.log('TC-22-13 settlement wins hit-test at former bubble center; rematch has no bubble');

  const response = await openRound(fixtures.response, mobile);
  await ready(response);
  assert.equal(await response.page.getByTestId('ai-hint-conclusion').textContent(), fixtures.response.label);
  assertGeometry(await geometry(response.page));
  assert.match(await response.page.locator('button[data-action="peng"]').getAttribute('class'), /recommended/);
  assert.doesNotMatch(await response.page.locator('button[data-action="ming_gang"]').getAttribute('class'), /recommended/);
  await response.page.close();
  console.log('TC-22-18 recommended class on peng only');
}

async function assertActionsWithoutHint() {
  for (const [scenario, label, type] of [
    [fixtures.discard, null, 'discard'],
    [fixtures.response, '碰', 'peng'],
    [fixtures.response, '杠', 'ming_gang'],
    [fixtures.response, '过', 'pass'],
    [fixtures.hu, '胡', 'hu'],
  ]) {
    const clean = await openRound(scenario);
    assert.equal(await clean.bubble.count(), 0);
    if (label) await clean.page.getByRole('button', { name: label, exact: true }).click();
    else await clean.page.locator('[class*="_handArea_"] [data-table-tile][role="button"]').first().click();
    if (type === 'hu') await clean.page.locator('#settlement-title').waitFor({ timeout: 20000 });
    else await actionRecorded(clean.page, scenario, type);
    assert.equal(await clean.bubble.count(), 0);
    await clean.page.close();
    console.log('TC-22-17 normal action', type);
  }
}

try {
  if (!process.argv.includes('--actions-only')) await assertBubble();
  await assertActionsWithoutHint();
  assert.deepEqual(errors, []);
  console.log('TC-22-17 browser errors/warnings 0');
} finally {
  await browser.close();
}
