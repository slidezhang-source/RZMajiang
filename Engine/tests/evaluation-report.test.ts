import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('新版报告由共同随机计划生成鸡分表、配对区间和收益图，并拒绝旧数据', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rz-report-test-'));
  try {
    const file = (name: string) => join(dir, name);
    const fixture = (variant: string) => ({
      schemaVersion: 3, variant,
      protocol: { opponents: 'fixed', samplePlan: { sha256: 'same-plan' } },
      hardChecks: { completedGames: 8, failedGames: 0, chickenReconciledGames: 8 },
      outcomes: { meanNetScore: 0, scoreStdDev: 0, endTingRate: 0, bigHandEndTingRate: 0,
        winRate: 0, dealInRate: 0, chongJiGameRate: 0, meanScoreComponents: { ji: 0 } },
      chicken: { meanPerGame: Object.fromEntries(['ordinaryNet', 'chargeNet', 'chargeReceived', 'chargePaid',
        'responsibilityNet', 'responsibilityReceived', 'responsibilityPaid', 'notTingPaid',
        'notTingOwnChickenPaid', 'notTingOpponentChickenPaid', 'receivedFromNotTing'].map(k => [k, 0])),
        responsibilityHolderRate: 0, responsibilitySourceRate: 0, notTingPaymentRate: 0, meanNotTingPaymentWhenPaid: 0 },
      performance: { meanMs: 0, p95Ms: 0, p99Ms: 0 },
      pairedScores: Array.from({ length: 8 }, (_, index) => ({
        round: index + 1, seed: index * 97 + 11, targetSeat: index % 4,
        netScore: 0, endTing: false, won: false, dealtIn: false,
      })),
    });
    writeFileSync(file('a.json'), JSON.stringify(fixture('a')));
    writeFileSync(file('b.json'), JSON.stringify(fixture('b')));
    const args = ['artifacts/report-evaluation-v3.mjs', file('report.md'), file('a.json'), file('b.json')];
    execFileSync(process.execPath, args);
    const report = readFileSync(file('report.md'), 'utf8');
    expect(report).toContain('责任补差');
    expect(report).toContain('endTing | 0.0000 | [0.0000, 0.0000]');
    expect(report).toContain('累计收益曲线');
    expect(readFileSync(file('report-cumulative-return.svg'), 'utf8')).toContain('<polyline');
    expect(readFileSync(file('report-per-round-return.svg'), 'utf8')).toContain('当前轮收益');
    expect(readFileSync(file('report-return-histogram.svg'), 'utf8')).toContain('<rect');
    expect(report).not.toContain('NaN');
    writeFileSync(file('b.json'), JSON.stringify({ ...fixture('b'), schemaVersion: 2 }));
    expect(() => execFileSync(process.execPath, args, { stdio: 'pipe' })).toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
