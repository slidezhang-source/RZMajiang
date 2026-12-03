import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [baseline, gameArg = '48', repeatArg = '3'] = process.argv.slice(2);
const games = Number(gameArg);
const repeats = Number(repeatArg);
if (!baseline || !Number.isSafeInteger(games) || games <= 0
  || !Number.isSafeInteger(repeats) || repeats <= 0) {
  throw new Error('Usage: node artifacts/benchmark-algorithm-engine.mjs BASELINE_REF [games] [repeats]');
}

const legacyPaths = ['Engine/agent/features.ts', 'Engine/engine.ts'];
const commit = execFileSync('git', ['rev-parse', '--verify', `${baseline}^{commit}`], { cwd: root, encoding: 'utf8' }).trim();
const legacy = new Map(legacyPaths.map(path => [
  path, execFileSync('git', ['show', `${commit}:${path}`], { cwd: root, encoding: 'utf8' }),
]));

// Compile both builds with the same strategies and rules, swapping only the optimized paths.
const harness = `
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { GameEngine } from './Engine/engine';
import { createSeededRandom, shuffle } from './Engine/core/table';
import { allCards } from './Engine/types/card';
import { calculateShanten } from './Engine/agent/features';
import { createAgentDecisionRequest } from './Engine/agent/protocol';
import { JIAN_GANG_FIVE } from './Engine/config/jianGangFive';
import { MahjongLogicDecisionEngine } from './Agent/algorithm';

const games = Number(process.argv[2]);
const profiles = ['conservative', 'balanced', 'high_variance'];
const trace = createHash('sha256');
const handTrace = createHash('sha256');
const random = createSeededRandom(0x5613cad);
const wall = allCards();
let fullMs = 0, featureMs = 0, scoringMs = 0, replayMs = 0, decisions = 0;

for (let index = -8; index < games; index++) {
  const seed = Math.floor(random() * 0x100000000);
  const target = (index + 8) % 4;
  const profile = profiles[Math.floor((index + 8) / 4) % profiles.length];
  const actions = [];
  const engine = new GameEngine(JIAN_GANG_FIVE);
  const ai = new MahjongLogicDecisionEngine();
  let result;
  engine.on('game:over', event => { result = event.result; });
  for (let seat = 0; seat < 4; seat++) {
    engine.setAI(seat, { onActionRequest(snapshot) {
      const begin = performance.now();
      const request = createAgentDecisionRequest({
        requestId: 'benchmark', sessionId: String(seed), snapshot,
        strategy: { profile: seat === target ? profile : 'balanced', decisionMode: 'algorithm' },
      });
      const prepared = performance.now();
      const decision = ai.decide(request);
      const selected = request.candidates.find(candidate => candidate.actionId === decision.actionId);
      const end = performance.now();
      if (!selected) throw new Error('Algorithm returned an unknown action');
      if (index >= 0) { featureMs += prepared - begin; scoringMs += end - prepared; }
      actions.push([seat, selected.action]);
      return selected.action;
    } });
  }
  const started = performance.now();
  engine.start({ seed, humanSeat: 1 });
  const elapsed = performance.now() - started;
  if (!result) throw new Error('Missing settlement');

  const replay = new GameEngine(JIAN_GANG_FIVE);
  let cursor = 0;
  let replayResult;
  replay.on('game:over', event => { replayResult = event.result; });
  for (let seat = 0; seat < 4; seat++) {
    replay.setAI(seat, { onActionRequest() {
      const action = actions[cursor++];
      if (action?.[0] !== seat) throw new Error('Replay seat mismatch');
      return action[1];
    } });
  }
  const replayStarted = performance.now();
  replay.start({ seed, humanSeat: 1 });
  const replayElapsed = performance.now() - replayStarted;
  const settlement = JSON.stringify(result);
  if (cursor !== actions.length || JSON.stringify(replayResult) !== settlement) {
    throw new Error('Replay settlement mismatch');
  }
  if (index >= 0) {
    fullMs += elapsed;
    replayMs += replayElapsed;
    decisions += actions.length;
    trace.update(JSON.stringify(actions)).update(settlement);
  }
}

for (let index = 0; index < 20_000; index++) {
  const melds = index % 5;
  const suits = index % 3 === 0 ? wall.slice(0, 72) : wall;
  const hand = shuffle(suits, random).slice(0, 13 - 3 * melds + (index % 2));
  handTrace.update(String(calculateShanten(hand, melds)) + ',');
}
console.log(JSON.stringify({ fullMs, featureMs, scoringMs, replayMs, decisions,
  gameFingerprint: trace.digest('hex'), shantenFingerprint: handTrace.digest('hex') }));
`;

const directory = await mkdtemp(join(tmpdir(), 'rz-performance-'));
try {
  const bundles = ['baseline', 'optimized'].map(name => join(directory, `${name}.mjs`));
  for (const [index, outfile] of bundles.entries()) {
    await build({
      stdin: { contents: harness, resolveDir: root, loader: 'ts' },
      outfile, bundle: true, platform: 'node', format: 'esm',
      plugins: [{
        name: 'benchmark-inputs',
        setup(builder) {
          builder.onLoad({ filter: /\.json5$/ }, async ({ path }) => ({
            contents: `export default ${JSON.stringify(await readFile(path, 'utf8'))};`,
            loader: 'js',
          }));
          if (index === 0) builder.onLoad({ filter: /\/(features|engine)\.ts$/ }, ({ path }) => {
            const contents = legacy.get(relative(root, path));
            return contents === undefined ? undefined : { contents, resolveDir: dirname(path), loader: 'ts' };
          });
        },
      }],
    });
  }
  const measures = { baseline: [], optimized: [] };
  for (let repeat = 0; repeat < repeats; repeat++) {
    for (const index of repeat % 2 ? [1, 0] : [0, 1]) {
      const name = index ? 'optimized' : 'baseline';
      const result = JSON.parse(execFileSync(process.execPath, [bundles[index], String(games)], { encoding: 'utf8' }));
      measures[name].push(result);
      process.stderr.write(`${name} ${repeat + 1}/${repeats}: ${result.fullMs.toFixed(1)} ms\n`);
    }
  }
  const all = [...measures.baseline, ...measures.optimized];
  for (const key of ['gameFingerprint', 'shantenFingerprint', 'decisions']) {
    if (!all.every(result => result[key] === all[0][key])) throw new Error(`Mismatch: ${key}`);
  }
  const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    return (sorted[Math.floor(values.length / 2)] + sorted[Math.floor((values.length - 1) / 2)]) / 2;
  };
  const summary = Object.fromEntries(['fullMs', 'featureMs', 'scoringMs', 'replayMs'].map(key => {
    const before = median(measures.baseline.map(result => result[key]));
    const after = median(measures.optimized.map(result => result[key]));
    return [key, { before, after, speedup: before / after }];
  }));
  console.log(JSON.stringify({ baseline: commit, node: process.version, games, repeats, warmupGames: 8,
    shantenHands: 20_000, decisions: all[0].decisions, gameFingerprint: all[0].gameFingerprint,
    shantenFingerprint: all[0].shantenFingerprint, summary, measures }, null, 2));
} finally {
  await rm(directory, { recursive: true, force: true });
}
