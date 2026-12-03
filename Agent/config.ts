export interface AgentServiceConfig {
  host: string;
  port: number;
  provider: 'deepseek' | 'fake';
  baseUrl: string;
  model: string;
  apiKey: string | undefined;
  maxRequestBytes: number;
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadAgentServiceConfig(
  environment: NodeJS.ProcessEnv = process.env,
): AgentServiceConfig {
  const provider = environment.MAHJONG_AGENT_PROVIDER === 'fake' ? 'fake' : 'deepseek';
  return {
    host: environment.MAHJONG_AGENT_HOST || '127.0.0.1',
    port: positiveInteger(environment.MAHJONG_AGENT_PORT, 8787),
    provider,
    baseUrl: (environment.MAHJONG_AGENT_BASE_URL || 'https://api.deepseek.com/anthropic').replace(/\/$/, ''),
    model: environment.MAHJONG_AGENT_MODEL || 'deepseek-v4-flash',
    apiKey: environment.MAHJONG_AGENT_API_KEY || environment.ANTHROPIC_API_KEY,
    maxRequestBytes: positiveInteger(environment.MAHJONG_AGENT_MAX_REQUEST_BYTES, 1024 * 1024),
  };
}
