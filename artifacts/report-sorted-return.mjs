import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [outDir, ...paths] = process.argv.slice(2);
if (!outDir || paths.length < 2) throw new Error('Usage: node report-sorted-return.mjs <outDir> strategy1.json strategy2.json [...]');

const strategyColors = {
  'guizhou-conservative-v2': '#2563eb',
  'guizhou-conservative-v3': '#dc2626',
  'guizhou-high_variance': '#16a34a',
  'guizhou-aggressive': '#ea580c',
};
const colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];
const escapeXml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[character]);
const f = value => Number(value).toFixed(4);

const series = paths.map((path, index) => {
  const result = JSON.parse(readFileSync(path, 'utf8'));
  const values = result.pairedScores.map(record => Number(record.netScore)).sort((a, b) => a - b);
  return { name: result.variant, color: strategyColors[result.variant] ?? colors[index % colors.length], values };
});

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

const width = 1200;
const height = 620;
const margin = { top: 70, right: 30, bottom: 68, left: 90 };
const plotWidth = width - margin.left - margin.right;
const plotHeight = height - margin.top - margin.bottom;

const yValues = series.flatMap(item => item.values);
const [yMin, yMax] = paddedExtent(yValues);
const xMax = Math.max(...series.map(item => item.values.length));
const x = value => margin.left + (value - 1) / Math.max(1, xMax - 1) * plotWidth;
const y = value => margin.top + (yMax - value) / Math.max(1, yMax - yMin) * plotHeight;
const ticks = Array.from({ length: 6 }, (_, index) => yMin + (yMax - yMin) * index / 5);
const xTicks = Array.from(new Set([1, ...Array.from({ length: 5 }, (_, index) => (
  Math.round(1 + (xMax - 1) * (index + 1) / 5)
))]));
const grid = ticks.map(value => `<line x1="${margin.left}" y1="${y(value)}" x2="${width - margin.right}" y2="${y(value)}" stroke="#e5e7eb"/><text x="${margin.left - 12}" y="${y(value) + 4}" text-anchor="end">${f(value)}</text>`).join('');
const xAxis = xTicks.map(value => `<line x1="${x(value)}" y1="${height - margin.bottom}" x2="${x(value)}" y2="${height - margin.bottom + 6}" stroke="#475569"/><text x="${x(value)}" y="${height - margin.bottom + 24}" text-anchor="middle">${value}</text>`).join('');
const polylines = series.map(item => `<polyline fill="none" stroke="${item.color}" stroke-width="1.4" stroke-opacity="0.72" points="${item.values.map((value, index) => `${x(index + 1).toFixed(2)},${y(value).toFixed(2)}`).join(' ')}"/>`).join('');
const legend = series.map((item, index) => `<g transform="translate(${margin.left + index * 330},42)"><line x2="24" stroke="${item.color}" stroke-width="3"/><text x="32" y="4">${escapeXml(item.name)}</text></g>`).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="收益分布（排序后）"><style>text{font:14px system-ui,sans-serif;fill:#334155}.title{font-size:22px;font-weight:700;fill:#0f172a}.axis{font-size:16px;font-weight:600}</style><rect width="100%" height="100%" fill="white"/><text class="title" x="${margin.left}" y="28">收益分布（排序后）</text>${legend}${grid}<rect x="${margin.left}" y="${margin.top}" width="${plotWidth}" height="${plotHeight}" fill="none" stroke="#94a3b8"/>${polylines}${xAxis}<text class="axis" x="${margin.left + plotWidth / 2}" y="${height - 18}" text-anchor="middle">排序后的局序号</text><text class="axis" transform="translate(24 ${margin.top + plotHeight / 2}) rotate(-90)" text-anchor="middle">单局收益（升序）</text></svg>`;

writeFileSync(resolve(outDir, 'report-sorted-return.svg'), svg);
console.log(`wrote ${resolve(outDir, 'report-sorted-return.svg')}`);
