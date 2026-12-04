import TileFace from './TileFace';
import { useEffect, useRef, useState } from 'react';
import { tileImage } from '../utils/tileMap';
import styles from './LotusEffectCandidates.module.css';
import { drawIllustratedLotus } from './lotusIllustration';
import { drawCelebration } from './celebrationMotion';
import lotusAtlasUrl from '../assets/lotus-settlement-atlas-v4.png';

export type LotusEffectStyle = 'ink' | 'jade' | 'gold';
export type LotusPattern = 'qi_dui' | 'qing_qi_dui';
const DURATION = 5.2;
const OPTIONS = [
  { id: 'ink' as const, number: '01', name: '水墨莲境', subtitle: '写意 · 温柔 · 留白', detail: '淡彩莲花自然浮现，花瓣以简洁色块和柔和渐变表现，两片荷叶轻轻承托。清七对以青玉圆璧托起莲花，墨色与玉色相融。', timing: '水纹晕开 → 花影浮现 → 题字落印', color: '#d8a0b5' },
  { id: 'jade' as const, number: '02', name: '通透玉雕', subtitle: '清透 · 精致 · 温润', detail: '花体轻盈浮现，以简洁色块、柔和渐变和少量荷叶表现2D游戏特效质感。清七对以温润玉色统一花瓣，保留轻盈的插画质感。', timing: '玉璧聚光 → 花体舒展 → 流光定格', color: '#7ed8b7' },
  { id: 'gold' as const, number: '03', name: '鎏金华彩', subtitle: '华丽 · 高光 · 仪式感', detail: '双重金环与放射星芒托起莲花，金线勾勒花瓣。清七对使用统一翡翠玉质，金色仅用于镶边和点缀。', timing: '金环显现 → 莲花入场 → 星芒收势', color: '#e8c37d' },
];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;

/** Self-contained effect renderer. No game state or settlement logic is changed. */
export function drawLotusSettlement(ctx: CanvasRenderingContext2D, time: number, style: LotusEffectStyle, pattern: LotusPattern) {
  const clear = pattern === 'qing_qi_dui';
  const ink = style === 'ink'; const gold = style === 'gold';
  const enter = ease(time / .7); const bloom = ease((time - .45) / 1.8);
  const life = time < 4.55 ? 1 : 1 - clamp((time - 4.55) / .65);
  const accent = gold ? '#f5d58e' : clear ? '#98f3d1' : '#ebbbcc';
  ctx.clearRect(0, 0, 1000, 620); ctx.save(); ctx.globalAlpha = life;
  const fog = ctx.createRadialGradient(500, 290, 0, 500, 290, 285);
  fog.addColorStop(0, ink ? '#d8d4bc38' : clear ? '#58deaa30' : '#c088a828'); fog.addColorStop(1, '#00000000');
  ctx.fillStyle = fog; ctx.fillRect(0, 0, 1000, 620);
  if (ink) {
    ctx.save(); ctx.translate(500, 273); ctx.scale(enter, enter);
    const wash = ctx.createRadialGradient(0, 0, 30, 0, 0, 195); wash.addColorStop(0, '#ece7d9eb'); wash.addColorStop(.8, '#d7d5cbd9'); wash.addColorStop(1, '#d7d5cb00');
    ctx.fillStyle = wash; ctx.beginPath(); ctx.arc(0, 0, 198, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(29,64,54,${.2 - i * .035})`; ctx.lineWidth = 1 + i * 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 170 + i * 3, 170 - i * 2, -.2, .12 * i, Math.PI * (1.7 + .08 * i)); ctx.stroke(); }
    ctx.restore();
  }
  if (clear) {
    ctx.save(); ctx.translate(500, 266); ctx.scale(enter, enter);
    ctx.strokeStyle = '#9fc9ae83'; ctx.lineWidth = ink ? 6 : 9; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, 0, 161, -.5, Math.PI * 2 * enter - .5); ctx.stroke();
    ctx.shadowBlur = 0; ctx.lineWidth = 1; ctx.strokeStyle = '#bbd9bf45'; ctx.beginPath(); ctx.arc(0, 0, 169, -.5, Math.PI * 2 * enter - .5); ctx.stroke(); ctx.restore();
  }
  if (gold) {
    ctx.save(); ctx.translate(500, 270); ctx.rotate(time * .06);
    for (let i = 0; i < 56; i++) { const angle = i / 56 * Math.PI * 2; ctx.strokeStyle = `rgba(237,196,119,${(i % 3 === 0 ? .46 : .16) * enter})`; ctx.lineWidth = i % 3 === 0 ? 1.5 : .6;
      ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 170, Math.sin(angle) * 170); ctx.lineTo(Math.cos(angle) * (i % 3 === 0 ? 230 : 203), Math.sin(angle) * (i % 3 === 0 ? 230 : 203)); ctx.stroke(); }
    for (const radius of [183, 193]) { ctx.strokeStyle = '#dfbd7866'; ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(0, 0, radius * enter, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
  }
  // Seven paired points collect into the lotus; the clear hand keeps one jade hue.
  for (let pair = 0; pair < 7; pair++) {
    const arrival = ease((time - pair * .055) / 1.1);
    for (const side of [-1, 1]) {
      const angle = pair / 7 * Math.PI * 2 + side * .045;
      const radius = 252 * (1 - arrival) + 25;
      const x = 500 + Math.cos(angle) * radius; const y = 270 + Math.sin(angle) * radius * .7;
      ctx.save(); ctx.globalAlpha = Math.max(0, (1 - bloom) * enter); ctx.translate(x, y); ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = clear ? '#b7f3d9' : pair % 2 ? '#e8c8d8' : '#e7e5d8'; ctx.shadowColor = accent; ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.roundRect(-7, -10, 14, 20, 3); ctx.fill(); ctx.restore();
    }
  }
  // Layered 2D petals with inward-curled tips and restrained overlap shadows.
  if (clear) drawCelebration(ctx, time, 4, false);
  drawIllustratedLotus(ctx, time, clear, style, life);
  if (clear) drawCelebration(ctx, time, 4, true);
  for (let i = 0; i < 3; i++) { const ripple = (time * .27 + i / 3) % 1; ctx.strokeStyle = accent; ctx.globalAlpha = (1 - ripple) * .26 * enter * life; ctx.lineWidth = ink ? 1.3 : .8; ctx.beginPath(); ctx.ellipse(500, 369, 75 + ripple * 176, 8 + ripple * 23, 0, 0, Math.PI * 2); ctx.stroke(); }
  const count = gold ? 52 : ink ? 15 : 30;
  for (let i = 0; i < count; i++) { const seed = Math.sin(i * 127.1) * 43758.5453 % 1; const a = i * 2.39996 + time * .13; const radius = 88 + Math.abs(seed) * 170; const x = 500 + Math.cos(a) * radius; const y = 265 + Math.sin(a) * radius * .65 - (time * 12 + i * 3) % 35;
    ctx.globalAlpha = clamp((time - 1.4) / .5) * (.25 + .55 * Math.sin(time * 2 + i) ** 2) * life; ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(x, y, gold && i % 5 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill();
    if (gold && i % 5 === 0) { ctx.fillRect(x - 5, y - .4, 10, .8); ctx.fillRect(x - .4, y - 5, .8, 10); }
  }
  ctx.shadowBlur = 0;
  const title = ease((time - 1.65) / .65); ctx.globalAlpha = title * life;
  ctx.translate(500, 446 + (1 - title) * 20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '500 58px STKaiti, KaiTi, "Songti SC", serif'; ctx.shadowColor = '#000000a0'; ctx.shadowBlur = 0;
  const lettering = ctx.createLinearGradient(0, -30, 0, 30); lettering.addColorStop(0, '#fff8db'); lettering.addColorStop(1, gold ? '#ca9e51' : clear ? '#a3d4bd' : '#deb4c4'); ctx.fillStyle = lettering; ctx.fillText(clear ? '清 七 对' : '七 对', 0, 0);
  ctx.restore();
}

export function LotusSettlementEffect({ style, pattern, speed, playing, seek, run, loop, onProgress }: {
  style: LotusEffectStyle; pattern: LotusPattern; speed: number; playing: boolean; seek: number; run: number; loop: boolean; onProgress: (time: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  useEffect(() => { timeRef.current = 0; }, [style, pattern, run]);
  useEffect(() => {
    const el = canvas.current; const ctx = el?.getContext('2d'); if (!el || !ctx) return;
    let frame = 0, last = performance.now(), report = 0, completed = false;
    const draw = (now: number) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2); const w = el.clientWidth; const h = el.clientHeight;
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) { el.width = Math.round(w * ratio); el.height = Math.round(h * ratio); }
      const scale = Math.min(w / (w < 500 ? 640 : 1000), h / 620); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, w, h); ctx.translate((w - 1000 * scale) / 2, (h - 620 * scale) / 2); ctx.scale(scale, scale);
      if (playing) { if (!completed) timeRef.current += Math.max(0, Math.min(now - last, 80)) / 1000 * speed; } else timeRef.current = seek;
      last = now;
      if (timeRef.current > DURATION) { timeRef.current = loop ? 0 : 4.25; completed = !loop; }
      drawLotusSettlement(ctx, timeRef.current, style, pattern);
      if (playing && now - report > 75) { onProgress(timeRef.current); report = now; }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw); return () => cancelAnimationFrame(frame);
  }, [style, pattern, speed, playing, seek, run, loop, onProgress]);
  return <canvas ref={canvas} className={styles.canvas} aria-label={`${style}风格${pattern === 'qi_dui' ? '七对' : '清七对'}结算动画`} />;
}

export default function LotusEffectCandidates({ onBack }: { onBack: () => void }) {
  const [style, setStyle] = useState<LotusEffectStyle>('jade');
  const [pattern, setPattern] = useState<LotusPattern>(() => new URLSearchParams(window.location.search).get('pattern') === 'qi_dui' ? 'qi_dui' : 'qing_qi_dui');
  const [run, setRun] = useState(0); const [playing, setPlaying] = useState(true); const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1); const [time, setTime] = useState(0); const [seek, setSeek] = useState(0);
  const [choice, setChoice] = useState<string | null>(() => { try { return localStorage.getItem('lotus-effect-candidate'); } catch { return null; } });
  const current = OPTIONS.find(option => option.id === style)!;
  const replay = () => { setTime(0); setSeek(0); setRun(value => value + 1); setPlaying(true); };
  const select = (id: LotusEffectStyle) => { setStyle(id); replay(); };
  const choose = () => { const label = `${current.number} ${current.name}`; setChoice(label); try { localStorage.setItem('lotus-effect-candidate', label); } catch { /* Selection still works without storage. */ } };
  return <main className={styles.page}>
    <header className={styles.header}><div className={styles.brand}><i>莲</i><div><span>SETTLEMENT MOTION STUDY / 01</span><h1>莲生七对 · 玉成一色</h1></div></div><button onClick={onBack} className={styles.back}>原特效目录 ↗</button></header>
    <div className={styles.intro}><div><span className={styles.eyebrow}>七对 / 清七对 · 风格提案</span><h2>同一份好牌，三种绽放。</h2><p>先选气质，再看动作。切换牌型，比较莲花与玉石如何相融。</p></div><div className={styles.count}><strong>03</strong><span>种视觉方向<br />× 两种牌型</span></div></div>
    <div className={styles.workspace}>
      <section className={styles.preview} aria-label="候选特效预览">
        <div className={styles.previewBar}><div className={styles.tabs}>{(['qi_dui', 'qing_qi_dui'] as const).map(p => <button key={p} aria-pressed={pattern === p} onClick={() => { setPattern(p); replay(); }}>{p === 'qi_dui' ? '七对 · 莲花' : '清七对 · 玉莲'}</button>)}</div><span>实时代码动效 <i /></span></div>
        <div className={styles.stage}><div className={styles.tableFrame} /><span className={styles.stageLabel}>贵州捉鸡麻将 · 结算预览</span><div className={styles.seatTop}>对 家</div><div className={styles.seatLeft}>上家</div><div className={styles.seatRight}>下家</div><LotusSettlementEffect style={style} pattern={pattern} speed={speed} playing={playing} seek={seek} run={run} loop={loop} onProgress={setTime} /><div className={styles.hand} aria-label="七组对子示意">{Array.from({ length: 14 }, (_, i) => <TileFace key={i} src={tileImage({ suit: pattern === 'qing_qi_dui' || i < 6 ? 'tong' : 'wan', rank: Math.floor(i / 2) + 1 })} alt={`${Math.floor(i / 2) + 1}${pattern === 'qing_qi_dui' || i < 6 ? '筒' : '万'}`} style={{ marginRight: i % 2 ? 5 : 0 }} />)}</div><span className={styles.stageNumber}>{current.number} / {current.name}</span></div>
        <div className={styles.transport}><button className={styles.play} onClick={() => { if (playing) setSeek(time); setPlaying(!playing); }} aria-label={playing ? '暂停动画' : '播放动画'}>{playing ? 'Ⅱ' : '▶'}</button><button onClick={replay}>↻ 重播</button><input aria-label="动画进度" type="range" min="0" max={DURATION} step="0.01" value={time} onChange={e => { const value = Number(e.target.value); setPlaying(false); setSeek(value); setTime(value); }} /><span className={styles.clock}>{time.toFixed(1)} / 5.2s</span><select aria-label="播放速度" value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={.5}>0.5× 慢放</option><option value={1}>1× 正常</option><option value={1.5}>1.5×</option></select><label><input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)} />循环</label></div>
        <div className={styles.sequence}><span><i />00.0 <b>聚势</b></span><span><i />00.6 <b>开瓣</b></span><span><i />01.7 <b>题字</b></span><span><i />04.6 <b>收势</b></span></div>
      </section>
      <aside className={styles.rail}><div className={styles.railHeading}><h3>选择视觉方向</h3><span>01—03</span></div>{OPTIONS.map(option => <button key={option.id} className={`${styles.option} ${style === option.id ? styles.selected : ''}`} aria-pressed={style === option.id} onClick={() => select(option.id)}><div className={`${styles.mini} ${styles[option.id]}`}><span className={styles.artThumb} style={{ backgroundImage: `url(${lotusAtlasUrl})`, backgroundPosition: option.id === 'ink' ? 'left center' : 'right center' }} /></div><div><span className={styles.optionNum}>方向 {option.number}</span><strong>{option.name}</strong><small>{option.subtitle}</small></div><span className={styles.radio}>{style === option.id ? '✓' : ''}</span></button>)}
        <div className={styles.detail}><span>这一版的表达</span><h3>{current.name}</h3><p>{current.detail}</p><div className={styles.motion}><small>动作节奏</small><p>{current.timing}</p></div><div className={styles.palette}><i style={{ background: current.color }} /><i style={{ background: '#a5d9bc' }} /><i style={{ background: '#dfc68a' }} /><span>莲花 / 玉石 / 微光</span></div></div>
        <button className={styles.choose} onClick={choose}>标记这个方向 <span>↗</span></button><p className={styles.choice} role="status">{choice ? `已标记：${choice}。可继续比较。` : '只标记偏好，确认后再替换正式结算效果。'}</p>
      </aside>
    </div><footer className={styles.footer}><span>七对以莲为意，清一色以玉为质。</span><span>候选预览 · 尚未替换实战效果</span></footer>
  </main>;
}
