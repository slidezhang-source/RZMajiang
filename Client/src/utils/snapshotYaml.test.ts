import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import {
  createSnapshotExportDocument,
  downloadSnapshotsAsYaml,
  snapshotsToYaml,
} from './snapshotYaml';

const snapshot: DecisionSnapshot = {
  snapshotVersion: 2,
  decisionId: 7,
  playerId: 0,
  dealer: 2,
  currentPlayer: 1,
  phase: 'response',
  turnCount: 5,
  wallRemaining: 38,
  self: {
    id: 0,
    hand: [{ suit: 'wan', rank: 3 }],
    pengArea: [],
    gangArea: [],
    isBaoTing: false,
    hasBaoTing: false,
    hasTongXingZheng: false,
  },
  opponents: [
    {
      id: 1,
      handCount: 10,
      pengArea: [{ suit: 'tiao', rank: 2 }],
      gangArea: [],
      isBaoTing: true,
      hasBaoTing: true,
      hasTongXingZheng: true,
    },
  ],
  discardsByPlayer: {
    0: [{ suit: 'wan', rank: 7 }],
    1: [{ suit: 'tiao', rank: 2 }],
    2: [],
    3: [],
  },
  decisionContext: {
    kind: 'discard_response',
    discard: { playerId: 1, card: { suit: 'tiao', rank: 2 } },
  },
  availableActions: [
    {
      type: 'peng',
      discard: { suit: 'tiao', rank: 2 },
      respondingTo: { playerId: 1, card: { suit: 'tiao', rank: 2 } },
    },
    { type: 'pass' },
  ],
};

describe('snapshotYaml', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('生成带版本、导出时间和数量的结构化文档', () => {
    const document = createSnapshotExportDocument(
      [snapshot],
      new Date('2026-08-11T12:30:00.000Z'),
    );

    expect(document).toEqual({
      format: 'rzmajiang-ai-decision-snapshots',
      schemaVersion: 1,
      exportedAt: '2026-08-11T12:30:00.000Z',
      snapshotCount: 1,
      snapshots: [snapshot],
    });
  });

  it('导出可读的 YAML，并保留嵌套牌面和动作信息', () => {
    const yaml = snapshotsToYaml(
      [snapshot],
      new Date('2026-08-11T12:30:00.000Z'),
    );

    expect(yaml).toContain('format: "rzmajiang-ai-decision-snapshots"');
    expect(yaml).toContain('snapshotCount: 1');
    expect(yaml).toContain('decisionId: 7');
    expect(yaml).toContain('kind: "discard_response"');
    expect(yaml).toContain('type: "peng"');
    expect(yaml).toContain('suit: "tiao"');
    expect(yaml).toMatch(/^---\n/);
    expect(yaml.endsWith('\n')).toBe(true);
  });

  it('支持导出空列表', () => {
    const yaml = snapshotsToYaml([], new Date('2026-08-11T12:30:00.000Z'));

    expect(yaml).toContain('snapshotCount: 0');
    expect(yaml).toContain('snapshots: []');
  });

  it('通过临时链接下载 YAML 文件并在点击后释放资源', () => {
    const click = vi.fn();
    const remove = vi.fn();
    const anchor = { href: '', download: '', style: { display: '' }, click, remove };
    const appendChild = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:snapshot-yaml');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('document', {
      createElement: vi.fn(() => anchor),
      body: { appendChild },
    });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('window', {
      setTimeout(callback: () => void) {
        callback();
        return 1;
      },
    });

    downloadSnapshotsAsYaml([snapshot], 'snapshot-7.yaml');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(anchor.href).toBe('blob:snapshot-yaml');
    expect(anchor.download).toBe('snapshot-7.yaml');
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(click).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:snapshot-yaml');
  });
});
