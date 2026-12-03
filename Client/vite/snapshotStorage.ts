import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readdir,
  rename,
  rm,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

export const SNAPSHOT_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;
export const SNAPSHOT_SESSION_DIRECTORY = 'session';

const SESSION_ENDPOINT = '/api/snapshots/session';
const SNAPSHOT_ENDPOINT = '/api/snapshots';
const AGENT_DECISION_ENDPOINT = '/api/agent-decisions';
const MAX_REQUEST_BYTES = 5 * 1024 * 1024;
const SNAPSHOT_FILE_PATTERN = /^rzmajiang-snapshot-\d+-player-[0-3]\.yaml$/;
const AGENT_DECISION_FILE_PATTERN = /^rzmajiang-decision-\d+-player-[0-3]\.yaml$/;

export interface SnapshotSessionResult {
  sessionDirectory: string;
  removedSnapshots: number;
  archivedSession: string | null;
}

export function defaultSnapshotRoot(): string {
  return path.join(homedir(), '.majiang');
}

export async function prepareSnapshotSession(
  snapshotRoot = defaultSnapshotRoot(),
  now = new Date(),
): Promise<SnapshotSessionResult> {
  await mkdir(snapshotRoot, { recursive: true });
  const cutoff = now.getTime() - SNAPSHOT_RETENTION_MS;
  const removedSnapshots = await removeExpiredSnapshots(snapshotRoot, cutoff, snapshotRoot);
  const sessionDirectory = path.join(snapshotRoot, SNAPSHOT_SESSION_DIRECTORY);
  const archivedSession = await rotateCurrentSession(sessionDirectory, snapshotRoot, now);
  await mkdir(sessionDirectory, { recursive: true });

  return { sessionDirectory, removedSnapshots, archivedSession };
}

export async function writeSnapshotYaml(
  fileName: string,
  yaml: string,
  snapshotRoot = defaultSnapshotRoot(),
): Promise<string> {
  return writeYamlArtifact(fileName, yaml, SNAPSHOT_FILE_PATTERN, '快照', snapshotRoot);
}

export async function writeAgentDecisionYaml(
  fileName: string,
  yaml: string,
  snapshotRoot = defaultSnapshotRoot(),
): Promise<string> {
  return writeYamlArtifact(fileName, yaml, AGENT_DECISION_FILE_PATTERN, 'Agent 决策', snapshotRoot);
}

async function writeYamlArtifact(
  fileName: string,
  yaml: string,
  filePattern: RegExp,
  artifactLabel: string,
  snapshotRoot: string,
): Promise<string> {
  if (!filePattern.test(fileName)) {
    throw new Error(`${artifactLabel}文件名不合法`);
  }
  if (!yaml.startsWith('---\n')) {
    throw new Error(`${artifactLabel}内容不是预期的 YAML 文档`);
  }

  const sessionDirectory = path.join(snapshotRoot, SNAPSHOT_SESSION_DIRECTORY);
  await mkdir(sessionDirectory, { recursive: true });
  const target = path.join(sessionDirectory, fileName);
  const temporary = path.join(sessionDirectory, `.${fileName}.${randomUUID()}.tmp`);

  await writeFile(temporary, yaml, 'utf8');
  await rename(temporary, target);
  return target;
}

export function snapshotStoragePlugin(snapshotRoot = defaultSnapshotRoot()): Plugin {
  const middleware = createSnapshotStorageMiddleware(snapshotRoot);
  return {
    name: 'rzmajiang-snapshot-storage',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

function createSnapshotStorageMiddleware(snapshotRoot: string) {
  return async (
    request: IncomingMessage,
    response: ServerResponse,
    next: () => void,
  ): Promise<void> => {
    const pathname = request.url?.split('?', 1)[0];
    if (request.method === 'POST' && pathname === SESSION_ENDPOINT) {
      try {
        const result = await prepareSnapshotSession(snapshotRoot);
        sendJson(response, 200, {
          ok: true,
          sessionDirectory: result.sessionDirectory,
          removedSnapshots: result.removedSnapshots,
        });
      } catch (error) {
        sendStorageError(response, error);
      }
      return;
    }

    if (request.method === 'POST' && pathname === SNAPSHOT_ENDPOINT) {
      try {
        const body = await readJsonBody(request) as { fileName?: unknown; yaml?: unknown };
        if (typeof body.fileName !== 'string' || typeof body.yaml !== 'string') {
          sendJson(response, 400, { ok: false, error: '缺少 fileName 或 yaml' });
          return;
        }
        const filePath = await writeSnapshotYaml(body.fileName, body.yaml, snapshotRoot);
        sendJson(response, 200, { ok: true, filePath });
      } catch (error) {
        sendStorageError(response, error);
      }
      return;
    }

    if (request.method === 'POST' && pathname === AGENT_DECISION_ENDPOINT) {
      try {
        const body = await readJsonBody(request) as { fileName?: unknown; yaml?: unknown };
        if (typeof body.fileName !== 'string' || typeof body.yaml !== 'string') {
          sendJson(response, 400, { ok: false, error: '缺少 fileName 或 yaml' });
          return;
        }
        const filePath = await writeAgentDecisionYaml(body.fileName, body.yaml, snapshotRoot);
        sendJson(response, 200, { ok: true, filePath });
      } catch (error) {
        sendStorageError(response, error);
      }
      return;
    }

    next();
  };
}

async function rotateCurrentSession(
  sessionDirectory: string,
  snapshotRoot: string,
  now: Date,
): Promise<string | null> {
  let entries;
  try {
    entries = await readdir(sessionDirectory);
  } catch (error) {
    if (isMissingFileError(error)) return null;
    throw error;
  }

  if (entries.length === 0) {
    await rm(sessionDirectory, { recursive: false, force: true });
    return null;
  }

  const timestamp = now.toISOString().replace(/[:.]/g, '-');
  let suffix = 0;
  let archiveDirectory: string;
  while (true) {
    const suffixText = suffix === 0 ? '' : `-${suffix}`;
    archiveDirectory = path.join(snapshotRoot, `session-${timestamp}${suffixText}`);
    try {
      await stat(archiveDirectory);
      suffix += 1;
    } catch (error) {
      if (isMissingFileError(error)) break;
      throw error;
    }
  }

  await rename(sessionDirectory, archiveDirectory);
  return archiveDirectory;
}

async function removeExpiredSnapshots(
  directory: string,
  cutoff: number,
  root: string,
): Promise<number> {
  let removed = 0;
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      removed += await removeExpiredSnapshots(entryPath, cutoff, root);
      if (entryPath !== root && (await readdir(entryPath)).length === 0) {
        await rm(entryPath, { recursive: false, force: true });
      }
      continue;
    }
    if (
      !entry.isFile()
      || (!SNAPSHOT_FILE_PATTERN.test(entry.name) && !AGENT_DECISION_FILE_PATTERN.test(entry.name))
    ) continue;
    const fileStats = await stat(entryPath);
    if (fileStats.mtimeMs < cutoff) {
      await unlink(entryPath);
      removed += 1;
    }
  }

  return removed;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > MAX_REQUEST_BYTES) {
      throw new Error('牌局记录超过 5 MB 限制');
    }
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

function sendStorageError(response: ServerResponse, error: unknown): void {
  const message = error instanceof Error ? error.message : '快照存储失败';
  const status = message.includes('不合法') || message.includes('YAML') || message.includes('JSON')
    ? 400
    : 500;
  sendJson(response, status, { ok: false, error: message });
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
