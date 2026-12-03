import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { rm } from 'node:fs/promises';
import {
  prepareSnapshotSession,
  SNAPSHOT_RETENTION_MS,
  writeAgentDecisionYaml,
  writeSnapshotYaml,
} from './snapshotStorage';

const tempDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirectories.splice(0).map(directory => (
    rm(directory, { recursive: true, force: true })
  )));
});

async function makeSnapshotRoot(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'rzmajiang-snapshots-'));
  tempDirectories.push(directory);
  return directory;
}

describe('snapshot storage', () => {
  it('创建当前 session，并把上一局轮转保存', async () => {
    const root = await makeSnapshotRoot();
    const first = await prepareSnapshotSession(root, new Date('2026-08-11T12:00:00.000Z'));
    await writeSnapshotYaml(
      'rzmajiang-snapshot-1-player-0.yaml',
      '---\nsnapshotCount: 1\n',
      root,
    );

    const second = await prepareSnapshotSession(root, new Date('2026-08-11T13:00:00.000Z'));

    expect(first.sessionDirectory).toBe(path.join(root, 'session'));
    expect(second.archivedSession).toBe(path.join(root, 'session-2026-08-11T13-00-00-000Z'));
    expect(await readdir(path.join(root, 'session'))).toEqual([]);
    expect(await readFile(
      path.join(second.archivedSession!, 'rzmajiang-snapshot-1-player-0.yaml'),
      'utf8',
    )).toContain('snapshotCount: 1');
  });

  it('清除超过三天的快照并保留较新的快照', async () => {
    const root = await makeSnapshotRoot();
    await prepareSnapshotSession(root, new Date('2026-08-11T12:00:00.000Z'));
    const oldFile = path.join(root, 'session', 'rzmajiang-snapshot-1-player-0.yaml');
    const recentFile = path.join(root, 'session', 'rzmajiang-snapshot-2-player-1.yaml');
    const oldDecision = path.join(root, 'session', 'rzmajiang-decision-1-player-0.yaml');
    await writeFile(oldFile, '---\nold: true\n');
    await writeFile(recentFile, '---\nrecent: true\n');
    await writeFile(oldDecision, '---\noldDecision: true\n');
    const now = new Date('2026-08-11T12:00:00.000Z');
    const oldTime = new Date(now.getTime() - SNAPSHOT_RETENTION_MS - 1);
    const recentTime = new Date(now.getTime() - SNAPSHOT_RETENTION_MS + 1);
    await utimes(oldFile, oldTime, oldTime);
    await utimes(oldDecision, oldTime, oldTime);
    await utimes(recentFile, recentTime, recentTime);

    const result = await prepareSnapshotSession(root, now);

    expect(result.removedSnapshots).toBe(2);
    expect(result.archivedSession).not.toBeNull();
    expect(await readdir(result.archivedSession!)).toEqual([
      'rzmajiang-snapshot-2-player-1.yaml',
    ]);
  });

  it('拒绝越过 session 目录的文件名', async () => {
    const root = await makeSnapshotRoot();
    await expect(writeSnapshotYaml('../snapshot.yaml', '---\nvalue: 1\n', root))
      .rejects.toThrow('快照文件名不合法');
    await expect(writeAgentDecisionYaml('../decision.yaml', '---\nvalue: 1\n', root))
      .rejects.toThrow('Agent 决策文件名不合法');
  });

  it('原子写入 Agent 决策伴随文件', async () => {
    const root = await makeSnapshotRoot();

    const target = await writeAgentDecisionYaml(
      'rzmajiang-decision-12-player-3.yaml',
      '---\nformat: "rzmajiang-agent-decision"\n',
      root,
    );

    expect(target).toBe(path.join(root, 'session', 'rzmajiang-decision-12-player-3.yaml'));
    expect(await readFile(target, 'utf8')).toContain('rzmajiang-agent-decision');
  });
});
