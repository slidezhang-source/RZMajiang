// Run the actual engine to settlement. Rotate the four strategies over identical starts.
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

const count = Number(process.argv[2] ?? 16);
const start = Number(process.argv[3] ?? 10001);
const opponent = process.argv[4] ?? 'mixed';
const legacy = ['balanced', 'conservative', 'high_variance'];
assert.ok(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(start));
assert.ok(['mixed', ...legacy].includes(opponent));
const seats = ['expert', ...(opponent === 'mixed' ? legacy : Array(3).fill(opponent))];
const vite = await createServer({ configFile: 'vitest.config.ts', server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'silent' });
try {
  const { GameEngine } = await vite.ssrLoadModule('@engine/engine');
  const { DEFAULT_RULE_PRESET } = await vite.ssrLoadModule('/Client/src/rules/ruleProfiles');
  const { decideExpert } = await vite.ssrLoadModule('/Engine/agent/expert/index.ts');
  const { decideGuizhou } = await vite.ssrLoadModule('/Agent/algorithm');
  const { createAgentDecisionRequest, resolveAgentStrategyConfig } = await vite.ssrLoadModule('@engine/agent/protocol');
  assert.equal(DEFAULT_RULE_PRESET.id, 'jian-gang-five');
  const stats = Object.fromEntries(seats.map(p => [p, {
    games: 0, wins: 0, ronLoss: 0, ting: 0, net: 0, pattern: 0, ji: 0, gang: 0, kongs: 0, peng: 0,
  }]));
  const times = [], blocks = [];
  let draws = 0;
  for (let seed = start; seed < start + count; seed++) {
    let block = 0;
    for (let offset = 0; offset < 4; offset++) {
      const order = seats.map((_, i) => seats[(i + offset) % 4]);
      const game = new GameEngine(DEFAULT_RULE_PRESET);
      const pending = [];
      let result;
      game.on('action:request', e => pending.push(e.snapshot));
      game.on('game:over', e => { result = e.result; });
      game.on('gang', e => stats[order[e.player]].kongs++);
      game.on('peng', e => stats[order[e.player]].peng++);
      game.start({ humanSeat: 1, seed });
      let steps = 0;
      while (!result) {
        const snapshot = pending.shift();
        assert.ok(snapshot && ++steps < 400, 'stalled at seed ' + seed);
        const id = snapshot.playerId;
        const profile = order[id];
        let action;
        if (profile === 'expert') {
          const t = performance.now();
          action = decideExpert(snapshot).action;
          times.push(performance.now() - t);
        } else {
          const request = createAgentDecisionRequest({ snapshot, sessionId: 'bench', requestId: String(steps),
            strategy: resolveAgentStrategyConfig({ profile, decisionMode: 'algorithm' }) });
          const choice = decideGuizhou(request);
          action = request.candidates.find(c => c.actionId === choice.actionId).action;
        }
        assert.ok(game.play(id, action).accepted, 'rejected at seed ' + seed);
      }
      assert.equal(Object.values(result.totals).reduce((x, y) => x + y), 0);
      if (result.paymentType === 'liuju') draws++;
      block += result.totals[order.indexOf('expert')];
      order.forEach((p, id) => {
        const m = stats[p];
        m.games++;
        m.net += result.totals[id];
        for (const key of ['ji', 'gang', 'pattern']) m[key] += result.scoreBreakdowns[id][key];
        m.wins += Number(result.huPlayers.includes(id));
        m.ting += Number(result.tingStatus[id]);
        m.ronLoss += Number(result.dianPaoPlayer === id);
      });
    }
    blocks.push(block / 4);
    if ((seed - start + 1) % 25 === 0) console.error(seed, stats.expert);
  }
  const mean = stats.expert.net / stats.expert.games;
  const se = Math.sqrt(blocks.reduce((total, x) => total + (x - mean) ** 2, 0) / ((count - 1) * count));
  times.sort((a, b) => a - b);
  const latencyMs = { decisions: times.length, p50: times[Math.floor(times.length / 2)],
    p95: times[Math.floor(times.length * 0.95)], p99: times[Math.floor(times.length * 0.99)], max: times.at(-1) };
  console.log(JSON.stringify({ preset: DEFAULT_RULE_PRESET.id, start, count, opponent, draws, stats,
    mean, approx95: [mean - 1.96 * se, mean + 1.96 * se], latencyMs }, null, 2));
} finally {
  await vite.close();
}
