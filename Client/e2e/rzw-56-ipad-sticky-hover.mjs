// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node Client/e2e/rzw-56-ipad-sticky-hover.mjs [baseURL]
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:5173';
const seed = 25;
const handSelector = '[data-card-zone="hand"] [data-table-tile="true"]';
const playableSelector = `${handSelector}[role="button"]`;
const mouseMedia = '(hover: hover) and (pointer: fine)';
const oldCompactMedia = '(max-width: 900px), (max-height: 600px)';
const lifted = 'matrix(1, 0, 0, 1, 0, -8)';

async function openDiscardTurn(page) {
  await page.goto(baseURL);
  await page.getByRole('button', { name: '设置随机数种子' }).click();
  await page.locator('#local-game-seed').fill(String(seed));
  await page.getByRole('button', { name: '单机开始' }).click();
  await page.locator('[data-game-table][data-waiting-for-self="true"]').waitFor();
  const tile = page.locator(playableSelector).first();
  await tile.waitFor();
  assert.equal(await page.locator('img[src*="/tiles/"]').count(), 0);
  await tile.evaluate(async element => {
    const background = getComputedStyle(element, '::before').backgroundImage;
    const image = new Image();
    image.src = background.match(/^url\("(.*)"\)$/)?.[1] ?? '';
    await image.decode();
  });
  return tile;
}

async function assertFlatHand(page, message) {
  const transforms = await page.locator(handSelector).evaluateAll(tiles =>
    tiles.map(tile => getComputedStyle(tile).transform));
  assert.equal(transforms.length, 14);
  assert.deepEqual(transforms, Array(14).fill('none'), message);
}

function transform(tile) {
  return tile.evaluate(element => getComputedStyle(element).transform);
}

async function tapTile(page, tile) {
  const { x, y, width, height } = await tile.boundingBox();
  await page.touchscreen.tap(x + width / 2, y + height / 2);
}

async function ipadCase(context, page) {
  const tile = await openDiscardTurn(page);
  const capability = await page.evaluate(({ mouseMedia, oldCompactMedia }) => ({
    touch: navigator.maxTouchPoints > 0,
    mouse: matchMedia(mouseMedia).matches,
    oldCompact: matchMedia(oldCompactMedia).matches,
  }), { mouseMedia, oldCompactMedia });
  assert.deepEqual(capability, { touch: true, mouse: false, oldCompact: false });
  console.log(`iPad Pro 11 landscape ${JSON.stringify(page.viewportSize())} ${JSON.stringify(capability)}`);
  await assertFlatHand(page, '手牌在出牌回合开始时应全部平放');

  // Touch emulation does not guarantee Safari's sticky pseudo-class. Force it
  // without sending a click, as if hover persisted from the previous turn.
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: playableSelector });
  assert.ok(nodeId);
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
  assert.equal(await transform(tile), 'none', '残留 :hover 不应抬起可出牌的手牌');
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
  await cdp.detach();

  const blank = { x: 24, y: 120 };
  assert.ok(await page.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    return target?.closest('[data-game-table]') && !target.closest('button, [data-tile-src], [role="button"]');
  }, blank), '触点应落在牌桌空白处');
  await page.touchscreen.tap(blank.x, blank.y);
  await assertFlatHand(page, '轻点牌桌空白处后手牌应保持平放');

  const logButton = page.getByRole('button', { name: '操作记录' });
  const ownDiscards = page.getByRole('region', { name: '操作记录列表' })
    .getByText('你', { exact: true }).locator('..')
    .filter({ has: page.getByText('打出', { exact: true }) });
  await logButton.tap();
  await page.getByRole('region', { name: '操作记录列表' }).waitFor();
  const before = await ownDiscards.count();
  await logButton.tap();

  const card = await tile.getAttribute('data-card-key');
  await tapTile(page, tile);
  assert.equal(await tile.getAttribute('data-touch-selected'), 'true');
  assert.equal(await transform(tile), lifted, '首次轻点应抬牌 8px');
  assert.equal(await page.locator(handSelector).count(), 14, '首次轻点应留牌在手中');

  await tapTile(page, tile);
  await logButton.tap();
  await ownDiscards.nth(before).waitFor();
  assert.equal(await ownDiscards.count(), before + 1, '再次轻点应新增一条我的出牌记录');
  console.log(`iPad seed=${seed} tile=${card} lift=${lifted} ownDiscards=${before}→${before + 1}`);
}

async function desktopCase(_context, page) {
  const tile = await openDiscardTurn(page);
  assert.ok(await page.evaluate(query => matchMedia(query).matches, mouseMedia));
  await assertFlatHand(page, '鼠标悬停前手牌应平放');
  await tile.hover();
  assert.equal(await transform(tile), lifted, '桌面悬停应抬牌 8px');
  assert.equal(await tile.getAttribute('data-touch-selected'), null);
}

const browser = await chromium.launch();
const cases = [
  ['iPad Pro 11 横屏：静置、粘滞 hover、空白触摸与两段式出牌', devices['iPad Pro 11 landscape'], ipadCase],
  ['桌面 1440×900：鼠标 hover 抬牌 8px', { viewport: { width: 1440, height: 900 }, hasTouch: false }, desktopCase],
];
try {
  for (const [name, options, run] of cases) {
    const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
    try {
      await run(context, await context.newPage());
      console.log(`PASS ${name}`);
    } catch (error) {
      console.error(`FAIL ${name}`, error);
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
