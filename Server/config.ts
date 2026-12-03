export interface OnlineServerConfig {
  host: string;
  port: number;
  path: string;
  maxPayloadBytes: number;
  allowedOrigins: string[];
  decisionTimeoutMs: number;
  disconnectGraceMs: number;
}

export function loadOnlineServerConfig(
  environment: NodeJS.ProcessEnv = process.env,
): OnlineServerConfig {
  return {
    host: environment.MAHJONG_ONLINE_HOST || '127.0.0.1',
    port: positiveInteger(environment.MAHJONG_ONLINE_PORT, 8788),
    path: normalizePath(environment.MAHJONG_ONLINE_PATH || '/game-ws'),
    maxPayloadBytes: positiveInteger(environment.MAHJONG_ONLINE_MAX_PAYLOAD_BYTES, 64 * 1024),
    allowedOrigins: (environment.MAHJONG_ONLINE_ALLOWED_ORIGINS || '')
      .split(',')
      .map(value => value.trim())
      .filter(Boolean),
    decisionTimeoutMs: positiveInteger(environment.MAHJONG_ONLINE_DECISION_TIMEOUT_MS, 90_000),
    disconnectGraceMs: nonNegativeInteger(environment.MAHJONG_ONLINE_DISCONNECT_GRACE_MS, 15_000),
  };
}

function normalizePath(value: string): string {
  return value.startsWith('/') ? value : `/${value}`;
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function nonNegativeInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}
