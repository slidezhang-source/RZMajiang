import {
  allCards,
  cardEq,
  cardName,
  createPlayer,
  createSeededRandom,
  createWall,
  deal,
  getBaoTingDiscards,
  getTingCards,
} from '../dist/index.js';

const UINT32_SIZE = 0x1_0000_0000;

function parseInteger(value, fallback, label) {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw new Error(`${label} 必须是整数`);
  return parsed;
}

function removeOne(cards, target) {
  const index = cards.findIndex(card => cardEq(card, target));
  return [...cards.slice(0, index), ...cards.slice(index + 1)];
}

const humanSeat = parseInteger(process.argv[2], 1, '座次');
const startSeed = parseInteger(process.argv[3], 0, '起始种子');
const scanCount = parseInteger(process.argv[4], 1_000_000, '扫描数量');

if (humanSeat < 1 || humanSeat > 4) throw new Error('座次必须是 1、2、3、4');
if (startSeed < 0 || startSeed >= UINT32_SIZE) throw new Error('起始种子必须在 uint32 范围内');
if (scanCount < 1 || scanCount > UINT32_SIZE) throw new Error('扫描数量必须大于 0');

let found = null;
for (let offset = 0; offset < scanCount; offset += 1) {
  const seed = (startSeed + offset) >>> 0;
  const random = createSeededRandom(seed);
  const dealerSeat = Math.floor(random() * 4) + 1;
  if (dealerSeat !== humanSeat) continue;

  const wall = createWall(allCards(), random);
  const { hands } = deal(wall, 0);
  const player = createPlayer(0);
  player.hand = hands[0];
  const baoTingDiscards = getBaoTingDiscards(player);
  if (baoTingDiscards.length === 0) continue;

  found = {
    humanSeat,
    seed,
    dealerSeat,
    hand: hands[0].map(cardName),
    options: baoTingDiscards.map(card => ({
      discard: cardName(card),
      waits: getTingCards(removeOne(hands[0], card)).map(cardName),
    })),
  };
  break;
}

if (!found) {
  console.error(`未在从 ${startSeed} 开始的 ${scanCount} 个种子中找到目标牌局。`);
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(found, null, 2));
}
