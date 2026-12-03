import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { loadAgentServiceConfig } from './config';
import { MahjongDecisionService } from './decisionService';
import { AnthropicCompatibleProvider, FakeProvider } from './provider';
import { loadRulesMemory } from './prompt';

const config = loadAgentServiceConfig();
const rules = await loadRulesMemory();
const provider = config.provider === 'fake'
  ? new FakeProvider()
  : new AnthropicCompatibleProvider(config, rules);
const service = new MahjongDecisionService(provider, config, rules);

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > config.maxRequestBytes) throw new Error('请求体超过大小限制');
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer(async (request, response) => {
  const pathname = request.url?.split('?', 1)[0];
  if (request.method === 'GET' && pathname === '/health') {
    sendJson(response, 200, {
      ok: true,
      provider: config.provider,
      model: config.provider === 'fake' ? 'deterministic-fake' : config.model,
      configured: config.provider === 'fake' || Boolean(config.apiKey),
      decisionModes: ['agent', 'algorithm'],
      algorithmRuleSets: ['guizhou'],
      ruleVersion: rules.version,
      ruleHash: rules.hash,
    });
    return;
  }

  if (request.method === 'POST' && pathname === '/v1/mahjong/decisions') {
    try {
      sendJson(response, 200, await service.decide(await readJson(request)));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Agent 决策失败';
      console.error(`[Agent] 决策失败: ${message}`);
      const invalidRequest = /请求|协议|关联|快照|候选|策略|attempt|指纹/.test(message);
      sendJson(response, invalidRequest ? 400 : 502, { ok: false, error: message });
    }
    return;
  }

  sendJson(response, 404, { ok: false, error: 'Not found' });
});

server.listen(config.port, config.host, () => {
  console.log(`Mahjong Agent listening on http://${config.host}:${config.port}`);
  console.log(`Provider: ${config.provider}; model: ${config.provider === 'fake' ? 'deterministic-fake' : config.model}; rules: ${rules.version}`);
});

function shutdown(): void {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
