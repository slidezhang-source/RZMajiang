#!/usr/bin/env node

import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const outputDir = resolve(
  process.argv[2] ?? join(repoRoot, 'Client/public/tiles/mahjong_tiles'),
);

mkdirSync(outputDir, { recursive: true });

const commonDefs = `
  <defs>
    <linearGradient id="tileFace" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fffef7"/>
      <stop offset=".58" stop-color="#fff9e9"/>
      <stop offset="1" stop-color="#f2e7cb"/>
    </linearGradient>
    <linearGradient id="tileEdge" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#eee3c7"/>
      <stop offset="1" stop-color="#d1c19a"/>
    </linearGradient>
    <linearGradient id="bamboo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#073e13"/>
      <stop offset=".2" stop-color="#147028"/>
      <stop offset=".48" stop-color="#52ad45"/>
      <stop offset=".72" stop-color="#1c7b2d"/>
      <stop offset="1" stop-color="#052f0d"/>
    </linearGradient>
    <linearGradient id="redInk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d9231d"/>
      <stop offset=".55" stop-color="#b5070b"/>
      <stop offset="1" stop-color="#7d0007"/>
    </linearGradient>
    <linearGradient id="blueInk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#18379a"/>
      <stop offset="1" stop-color="#06145d"/>
    </linearGradient>
    <filter id="tileShadow" x="-20%" y="-20%" width="150%" height="160%">
      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#493c22" flood-opacity=".34"/>
    </filter>
    <filter id="inkShadow" x="-25%" y="-25%" width="150%" height="160%">
      <feDropShadow dx="0" dy="1" stdDeviation=".55" flood-color="#1b1409" flood-opacity=".28"/>
    </filter>
    <g id="bambooPiece">
      <path d="M-5.8-28.5C-7.1-26.2-7.1-22.8-5.7-20.7L-6.6-7.2C-8-4.5-8 4.5-6.6 7.2L-5.7 20.7C-7.1 22.8-7.1 26.2-5.8 28.5C-2.2 30.4 2.2 30.4 5.8 28.5C7.1 26.2 7.1 22.8 5.7 20.7L6.6 7.2C8 4.5 8-4.5 6.6-7.2L5.7-20.7C7.1-22.8 7.1-26.2 5.8-28.5C2.2-30.4-2.2-30.4-5.8-28.5Z" fill="url(#bamboo)" stroke="#06350e" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-4.9-8.6C-1.8-7.1 1.8-7.1 4.9-8.6L5.8-5.4C2.1-3.9-2.1-3.9-5.8-5.4ZM-5.8 5.4C-2.1 3.9 2.1 3.9 5.8 5.4L4.9 8.6C1.8 7.1-1.8 7.1-4.9 8.6Z" fill="#073b11"/>
      <path d="M-1.9-24.8C-.7-25.5.7-25.5 1.9-24.8L1.2-10.1C.4-9.7-.4-9.7-1.2-10.1ZM-1.2-3.5C-.4-3.9.4-3.9 1.2-3.5L1.1 3.4C.4 3.8-.4 3.8-1.1 3.4ZM-1.2 10.1C-.4 9.7.4 9.7 1.2 10.1L1.9 24.8C.7 25.5-.7 25.5-1.9 24.8Z" fill="#f1efbb"/>
    </g>
  </defs>`;

const tileBody = `
  <g filter="url(#tileShadow)">
    <rect x="2" y="2" width="148" height="214" rx="17" fill="url(#tileEdge)"/>
    <rect x="2" y="1" width="148" height="210" rx="17" fill="url(#tileFace)" stroke="#e3d6b6" stroke-width="1.4"/>
    <path d="M18 5H134C142 5 147 10.7 147 18M5 190V20C5 12 10.5 6 18 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".82"/>
  </g>`;

function svg(title, description, face, extraDefs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="152" height="218" viewBox="0 0 152 218" role="img" aria-labelledby="title desc">
  <title id="title">${title}</title>
  <desc id="desc">${description}</desc>
${commonDefs}
${extraDefs}
${tileBody}
${face}
</svg>
`;
}

function write(name, content) {
  writeFileSync(join(outputDir, `${name}.svg`), content, 'utf8');
}

const chineseDigits = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function wanFace(rank) {
  return `
  <g filter="url(#inkShadow)" text-anchor="middle" font-family="STKaiti, KaiTi, Kaiti SC, serif" font-weight="700">
    <text x="76" y="91" font-size="66" fill="#111820">${chineseDigits[rank]}</text>
    <text x="76" y="169" font-size="67" fill="url(#redInk)">萬</text>
  </g>`;
}

const layouts = {
  2: [[76, 70], [76, 148]],
  3: [[49, 62], [76, 109], [103, 156]],
  4: [[49, 69], [103, 69], [49, 149], [103, 149]],
  5: [[45, 62], [107, 62], [76, 109], [45, 156], [107, 156]],
  6: [[51, 53], [101, 53], [51, 109], [101, 109], [51, 165], [101, 165]],
  7: [[40, 50], [76, 50], [112, 50], [51, 110], [101, 110], [51, 166], [101, 166]],
  8: [[51, 43], [101, 43], [51, 87], [101, 87], [51, 131], [101, 131], [51, 175], [101, 175]],
  9: [[40, 48], [76, 48], [112, 48], [40, 109], [76, 109], [112, 109], [40, 170], [76, 170], [112, 170]],
};

const tongColors = ['#102276', '#c51018', '#0b641f'];

function tongMark(x, y, radius, color) {
  const inner = radius * .55;
  return `<g transform="translate(${x} ${y})" filter="url(#inkShadow)">
    <circle r="${radius}" fill="#fffdf1" stroke="${color}" stroke-width="4.6"/>
    <circle r="${radius * .72}" fill="none" stroke="${color}" stroke-width="2.5"/>
    <circle r="${inner}" fill="none" stroke="${color}" stroke-width="3"/>
    <circle r="${radius * .22}" fill="${color}"/>
    <g stroke="${color}" stroke-width="1.7" opacity=".9">
      <path d="M0-${radius * .9}V-${radius * .62}M0 ${radius * .62}V${radius * .9}M-${radius * .9} 0H-${radius * .62}M${radius * .62} 0H${radius * .9}"/>
      <path d="M-${radius * .64}-${radius * .64}L-${radius * .44}-${radius * .44}M${radius * .44} ${radius * .44}L${radius * .64} ${radius * .64}M${radius * .64}-${radius * .64}L${radius * .44}-${radius * .44}M-${radius * .44} ${radius * .44}L-${radius * .64} ${radius * .64}"/>
    </g>
  </g>`;
}

function tongFace(rank) {
  if (rank === 1) {
    return `
  <g transform="translate(76 109)" filter="url(#inkShadow)">
    <circle r="38" fill="#fffdf0" stroke="#187432" stroke-width="6"/>
    <circle r="30" fill="none" stroke="#c31018" stroke-width="5"/>
    <circle r="22" fill="none" stroke="#173084" stroke-width="5"/>
    <circle r="14" fill="none" stroke="#187432" stroke-width="4"/>
    <circle r="6" fill="#c31018"/>
    <g stroke="#173084" stroke-width="2.2">
      <path d="M0-35V-25M0 25V35M-35 0H-25M25 0H35M-25-25L-18-18M18 18L25 25M25-25L18-18M-18 18L-25 25"/>
    </g>
  </g>`;
  }

  const points = layouts[rank];
  const radius = rank <= 5 ? 18 : rank <= 7 ? 15 : 13.2;
  return points.map(([x, y], index) => tongMark(x, y, radius, tongColors[index % tongColors.length])).join('\n');
}

function bambooAt(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#inkShadow)"><use href="#bambooPiece" xlink:href="#bambooPiece"/></g>`;
}

function peacockFace() {
  return `
  <g transform="translate(76 109)" filter="url(#inkShadow)">
    <path d="M-4 18C-31 9-38-15-24-34C-7-57 25-46 29-20C33 6 14 24-4 18Z" fill="#12652c" stroke="#063b19" stroke-width="2"/>
    <path d="M-20-27C-14-43 7-45 17-31C2-30-9-22-14-9Z" fill="#15377f" stroke="#07184f" stroke-width="2"/>
    <path d="M-16-28C-8-22 1-18 15-17C8-4 0 5-7 12C-16 1-20-12-16-28Z" fill="#f5e58c" stroke="#a91318" stroke-width="2"/>
    <path d="M-11-10C1-18 13-17 24-7C14-5 6 1 0 10Z" fill="#3c9f3b" stroke="#064519" stroke-width="2"/>
    <circle cx="-14" cy="-31" r="2.6" fill="#fff"/><circle cx="-14" cy="-31" r="1.2" fill="#111"/>
    <path d="M-22-32L-32-29L-23-25" fill="#c51317" stroke="#821016" stroke-width="1"/>
    <path d="M-16-42C-19-50-17-54-20-58M-11-43C-8-51-11-55-8-59" fill="none" stroke="#093b1b" stroke-width="2" stroke-linecap="round"/>
    <path d="M15 8L35 36M6 13L20 43" stroke="#be1319" stroke-width="5" stroke-linecap="round"/>
    <path d="M-5 18L-13 47M3 19L2 48" stroke="#0b5c26" stroke-width="4" stroke-linecap="round"/>
    <path d="M-14 47L-26 53M-13 47L-5 53M2 48L-5 54M2 48L12 53" stroke="#a70e15" stroke-width="2.5" stroke-linecap="round"/>
    <g fill="none" stroke="#0a5d25" stroke-width="3" stroke-linecap="round">
      <path d="M-6 28C-24 30-32 40-39 49M-10 34C-26 38-33 50-36 57M11 29C23 33 29 42 34 51"/>
    </g>
    <g fill="#23833a" stroke="#07501f" stroke-width="1">
      <path d="M-24 36C-35 31-42 33-47 40C-36 42-29 41-24 36ZM-30 45C-42 43-48 47-51 54C-40 55-34 52-30 45ZM24 38C32 31 40 31 45 37C37 43 30 44 24 38Z"/>
    </g>
  </g>`;
}

function tiaoFace(rank) {
  if (rank === 1) return peacockFace();
  const points = layouts[rank];
  const scale = rank <= 4 ? .92 : rank <= 6 ? .74 : rank === 7 ? .66 : .62;
  return points.map(([x, y]) => bambooAt(x, y, scale)).join('\n');
}

function honorFace(name) {
  const honors = {
    dong: ['東', '#111820', '东风'],
    nan: ['南', '#111820', '南风'],
    xi: ['西', '#111820', '西风'],
    bei: ['北', '#111820', '北风'],
    zhong: ['中', 'url(#redInk)', '红中'],
    fa: ['發', '#08712a', '发财'],
  };
  const [character, fill, label] = honors[name];
  const face = `
  <text x="76" y="145" text-anchor="middle" font-family="STKaiti, KaiTi, Kaiti SC, serif" font-size="96" font-weight="700" fill="${fill}" filter="url(#inkShadow)">${character}</text>`;
  return [label, face];
}

function baiFace() {
  return `
  <g filter="url(#inkShadow)">
    <rect x="40" y="66" width="72" height="86" rx="5" fill="#fffdf2" stroke="url(#blueInk)" stroke-width="7"/>
    <rect x="48" y="74" width="56" height="70" rx="2" fill="none" stroke="#2a56a5" stroke-width="2"/>
  </g>`;
}

function backSvg() {
  const backDefs = `
  <defs>
    <pattern id="backPattern" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="16" height="16" fill="#075e32"/>
      <path d="M0 0H16M0 8H16" stroke="#14945b" stroke-width="2"/>
      <circle cx="4" cy="4" r="1.5" fill="#e6c84c" opacity=".8"/>
      <circle cx="12" cy="12" r="1.5" fill="#e6c84c" opacity=".8"/>
    </pattern>
  </defs>`;
  const face = `
  <rect x="15" y="15" width="122" height="180" rx="11" fill="url(#backPattern)" stroke="#074b2a" stroke-width="4" filter="url(#inkShadow)"/>
  <rect x="22" y="22" width="108" height="166" rx="7" fill="none" stroke="#e4c34a" stroke-width="2"/>
  <circle cx="76" cy="105" r="28" fill="#075e32" stroke="#e4c34a" stroke-width="3"/>
  <path d="M76 82L82 99L100 105L82 111L76 128L70 111L52 105L70 99Z" fill="#e4c34a"/>
  <circle cx="76" cy="105" r="8" fill="#0c8549" stroke="#f2db6d" stroke-width="2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="152" height="218" viewBox="0 0 152 218" role="img" aria-labelledby="title desc">
  <title id="title">麻将牌背面</title>
  <desc id="desc">米白色圆角麻将牌，绿色几何纹样牌背。</desc>
${commonDefs}
${backDefs}
${tileBody}
${face}
</svg>
`;
}

for (let rank = 1; rank <= 9; rank += 1) {
  write(`${rank}wan`, svg(`${chineseDigits[rank]}萬`, `麻将牌${chineseDigits[rank]}万。`, wanFace(rank)));
  write(`${rank}tong`, svg(`${chineseDigits[rank]}筒`, `麻将牌${chineseDigits[rank]}筒。`, tongFace(rank)));
  write(`${rank}tiao`, svg(`${chineseDigits[rank]}条`, `麻将牌${chineseDigits[rank]}条。`, tiaoFace(rank)));
}

for (const name of ['dong', 'nan', 'xi', 'bei', 'zhong', 'fa']) {
  const [label, face] = honorFace(name);
  write(name, svg(label, `麻将牌${label}。`, face));
}

write('bai', svg('白板', '麻将牌白板。', baiFace()));
write('back', backSvg());

console.log(`完成：已生成 35 张 SVG 麻将牌。`);
console.log(`输出目录：${outputDir}`);
