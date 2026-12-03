// TC-05（REQ-RZW-18 / RZW-25）：特效预览页浏览器表现验证
// 用法：node Client/e2e/tc05-effects-preview.mjs [baseURL]（默认 http://127.0.0.1:15175）
// 验证面 A：/effects-preview?pattern=X 候选页（SettlementCandidates → settlementRenderer/HeavenEarth/subjectImages 图片路径）
// 验证面 B：/effects-preview?pattern=X&effect=big_hand 普通预览页（GameEffectLayer → SelectedHandEffect canvas）
// 输出：./tc05-<面>-<pattern>.png 截图、./tc05-console.log 控制台记录；全部通过退出码 0
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:15175';
const CASES = [['dan_diao', '单吊'], ['qing_dan_diao', '清单吊'], ['tian_hu', '天胡'], ['di_hu', '地胡']];
const consoleLines = [];
let failures = 0;

const sample = canvas => canvas.evaluate(el => {
  const ctx = el.getContext('2d');
  const { data } = ctx.getImageData(0, 0, el.width, el.height);
  let nonEmpty = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 8) nonEmpty++;
  return { pixels: el.width * el.height, nonEmpty };
});

const checkImgs = page => page.evaluate(() =>
  Array.from(document.images).filter(img => img.complete && img.naturalWidth === 0).map(img => img.src.split('/').pop()));

for (const [pattern, label] of CASES) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', m => consoleLines.push(`[${pattern}] ${m.type()}: ${m.text()}`));
  page.on('pageerror', e => consoleLines.push(`[${pattern}] pageerror: ${e.message}`));

  // 面 A：候选页（任务卡指定 URL）
  await page.goto(`${base}/effects-preview?pattern=${pattern}`, { waitUntil: 'load' });
  await page.click(`button:has-text("${label}")`);
  await page.waitForTimeout(1800);
  const canvasA = page.locator('canvas').first();
  const a = await sample(canvasA);
  const badA = await checkImgs(page);
  const okA = a.nonEmpty > 1000 && badA.length === 0;
  console.log(`A/${pattern}: canvas nonEmpty=${a.nonEmpty}/${a.pixels}, 加载失败图片=${badA.length}, ${okA ? 'OK' : 'FAIL'}`);
  await page.screenshot({ path: `./tc05-candidates-${pattern}.png` });

  // 面 B：普通预览页 GameEffectLayer 的 SelectedHandEffect canvas
  await page.goto(`${base}/effects-preview?pattern=${pattern}&effect=big_hand`, { waitUntil: 'load' });
  await page.click('button:has-text("重播当前")');
  const canvasB = page.locator(`canvas[data-selected-effect="${pattern}"]`);
  await canvasB.waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(1800);
  const b = await sample(canvasB);
  const badB = await checkImgs(page);
  const okB = b.nonEmpty > 1000 && badB.length === 0;
  console.log(`B/${pattern}: canvas nonEmpty=${b.nonEmpty}/${b.pixels}, 加载失败图片=${badB.length}, ${okB ? 'OK' : 'FAIL'}`);
  await page.screenshot({ path: `./tc05-preview-${pattern}.png` });

  if (!okA || !okB) failures++;
  await browser.close();
}

writeFileSync('./tc05-console.log', consoleLines.join('\n') + '\n');
const errLines = consoleLines.filter(l => /\berror:|pageerror:/.test(l));
console.log(`console errors: ${errLines.length}`);
errLines.forEach(l => console.log('  ' + l));
process.exit(failures === 0 && errLines.length === 0 ? 0 : 1);
