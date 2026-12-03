import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';

const args = process.argv.slice(2);
const allowDifferentOpponents = args.includes('--allow-different-opponents');
const [output, ...paths] = args.filter(arg => arg !== '--allow-different-opponents');
if (!output || paths.length < 1) {
  throw new Error('Usage: node artifacts/report-evaluation-v3.mjs [--allow-different-opponents] report.md strategy1.json [strategy2.json ...]');
}
const results = paths.map(path => JSON.parse(readFileSync(path, 'utf8')));
const planHash = results[0]?.protocol?.samplePlan?.sha256;
for (const result of results) {
  if (result.schemaVersion < 3 || !result.chicken || result.hardChecks.failedGames
    || result.hardChecks.chickenReconciledGames !== result.hardChecks.completedGames) {
    throw new Error(`Missing V3 metrics or failed checks: ${result.variant}`);
  }
  if (!planHash || result.protocol.samplePlan?.sha256 !== planHash) {
    throw new Error('Every result must use the same pre-generated sample plan SHA-256');
  }
  if (!allowDifferentOpponents && (result.protocol.opponents !== results[0].protocol.opponents
    || JSON.stringify(result.protocol.opponentSeatAssignment)
      !== JSON.stringify(results[0].protocol.opponentSeatAssignment))) throw new Error('Opponent protocols differ');
}
const ordered = results.map(result => ({ ...result,
  pairedScores: [...result.pairedScores].sort((a, b) => a.round - b.round) }));
const expectedRounds = ordered[0].pairedScores.map(record => `${record.round}:${record.seed}:${record.targetSeat}`);
for (const result of ordered) {
  const rounds = result.pairedScores.map(record => `${record.round}:${record.seed}:${record.targetSeat}`);
  if (new Set(rounds).size !== rounds.length || JSON.stringify(rounds) !== JSON.stringify(expectedRounds)) {
    throw new Error(`Round/seed/seat plan mismatch: ${result.variant}`);
  }
}

const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const ci = values => {
  const average = mean(values);
  if (values.length < 2) return [average, average, average];
  const se = Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0)
    / (values.length - 1) / values.length);
  return [average, average - 1.96 * se, average + 1.96 * se];
};
const f = value => Number(value).toFixed(4);
const pct = value => `${(value * 100).toFixed(2)}%`;
const escapeXml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[character]);
const colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];
const strategyColors = {
  'guizhou-conservative-v2': '#2563eb',
  'guizhou-conservative-v3': '#dc2626',
  'guizhou-high_variance': '#16a34a',
  'guizhou-aggressive': '#ea580c',
};
const displayName = result => {
  const gangScore = result.protocol?.scoringRules?.gangScores?.ming;
  return gangScore === undefined ? result.variant : `${result.variant} · 见杠${gangScore}`;
};
const duplicateVariants = new Set(ordered
  .filter((result, index) => ordered.findIndex(candidate => candidate.variant === result.variant) !== index)
  .map(result => result.variant));
const chartSeries = ordered.map((result, index) => ({
  name: displayName(result),
  color: duplicateVariants.has(result.variant)
    ? colors[index % colors.length]
    : strategyColors[result.variant] ?? colors[index % colors.length],
  values: result.pairedScores.map(record => Number(record.netScore)),
}));

function paddedExtent(values) {
  let minimum = Number.POSITIVE_INFINITY;
  let maximum = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  const padding = Math.max(1, (maximum - minimum) * 0.08);
  return [minimum - padding, maximum + padding];
}

function lineChart(title, yLabel, series, cumulative = false) {
  const width = 1200;
  const height = 620;
  const margin = { top: 70, right: 30, bottom: 68, left: 90 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const transformed = series.map(item => {
    let total = 0;
    return { ...item, points: item.values.map((value, index) => ({
      x: index + 1, y: cumulative ? (total += value) : value,
    })) };
  });
  const yValues = cumulative ? [0] : [];
  for (const item of transformed) {
    for (const point of item.points) yValues.push(point.y);
  }
  const [yMin, yMax] = paddedExtent(yValues);
  const xMax = Math.max(...transformed.map(item => item.points.length));
  const x = value => margin.left + (value - 1) / Math.max(1, xMax - 1) * plotWidth;
  const y = value => margin.top + (yMax - value) / Math.max(1, yMax - yMin) * plotHeight;
  const ticks = Array.from({ length: 6 }, (_, index) => yMin + (yMax - yMin) * index / 5);
  const xTicks = Array.from(new Set([1, ...Array.from({ length: 5 }, (_, index) => (
    Math.round(1 + (xMax - 1) * (index + 1) / 5)
  ))]));
  const grid = ticks.map(value => `<line x1="${margin.left}" y1="${y(value)}" x2="${width - margin.right}" y2="${y(value)}" stroke="#e5e7eb"/><text x="${margin.left - 12}" y="${y(value) + 4}" text-anchor="end">${f(value)}</text>`).join('');
  const xAxis = xTicks.map(value => `<line x1="${x(value)}" y1="${height - margin.bottom}" x2="${x(value)}" y2="${height - margin.bottom + 6}" stroke="#475569"/><text x="${x(value)}" y="${height - margin.bottom + 24}" text-anchor="middle">${value}</text>`).join('');
  const paths = transformed.map(item => `<polyline fill="none" stroke="${item.color}" stroke-width="${cumulative ? 2.5 : 1.4}" stroke-opacity="${cumulative ? 1 : 0.72}" points="${item.points.map(point => `${x(point.x).toFixed(2)},${y(point.y).toFixed(2)}`).join(' ')}"/>`).join('');
  const legend = transformed.map((item, index) => `<g transform="translate(${margin.left + index * 330},42)"><line x2="24" stroke="${item.color}" stroke-width="3"/><text x="32" y="4">${escapeXml(item.name)}</text></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}"><style>text{font:14px system-ui,sans-serif;fill:#334155}.title{font-size:22px;font-weight:700;fill:#0f172a}.axis{font-size:16px;font-weight:600}</style><rect width="100%" height="100%" fill="white"/><text class="title" x="${margin.left}" y="28">${escapeXml(title)}</text>${legend}${grid}<rect x="${margin.left}" y="${margin.top}" width="${plotWidth}" height="${plotHeight}" fill="none" stroke="#94a3b8"/>${paths}${xAxis}<text class="axis" x="${margin.left + plotWidth / 2}" y="${height - 18}" text-anchor="middle">轮数</text><text class="axis" transform="translate(24 ${margin.top + plotHeight / 2}) rotate(-90)" text-anchor="middle">${escapeXml(yLabel)}</text></svg>`;
}

function histogramChart(series) {
  const width = 1200;
  const height = 620;
  const margin = { top: 70, right: 30, bottom: 68, left: 90 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const all = series.flatMap(item => item.values);
  const [minimum, maximum] = paddedExtent(all);
  const binCount = Math.max(12, Math.min(32, Math.ceil(Math.sqrt(all.length / series.length))));
  const step = (maximum - minimum) / binCount;
  const counts = series.map(item => ({ ...item, counts: Array.from({ length: binCount }, () => 0) }));
  for (const item of counts) for (const value of item.values) {
    item.counts[Math.min(binCount - 1, Math.max(0, Math.floor((value - minimum) / step)))] += 1;
  }
  const yMax = Math.max(...counts.flatMap(item => item.counts));
  const x = value => margin.left + (value - minimum) / (maximum - minimum) * plotWidth;
  const y = value => margin.top + (yMax - value) / Math.max(1, yMax) * plotHeight;
  const groupWidth = plotWidth / binCount;
  const barWidth = Math.max(1, groupWidth / series.length - 1);
  const bars = counts.map((item, seriesIndex) => item.counts.map((count, bin) => (
    `<rect x="${(margin.left + bin * groupWidth + seriesIndex * groupWidth / series.length).toFixed(2)}" y="${y(count).toFixed(2)}" width="${barWidth.toFixed(2)}" height="${(height - margin.bottom - y(count)).toFixed(2)}" fill="${item.color}" fill-opacity="0.72"><title>${escapeXml(item.name)}：收益 ${f(minimum + bin * step)} 至 ${f(minimum + (bin + 1) * step)}，${count} 局</title></rect>`
  )).join('')).join('');
  const yTicks = Array.from({ length: 6 }, (_, index) => Math.round(yMax * index / 5));
  const grid = yTicks.map(value => `<line x1="${margin.left}" y1="${y(value)}" x2="${width - margin.right}" y2="${y(value)}" stroke="#e5e7eb"/><text x="${margin.left - 12}" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join('');
  const xTicks = Array.from({ length: 6 }, (_, index) => minimum + (maximum - minimum) * index / 5);
  const xAxis = xTicks.map(value => `<text x="${x(value)}" y="${height - margin.bottom + 24}" text-anchor="middle">${f(value)}</text>`).join('');
  const legend = counts.map((item, index) => `<g transform="translate(${margin.left + index * 330},42)"><rect width="24" height="4" y="-3" fill="${item.color}"/><text x="32" y="4">${escapeXml(item.name)}</text></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="收益直方图"><style>text{font:14px system-ui,sans-serif;fill:#334155}.title{font-size:22px;font-weight:700;fill:#0f172a}.axis{font-size:16px;font-weight:600}</style><rect width="100%" height="100%" fill="white"/><text class="title" x="${margin.left}" y="28">收益直方图</text>${legend}${grid}<rect x="${margin.left}" y="${margin.top}" width="${plotWidth}" height="${plotHeight}" fill="none" stroke="#94a3b8"/>${bars}${xAxis}<text class="axis" x="${margin.left + plotWidth / 2}" y="${height - 18}" text-anchor="middle">单局收益</text><text class="axis" transform="translate(24 ${margin.top + plotHeight / 2}) rotate(-90)" text-anchor="middle">频数（局）</text></svg>`;
}

const outputDirectory = dirname(output);
const prefix = basename(output, extname(output));
const chartFiles = {
  cumulative: `${prefix}-cumulative-return.svg`,
  perRound: `${prefix}-per-round-return.svg`,
  histogram: `${prefix}-return-histogram.svg`,
};
writeFileSync(resolve(outputDirectory, chartFiles.cumulative), lineChart('累计收益曲线', '截止当前轮累计收益', chartSeries, true));
writeFileSync(resolve(outputDirectory, chartFiles.perRound), lineChart('收益分布（逐局）', '当前轮收益', chartSeries));
writeFileSync(resolve(outputDirectory, chartFiles.histogram), histogramChart(chartSeries));

const lines = ['# 决策算法评估报告', '',
  `随机计划：${expectedRounds.length} 轮；每轮一个预生成随机种子和随机目标座次；计划 SHA-256：\`${planHash}\`。`,
  `对手：${ordered[0].protocol.opponents}。`, '', '## 收益图', '',
  `![累计收益曲线](./${chartFiles.cumulative})`, '',
  `![收益分布（逐局）](./${chartFiles.perRound})`, '',
  `![收益直方图](./${chartFiles.histogram})`, '',
  '| 策略 | 完成样本 | 净分 | 标准差 | 上听率 | 大牌上听率 | 胡牌率 | 点炮率 |',
  '|---|---:|---:|---:|---:|---:|---:|---:|'];
for (const result of ordered) lines.push(`| ${result.variant} | ${result.hardChecks.completedGames} | ${f(result.outcomes.meanNetScore)} | ${f(result.outcomes.scoreStdDev)} | ${pct(result.outcomes.endTingRate)} | ${pct(result.outcomes.bigHandEndTingRate)} | ${pct(result.outcomes.winRate)} | ${pct(result.outcomes.dealInRate)} |`);
lines.push('', '## 鸡分分项', '', '净分分解可加总；未听牌赔鸡为重叠观察口径，不能再次加总。责任鸡列为相对普通鸡的补差，基础鸡归普通鸡列。收付按玩家对的该分项净额累计。', '',
  '| 策略 | 总鸡净分 | 普通鸡净分 | 冲锋鸡净分 | 冲锋鸡收 / 付 | 责任补差净分 | 责任补差收 / 付 | 未听牌赔鸡 | 自有鸡反赔 / 对手鸡赔付 | 收未听牌者鸡分 |',
  '|---|---:|---:|---:|---|---:|---|---:|---|---:|');
for (const result of ordered) {
  const chicken = result.chicken.meanPerGame;
  lines.push(`| ${result.variant} | ${f(result.outcomes.meanScoreComponents.ji)} | ${f(chicken.ordinaryNet)} | ${f(chicken.chargeNet)} | ${f(chicken.chargeReceived)} / ${f(chicken.chargePaid)} | ${f(chicken.responsibilityNet)} | ${f(chicken.responsibilityReceived)} / ${f(chicken.responsibilityPaid)} | ${f(chicken.notTingPaid)} | ${f(chicken.notTingOwnChickenPaid)} / ${f(chicken.notTingOpponentChickenPaid)} | ${f(chicken.receivedFromNotTing)} |`);
}
lines.push('', '| 策略 | 冲锋鸡局率 | 责任持有局率 | 责任打出局率 | 未听牌赔鸡局率 | 发生赔付时平均赔鸡 |', '|---|---:|---:|---:|---:|---:|');
for (const result of ordered) lines.push(`| ${result.variant} | ${pct(result.outcomes.chongJiGameRate)} | ${pct(result.chicken.responsibilityHolderRate)} | ${pct(result.chicken.responsibilitySourceRate)} | ${pct(result.chicken.notTingPaymentRate)} | ${f(result.chicken.meanNotTingPaymentWhenPaid)} |`);
lines.push('', '## 相同随机计划配对检验', '', '每轮的随机种子和目标座次在所有策略间完全一致。以下按独立计划轮次计算 95% 正态近似区间，未作多重比较修正。上听、胡牌差值越大越好，点炮差值越小越好。', '', '| 左 − 右 | 指标 | 均差 | 95% CI |', '|---|---|---:|---|');
for (let leftIndex = 0; leftIndex < ordered.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < ordered.length; rightIndex += 1) {
    const left = ordered[leftIndex];
    const right = ordered[rightIndex];
    for (const metric of ['netScore', 'endTing', 'won', 'dealtIn']) {
      const differences = left.pairedScores.map((record, index) => (
        Number(record[metric]) - Number(right.pairedScores[index][metric])
      ));
      const [average, lower, upper] = ci(differences);
      lines.push(`| ${left.variant} − ${right.variant} | ${metric} | ${f(average)} | [${f(lower)}, ${f(upper)}] |`);
    }
  }
}
lines.push('', '## 决策性能', '', '| 策略 | 平均 ms | P95 ms | P99 ms |', '|---|---:|---:|---:|');
for (const result of ordered) lines.push(`| ${result.variant} | ${f(result.performance.meanMs)} | ${f(result.performance.p95Ms)} | ${f(result.performance.p99Ms)} |`);
lines.push('', '并发测时包含 CPU 争用。旧 schema 或未使用相同计划 SHA-256 的数据不会被该报告器接收。', '', '## 原始文件', '', ...paths.map(path => `- ${resolve(path)}`), '');
writeFileSync(output, lines.join('\n'));
