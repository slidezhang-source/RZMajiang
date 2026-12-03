// 手写最小 PNG binary，生成 192×256 麻将牌背面图
// 无需任何外部依赖，只用 Node.js 内置模块

import { deflateSync } from 'zlib';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const W = 192, H = 256;

// --- 像素缓冲区 RGBA ---
const buf = Buffer.alloc(W * H * 4);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = r;
  buf[i + 1] = g;
  buf[i + 2] = b;
  buf[i + 3] = a;
}

// 1. 填充底色 (深绿 #1a5c2a)
const BG_R = 0x1a, BG_G = 0x5c, BG_B = 0x2a;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    setPixel(x, y, BG_R, BG_G, BG_B);
  }
}

// 2. 外边框 4px 金 (#ffd700)
const GOLD_R = 0xff, GOLD_G = 0xd7, GOLD_B = 0x00;
function fillRect(x1, y1, x2, y2, r, g, b) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      setPixel(x, y, r, g, b);
    }
  }
}
function strokeRect(x, y, w, h, thickness, r, g, b) {
  fillRect(x, y, x + w - 1, y + thickness - 1, r, g, b);       // top
  fillRect(x, y + h - thickness, x + w - 1, y + h - 1, r, g, b); // bottom
  fillRect(x, y, x + thickness - 1, y + h - 1, r, g, b);         // left
  fillRect(x + w - thickness, y, x + w - 1, y + h - 1, r, g, b); // right
}

strokeRect(4, 4, W - 8, H - 8, 4, GOLD_R, GOLD_G, GOLD_B);
strokeRect(12, 12, W - 24, H - 24, 2, GOLD_R, GOLD_G, GOLD_B);

// 3. 文字 "麻将" 的位图数据 (24x24 每个字，像素数据)
// 手工设计的简化位图，适合 24x24 尺寸
const charMa = [
  // 广 字头
  '.............##........',
  '............##.........',
  '...........##..........',
  '...###################.',
  '..#####################',
  '.##.................##.',
  '##...................##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '##.....##....##.....##',
  '.##.................##.',
  '..###################..',
  '...###############....',
  '........................',
];

const charJiang = [
  // 将
  '..........####..........',
  '.........#######........',
  '........###...###.......',
  '.......##.....##........',
  '......##......##........',
  '......##......##........',
  '......##...########.....',
  '......##..#########.....',
  '......##.##.....##......',
  '......####......##......',
  '.....####.......##......',
  '.....##.........##......',
  '.....##....##..##.......',
  '....##....##..##........',
  '....##....##.##.........',
  '...##.....####..........',
  '...##......##...........',
  '..##......##............',
  '..##......##............',
  '.##.......##............',
  '##........##............',
  '##........##............',
  '##################......',
  '##################......',
];

// 绘制字符位图
function drawChar(bitmap, ox, oy, r, g, b, scale = 1) {
  for (let row = 0; row < bitmap.length; row++) {
    const line = bitmap[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '#') {
        const px = ox + col * scale;
        const py = oy + row * scale;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            setPixel(px + sx, py + sy, r, g, b);
          }
        }
      }
    }
  }
}

// "麻" 在 上方居中
const charSize = 24;
const scale = 1;
const maX = Math.floor((W - charSize * scale) / 2);
const maY = Math.floor(H / 2 - charSize * scale - 4);
drawChar(charMa, maX, maY, GOLD_R, GOLD_G, GOLD_B, scale);

// "将" 在下方居中
const jiangX = Math.floor((W - charSize * scale) / 2);
const jiangY = Math.floor(H / 2 + 4);
drawChar(charJiang, jiangX, jiangY, GOLD_R, GOLD_G, GOLD_B, scale);

// --- PNG 编码 ---
// PNG 签名
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// IHDR chunk
function makeIHDR() {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(W, 0);       // width
  data.writeUInt32BE(H, 4);       // height
  data[8] = 8;                     // bit depth
  data[9] = 6;                     // color type: RGBA
  data[10] = 0;                    // compression
  data[11] = 0;                    // filter
  data[12] = 0;                    // interlace
  return makeChunk('IHDR', data);
}

// 原始图像数据 (每行前加 filter byte = 0)
function makeRawImageData() {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: None
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  return raw;
}

// CRC32 计算
function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      if (crc & 1) {
        crc = (crc >>> 1) ^ 0xEDB88320;
      } else {
        crc = crc >>> 1;
      }
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuffer, data]);
  const crcValue = Buffer.alloc(4);
  crcValue.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([length, typeBuffer, data, crcValue]);
}

// 组装 PNG
const ihdr = makeIHDR();
const rawData = makeRawImageData();
const compressed = deflateSync(rawData);
const idat = makeChunk('IDAT', compressed);
const iend = makeChunk('IEND', Buffer.alloc(0));

const png = Buffer.concat([signature, ihdr, idat, iend]);

const outPath = join(__dirname, '..', 'public', 'tiles', 'mahjong_tiles', 'back.png');
writeFileSync(outPath, png);
console.log(`Generated back.png (${png.length} bytes) at ${outPath}`);
