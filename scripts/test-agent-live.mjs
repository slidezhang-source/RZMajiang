import {
  GameEngine,
  createAgentDecisionRequest,
} from '../dist/index.js';

const endpoint = process.env.MAHJONG_AGENT_TEST_ENDPOINT
  || 'http://127.0.0.1:8787/v1/mahjong/decisions';

let snapshot;
const engine = new GameEngine();
engine.on('action:request', event => {
  if (!snapshot && event.player === 0) snapshot = event.snapshot;
});
engine.start(0);

if (!snapshot) throw new Error('未能从真实引擎对局中获取玩家决策快照');

const request = createAgentDecisionRequest({
  requestId: crypto.randomUUID(),
  sessionId: `live-smoke-${Date.now()}`,
  snapshot,
  strategy: { profile: 'balanced', strategyVersion: 'live-smoke-v1' },
});

const response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(request),
});
const body = await response.json();

if (!response.ok) {
  throw new Error(`Agent 返回 HTTP ${response.status}: ${body.error || JSON.stringify(body)}`);
}
if (body.requestId !== request.requestId || body.decisionId !== request.decisionId) {
  throw new Error('Agent 响应与引擎决策快照不匹配');
}
if (!request.candidates.some(candidate => candidate.actionId === body.actionId)) {
  throw new Error(`Agent 返回了非法 actionId: ${String(body.actionId)}`);
}
if (typeof body.model !== 'string' || body.model.startsWith('deterministic-')) {
  throw new Error(`未使用真实模型: ${String(body.model)}`);
}

console.log(JSON.stringify({
  ok: true,
  model: body.model,
  latencyMs: body.latencyMs,
  actionId: body.actionId,
  candidateCount: request.candidates.length,
  decisionId: request.decisionId,
}));
