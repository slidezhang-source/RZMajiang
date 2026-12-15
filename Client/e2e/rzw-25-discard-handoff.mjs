// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node Client/e2e/rzw-25-discard-handoff.mjs [baseURL] [evidenceDir]
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:15178';
const evidence = process.argv[3];
const positions = ['bottom', 'right', 'top', 'left'];
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const seed = 25;
const browser = await chromium.launch();
let failures = 0;

function report(label, ok, details) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${details}`);
  if (!ok) failures++;
}

async function startSampling(page) {
  await page.addInitScript(() => {
    const records = {};
    window.rzw25 = records;
    const stages = new Map();
    const remember = (element, stage, now) => {
      const id = element.dataset.discardEvent;
      if (!stages.has(id)) stages.set(id, {});
      stages.get(id)[stage] ??= now;
    };
    const observer = new MutationObserver(mutations => {
      const now = performance.now();
      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          remember(mutation.target, mutation.target.dataset.pendingDiscard, now);
          continue;
        }
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLElement && node.matches('[data-discard-event]')) {
            remember(node, 'waiting', now);
          }
        }
        for (const node of mutation.removedNodes) {
          if (node instanceof HTMLElement && node.matches('[data-discard-event]')) {
            remember(node, 'complete', now);
          }
        }
      }
    });
    observer.observe(document, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['data-pending-discard'],
    });

    function rect(element) {
      if (!element) return null;
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2, width, height };
    }

    const artwork = new Map();
    function loaded(element) {
      const background = getComputedStyle(element, '::before').backgroundImage;
      const url = background.match(/^url\("(.*)"\)$/)?.[1];
      if (!url) return false;
      if (!artwork.has(url)) {
        const image = new Image();
        image.src = url;
        artwork.set(url, image);
      }
      return artwork.get(url).naturalWidth > 0;
    }

    function visible(element, box) {
      if (!box || !loaded(element) || box.width === 0 || box.height === 0
        || box.x + box.width / 2 <= 0 || box.x - box.width / 2 >= innerWidth
        || box.y + box.height / 2 <= 0 || box.y - box.height / 2 >= innerHeight) return false;
      let opacity = 1;
      for (let node = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.visibility !== 'visible' || style.display === 'none') return false;
        opacity *= Number(style.opacity);
      }
      return opacity > 0.05;
    }

    function sample(t) {
      const overlays = new Map([...document.querySelectorAll('[data-discard-event]')]
        .map(element => [element.dataset.discardEvent, element]));
      for (const [id, element] of overlays) {
        const image = element.querySelector('[data-tile-src]');
        records[id] ??= {
          player: element.dataset.playerId,
          index: element.dataset.pendingSlot,
          key: image.dataset.cardKey,
          frames: [],
        };
      }

      for (const [id, entry] of Object.entries(records)) {
        if (entry.done) continue;
        const overlay = overlays.get(id);
        const img = overlay?.querySelector('[data-tile-src]');
        const pool = document.querySelector(`[data-player-id="${entry.player}"][data-discard-position]`);
        const slot = pool?.querySelector(`[data-discard-slot="${entry.index}"][data-card-key="${entry.key}"]`);
        const imageRect = rect(img);
        const slotRect = rect(slot);
        const poolVisible = visible(slot, slotRect);
        const poolAnimating = slot?.getAnimations().length > 0;
        const largeVisible = visible(img, imageRect);
        const stage = overlay?.dataset.pendingDiscard ?? 'complete';
        // 同玩家打出同名牌时，按物理槽位区分各张牌。
        const sameTile = [...overlays.values()].filter(node =>
          node.dataset.playerId === entry.player && node.dataset.pendingSlot === entry.index
          && node.querySelector('[data-tile-src]').dataset.cardKey === entry.key);
        const count = Number(poolVisible) + sameTile.filter(node => {
          const image = node.querySelector('[data-tile-src]');
          return visible(image, rect(image));
        }).length;
        const rotation = img && getComputedStyle(img).rotate;
        const upward = stage === 'claimed' && img.parentElement.getAnimations()
          .some(animation => animation.animationName?.includes('discardClaim'));
        entry.position = pool?.dataset.discardPosition;
        entry.stages = stages.get(id);
        entry.frames.push({ t, stage, imageRect, slotRect, count, poolVisible, poolAnimating, largeVisible, rotation, upward });
        if (entry.frames.length >= 3 && entry.frames.slice(-3).every(frame => frame.stage === 'complete')) {
          entry.done = true;
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
}

function distance(a, b) {
  return a && b
    ? { center: Math.hypot(a.x - b.x, a.y - b.y), size: Math.max(Math.abs(a.width - b.width), Math.abs(a.height - b.height)) }
    : { center: Infinity, size: Infinity };
}

function assess(entry, label, kind = 'flight') {
  const { frames, position, stages = {} } = entry;
  const waiting = frames.filter(frame => frame.stage === 'waiting');
  const returning = frames.filter(frame => frame.stage === 'returning');
  const claimed = frames.filter(frame => frame.stage === 'claimed');
  const completed = frames.filter(frame => frame.stage === 'complete');
  const exitAt = stages[kind === 'claimed' ? 'claimed' : 'returning'];
  const peak = Math.max(...frames.map(frame => frame.count));
  const cadence = Math.max(...frames.slice(1).map((frame, i) => frame.t - frames[i].t));
  const duration = stages.complete - exitAt;
  const dwell = exitAt - stages.waiting;
  const start = distance(waiting.at(-1)?.imageRect, returning[0]?.imageRect);
  const end = distance(returning.at(-1)?.imageRect, completed[0]?.slotRect);
  const still = completed.every(frame => distance(frame.slotRect, completed[0]?.slotRect).center <= 2
    && distance(frame.slotRect, completed[0]?.slotRect).size <= 2);
  const expectedRotation = { bottom: 'none', right: '-90deg', top: '180deg', left: '90deg' }[position];
  const oriented = returning.every(frame => frame.rotation === expectedRotation);
  const before = distance(returning[0]?.imageRect, returning[0]?.slotRect);
  const landed = completed.every(frame => frame.poolVisible && !frame.largeVisible && !frame.poolAnimating);
  let ok = peak === 1 && cadence <= 50 && waiting.length > 0 && dwell >= 1000
    && waiting.every(frame => !frame.poolVisible) && completed.length >= 3;
  if (kind === 'flight') {
    ok &&= duration >= 220 && duration <= 380 && start.center <= 2 && start.size <= 2
      && end.center <= 2 && end.size <= 2 && oriented && landed && still
      && before.center > end.center
      && returning.every(frame => frame.count === 1 && frame.largeVisible && !frame.poolVisible);
  } else if (kind === 'reduced') {
    ok &&= landed && still && duration <= 50;
  } else {
    ok &&= claimed.some(frame => frame.upward) && completed.every(frame => !frame.poolVisible)
      && returning.length === 0;
  }

  const ms = value => Number.isFinite(value) ? value.toFixed(1) : '—';
  report(label, ok, [
    `实例最大=${peak}`, `间隔最大=${ms(cadence)}ms`, `等待=${ms(dwell)}ms`,
    `起点(中心/尺寸)=${ms(start.center)}/${ms(start.size)}px`,
    `终点(中心/尺寸)=${ms(end.center)}/${ms(end.size)}px`,
    `交接=${ms(duration)}ms`, `时间戳=${ms(exitAt)}→${ms(stages.complete)}ms`,
    `朝向=${oriented ? expectedRotation === 'none' ? '0deg' : expectedRotation : '异常'}`,
    ...(!ok ? [`state=${JSON.stringify({ stages, landed, still, waiting: waiting.length,
      waitingPoolVisible: waiting.some(frame => frame.poolVisible), returning: returning.length,
      claimed: claimed.length, completed: completed.length, before: before.center })}`] : []),
  ].join(' '));
}

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function fixture(page) {
  const ids = [0, 1, 2, 3];
  const records = [];
  let socket;
  let revision = 0;
  let lastDiscard = null;
  const roomId = 'rzw25';
  const roomCode = '000025';
  const send = (type, payload) => socket.send(JSON.stringify({
    protocolVersion: 2, roomId, gameRevision: revision, type, payload,
  }));
  const event = payload => send('game_event', payload);
  const player = id => ({
    id, hand: [], handCount: 13, pengArea: [], gangArea: [], isBaoTing: false,
    hasBaoTing: false, hasTongXingZheng: false,
    discardHistory: records.filter(record => record.playerId === id && !record.claimType).map(record => record.card),
  });
  const sync = () => send('state_sync', {
    gameRevision: revision, selfPlayerId: 0, dealer: 0, currentPlayer: lastDiscard?.playerId ?? 0,
    phase: lastDiscard ? 'response' : 'discard', wallRemaining: 52, turnCount: records.length,
    self: player(0), opponents: ids.slice(1).map(player),
    discardRecords: records, discardPool: records.filter(record => !record.claimType).map(record => record.card),
    lastDiscard, lastDrawn: null, pendingDecision: null, settlement: null, revealedSeed: null,
  });

  await page.routeWebSocket('**/game-ws', ws => {
    socket = ws;
    socket.onMessage(raw => {
      if (JSON.parse(raw).type !== 'create_room') return;
      send('room_created', { roomId, roomCode, playerId: 0, resumeToken: 'rzw25-fixture' });
      send('room_state', {
        roomId, roomCode, selfPlayerId: 0, status: 'playing', roomRevision: 1,
        seats: ids.map(playerId => ({
          playerId, nickname: `座位 ${playerId}`, connected: true, ready: true, control: 'human', isHost: playerId === 0,
        })),
      });
      sync();
    });
  });
  await page.goto(baseURL);
  await page.getByRole('button', { name: '联机对战' }).click();
  await page.getByRole('button', { name: '创建房间' }).click();
  await page.locator('[data-game-table]').waitFor();
  return {
    discard(playerId, card) {
      revision++;
      lastDiscard = { playerId, card };
      records.push(lastDiscard);
      event({ type: 'discard', player: playerId, card });
      sync();
    },
    resolve(claimType) {
      revision++;
      const { playerId, card } = lastDiscard;
      const player = (playerId + 1) % 4;
      if (claimType) {
        lastDiscard.claimType = claimType;
        lastDiscard.claimedBy = player;
        const type = claimType === 'ming_gang' ? 'gang' : claimType;
        event({ type, player, fromPlayer: playerId, card, gangType: 'ming', isSelfDraw: false });
      } else {
        event({ type: 'draw', player, wallRemaining: 51 });
      }
      lastDiscard = null;
      sync();
    },
  };
}

async function readEntries(page, expected) {
  await page.waitForFunction(count => {
    const entries = Object.values(window.rzw25);
    return entries.length >= count && entries.slice(0, count).every(entry => entry.done);
  }, expected, { timeout: 15_000 });
  return page.evaluate(() => Object.values(window.rzw25));
}

async function onlineCase(viewportName, viewport, kind) {
  const record = kind === 'flight' && viewportName === 'mobile' && evidence;
  const context = await browser.newContext({
    viewport, reducedMotion: kind === 'reduced' ? 'reduce' : 'no-preference',
    ...(record ? { recordVideo: { dir: evidence, size: viewport } } : {}),
  });
  const page = await context.newPage();
  page.on('pageerror', error => report(`联机 ${viewportName} 页面错误`, false, error.message));
  try {
    await startSampling(page);
    const game = await fixture(page);
    if (kind === 'flight' || kind === 'reduced') {
      for (const [i, position] of positions.entries()) {
        game.discard(i, { suit: 'wan', rank: i + 2 });
        await page.locator(`[data-discard-event][data-player-id="${i}"]`).waitFor();
        await delay(200);
        game.resolve();
        const entries = await readEntries(page, i + 1);
        assess(entries[i], `联机 ${viewportName} ${position} ${kind}`, kind);
      }
    } else if (kind === 'claimed') {
      for (const [i, claimType] of ['peng', 'ming_gang', 'hu'].entries()) {
        game.discard(i, { suit: 'tong', rank: i + 3 });
        await page.locator(`[data-discard-event][data-player-id="${i}"]`).waitFor();
        game.resolve(claimType);
        assess((await readEntries(page, i + 1))[i], `联机 ${claimType}`, 'claimed');
      }
    } else if (kind === 'rapid') {
      for (let i = 0; i < 10; i++) {
        const rank = i === 4 ? 2 : i % 8 + 2; // 底家两张同名牌在不同槽位交接。
        game.discard(i % 4, { suit: i < 8 ? 'tong' : 'tiao', rank });
        game.resolve();
        await delay(100);
      }
      const entries = await readEntries(page, 10);
      for (const [i, entry] of entries.entries()) assess(entry, `联机快打 ${i + 1}/10 ${entry.position}`);
      const overlap = Math.max(...entries.flatMap(entry => entry.frames.map(frame => entries.filter(other =>
        other.frames.some(candidate => candidate.t === frame.t && candidate.stage === 'returning')).length)));
      report('联机快打 10 张', entries.length === 10 && overlap >= 2, `并行飞行=${overlap}`);
    } else {
      game.discard(3, { suit: 'tong', rank: 8 });
      await page.locator('[data-pending-discard="waiting"]').waitFor();
      game.resolve();
      await page.locator('[data-pending-discard="returning"]').waitFor();
      await page.setViewportSize({ width: viewport.width - 180, height: viewport.height - 80 });
      const [entry] = await readEntries(page, 1);
      assess(entry, '联机飞行中重排 left');
      const oldSlot = entry.frames.find(frame => frame.stage === 'returning')?.slotRect;
      const newSlot = entry.frames.find(frame => frame.stage === 'complete')?.slotRect;
      const shift = distance(oldSlot, newSlot);
      report('联机重排槽位变化', Number.isFinite(shift.center) && shift.center > 2, `中心移动=${shift.center.toFixed(1)}px`);
    }
  } finally {
    const video = page.video();
    await context.close();
    if (record && video) {
      await video.saveAs(join(evidence, 'RZW-25-mobile.webm'));
      await video.delete();
      console.log(`视频 ${join(evidence, 'RZW-25-mobile.webm')}`);
    }
  }
}

async function localCase(viewportName, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', error => report(`单机 ${viewportName} 页面错误`, false, error.message));
  try {
    await page.addInitScript(() => localStorage.setItem('rz-mahjong-ai-action-interval-ms', '100'));
    await startSampling(page);
    await page.goto(baseURL);
    await page.getByRole('button', { name: '设置随机数种子' }).click();
    await page.locator('#local-game-seed').fill(String(seed));
    await page.getByRole('button', { name: '单机开始' }).click();
    if (viewportName === 'mobile') await page.getByRole('button', { name: '展开牌桌辅助工具' }).click();
    await page.getByRole('button', { name: '开启托管' }).click();
    await page.waitForFunction(seats => seats.every(position => Object.values(window.rzw25).some(
      entry => entry.position === position && entry.done && entry.frames.some(frame => frame.stage === 'returning'),
    )), positions, { timeout: 30_000 });
    const entries = await page.evaluate(() => Object.values(window.rzw25));
    for (const position of positions) {
      const entry = entries.find(entry => entry.position === position && entry.done
        && entry.frames.some(frame => frame.stage === 'returning'));
      assess(entry, `单机 ${viewportName} ${position} seed=${seed}`);
    }
  } finally {
    await context.close();
  }
}

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const cases = [
    ...Object.entries(viewports).flatMap(([name, viewport]) => [
      [`联机 ${name}`, () => onlineCase(name, viewport, 'flight')],
      [`单机 ${name}`, () => localCase(name, viewport)],
    ]),
    ['联机 reduced motion', () => onlineCase('mobile', viewports.mobile, 'reduced')],
    ['联机吃走', () => onlineCase('desktop', viewports.desktop, 'claimed')],
    ['联机快打', () => onlineCase('mobile', viewports.mobile, 'rapid')],
    ['联机飞行中重排', () => onlineCase('desktop', viewports.desktop, 'resize')],
  ];
  for (const [label, run] of cases) {
    try {
      await run();
    } catch (error) {
      report(label, false, error.message);
    }
  }
} finally {
  await browser.close();
}
process.exitCode = failures ? 1 : 0;
