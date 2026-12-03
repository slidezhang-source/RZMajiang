import { drawLotusSettlement } from './LotusEffectCandidates';
import lotusAtlasUrl from '../assets/lotus-settlement-atlas-v4.png';
import atlasUrl from '../assets/settlement-candidates-v1.png';
import { drawHeavenEarth } from './HeavenEarthEffects';
import { drawCelebration, cachedSprite, drawMovingSprite, isCelebrated } from './celebrationMotion';
import { loadEffectImage } from './effectImage';
export const HANDS = [
  { id: 'tian_hu', name: '天胡', col: 5, clear: false, ideas: ['云阙降瑞', '重霄开境'], meaning: '', motion: [] },
  { id: 'di_hu', name: '地胡', col: 6, clear: false, ideas: ['山河初启', '百川归海'], meaning: '', motion: [] },
  { id: 'qi_dui', name: '七对', col: 4, clear: false, ideas: ['水墨莲境', '通透玉雕', '鎏金华彩'], meaning: '七对相合，以莲花与荷叶表现层叠相生', motion: [] },
  { id: 'qing_qi_dui', name: '清七对', col: 4, clear: true, ideas: ['水墨玉莲', '通透玉莲', '鎏金玉莲'], meaning: '七对 × 清一色：莲花、荷叶与圆璧统一青玉色', motion: [] },
  { id: 'da_dui_zi', name: '对对胡', col: 0, clear: false, ideas: ['双钱相合', '同心结成'], meaning: '成组相合、对称呼应', motion: ['双钱由两侧汇合，交叠后浮光沿钱缘流动。', '四组光点依次织入同心结，结扣收拢后流苏轻摆。'] },
  { id: 'dan_diao', name: '单吊', col: 1, clear: false, ideas: ['月钩悬牌', '独星待牌'], meaning: '聚焦唯一一张待胡牌', motion: ['月钩先显，唯一悬牌随金线落下，轻摆后落定。', '四向星光收向唯一一张牌，星轨留下一圈余光。'] },
  { id: 'qing_yi_se', name: '清一色', col: 2, clear: true, ideas: ['一璧澄明', '玉竹成境'], meaning: '统一玉色、纯净通透', motion: ['同色光点汇成完整玉璧，一道柔光沿圆周扫过。', '三节玉竹逐次显现，同色竹叶舒展，细环收束。'] },
  { id: 'long_qi_dui', name: '龙七对', col: 3, clear: false, ideas: ['盘龙护珠', '龙莲相生'], meaning: '龙的力量与七对的莲花相融', motion: ['七组双星盘旋聚拢，金龙护住明珠，龙须轻动。', '莲花先显，龙影沿弧线升起，七组双星环绕龙莲。'] },
  { id: 'qing_da_dui', name: '清大对', col: 0, clear: true, ideas: ['双玉合璧', '玉结同心'], meaning: '对对胡 × 清一色：双钱与结扣统一青玉材质', motion: ['双玉钱相向合拢，同色流光穿过两枚钱孔。', '青玉绶带织出同心结，四组同色光点点亮结心。'] },
  { id: 'qing_dan_diao', name: '清单吊', col: 1, clear: true, ideas: ['玉月悬牌', '一玉独明'], meaning: '单吊 × 清一色：月钩与唯一悬牌同色成玉', motion: ['青玉月钩浮现，唯一玉牌悬下，同色光晕集中在牌面。', '玉星收束到唯一玉牌，薄荷色星轨缓缓消散。'] },
  { id: 'qing_long_qi_dui', name: '清龙七', col: 3, clear: true, ideas: ['玉龙护珠', '玉龙莲境'], meaning: '龙七对 × 清一色：龙、珠与莲花统一为青玉', motion: ['七组同色双星唤出青玉盘龙，玉珠凝光后定格。', '玉莲与玉龙相继浮现，玉色流光贯穿龙身和花瓣。'] },
  { id: 'qing_di_long', name: '清地龙', col: 3, clear: true, ideas: ['地脉玉龙', '玉莲地龙'], meaning: '地龙 × 清一色：以地面涟漪托起青玉龙', motion: ['地面三重玉纹向外展开，青玉龙由下方升起。', '玉色地纹先聚为莲座，青玉龙缓缓升起并落定。'] },
];
const atlas = loadEffectImage(atlasUrl);
loadEffectImage(lotusAtlasUrl);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;
type Hand = typeof HANDS[number];

export function draw(ctx: CanvasRenderingContext2D, t: number, hand: Hand, variant: number) {
  if (hand.col >= 5) { drawHeavenEarth(ctx, t, hand.id === 'tian_hu', variant); return; }
  if (hand.col === 4) {
    drawLotusSettlement(ctx, t, (['ink', 'jade', 'gold'] as const)[variant], hand.clear ? 'qing_qi_dui' : 'qi_dui');
    return;
  }
  const celebrated = isCelebrated(hand.id);
  const enter = ease((t - .25) / 1.25);
  const life = 1 - clamp((t - 4.55) / .65);
  const hue = hand.clear ? '#a0f0d0' : hand.col === 1 ? '#d4c7fa' : '#f5d38f';
  ctx.save(); ctx.globalAlpha = life;
  const fog = ctx.createRadialGradient(500, 260, 15, 500, 260, 235);
  fog.addColorStop(0, hand.clear ? '#73eac622' : '#edc9791c'); fog.addColorStop(1, '#00000000');
  ctx.fillStyle = fog; ctx.fillRect(230, 0, 540, 540);
  ctx.strokeStyle = hue; ctx.lineWidth = 1;
  // Each candidate has its own gathering choreography, rather than a color-only variation.
  for (let i = 0; i < (hand.col === 3 ? 14 : hand.col === 0 ? 8 : 6); i++) {
    const p = ease((t - i * .035) / 1.35);
    const angle = i * 2.399 + t * (variant ? .22 : -.13);
    const r = 220 - p * 175;
    ctx.globalAlpha = life * (1 - p) * .9;
    ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(500 + Math.cos(angle) * r, 250 + Math.sin(angle) * r * .65, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = life * enter * .24;
  if (hand.clear || variant === 1) {
    ctx.beginPath(); ctx.arc(500, 250, 163, -.8, -.8 + Math.PI * 2 * enter); ctx.stroke();
  }
  for (let i = 0; i < (hand.id === 'qing_di_long' ? 3 : 2); i++) {
    const wave = (t * .22 + i * .4) % 1;
    ctx.globalAlpha = life * enter * (1 - wave) * .25;
    ctx.beginPath(); ctx.ellipse(500, 370, 70 + wave * 150, 9 + wave * 19, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (celebrated) drawCelebration(ctx, t, hand.id, false);
  if (atlas?.complete && atlas.naturalWidth) {
    ctx.save(); ctx.globalAlpha = life * enter;
    const sway = hand.col === 1 ? Math.sin(t * 2.3) * .025 * (1 - clamp((t - 2) / 2.5)) : Math.sin(t * 1.4) * .008;
    ctx.translate(500, 250 + (1 - enter) * (hand.col === 3 ? 70 : 20));
    ctx.rotate(celebrated ? 0 : sway);
    const scale = variant === 0 ? .8 + enter * .2 : 1.14 - enter * .14; ctx.scale(scale, scale);
    const tint = hand.clear ? 'none' : hand.col === 1 ? 'hue-rotate(95deg) saturate(.7)' : 'hue-rotate(285deg) saturate(.9)';
    const sw = atlas.naturalWidth / 4, sh = atlas.naturalHeight / 2;
    const size = 292.5;
    const sprite = cachedSprite(atlas, hand.col * sw, variant * sh, sw, sh, tint);
    drawMovingSprite(ctx, sprite, size, size, t, hand.id, variant);
    ctx.restore();
  }
  if (celebrated) drawCelebration(ctx, t, hand.id, true);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.399 + t * .09, r = 150 + Math.sin(i * 17) * 35;
    ctx.globalAlpha = life * enter * (.2 + .3 * Math.sin(t * 2 + i) ** 2);
    ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(500 + Math.cos(a) * r, 250 + Math.sin(a) * r * .85, i % 7 ? .8 : 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = ease((t - 1.65) / .6) * life;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '500 54px STKaiti, KaiTi, "Songti SC", serif'; ctx.fillStyle = hand.clear ? '#d6f5df' : '#f0dfb9';
  ctx.fillText(hand.name, 500, 446);
  ctx.restore();
}

