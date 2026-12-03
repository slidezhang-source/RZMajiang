import { useEffect, useRef, useState } from 'react';
import { HANDS, draw } from './settlementRenderer';
import lotusAtlasUrl from '../assets/lotus-settlement-atlas-v4.png';
import styles from './LotusEffectCandidates.module.css';
import atlasUrl from '../assets/settlement-candidates-v1.png';
import './SettlementCandidates.css';
import { heavenEarthImage, heavenEarthAtlasUrl } from './HeavenEarthEffects';
import { subjectImages } from './subjectAnimation';
import { loadEffectImage } from './effectImage';

type Hand = typeof HANDS[number];
const atlas = loadEffectImage(atlasUrl);
const lotusReady = loadEffectImage(lotusAtlasUrl);
const previewImages = [heavenEarthImage, atlas, lotusReady, ...subjectImages];

function EffectCanvas({ hand, variant, playing, speed, seek, run, onProgress }: { hand: Hand; variant: number; playing: boolean; speed: number; seek: number; run: number; onProgress: (t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  useEffect(() => { time.current = 0; }, [hand.id, variant, run]);
  useEffect(() => {
    const el = ref.current, ctx = el?.getContext('2d'); if (!el || !ctx) return;
    let frame = 0, last = performance.now(), report = 0;
    let width = el.clientWidth, height = el.clientHeight;
    const costs: number[] = [], intervals: number[] = [];
    let previous = 0;
    const tick = (now: number) => {
      const start = performance.now();
      const dpr = Math.min(devicePixelRatio || 1, 1.5), w = width, h = height;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const scale = Math.min(w / (w < 500 ? 640 : 1000), h / 620);
      ctx.translate((w - 1000 * scale) / 2, (h - 620 * scale) / 2); ctx.scale(scale, scale);
      time.current = playing ? (time.current + Math.max(0, Math.min(now - last, 80)) / 1000 * speed) % 5.2 : seek; last = now;
      draw(ctx, time.current, hand, variant);
      if (playing && now - report > 150) { onProgress(time.current); report = now; }
      if (playing && previous) intervals.push(now - previous);
      previous = now; costs.push(performance.now() - start);
      if (costs.length === 180) {
        const sorted = costs.slice(10).sort((a, b) => a - b);
        const gaps = intervals.slice(10).sort((a, b) => a - b);
        console.debug('[effects-perf]', hand.id, JSON.stringify({ drawP95: sorted[Math.floor(sorted.length * .95)], frameP95: gaps[Math.floor(gaps.length * .95)], frames: costs.length }));
        costs.length = 0; intervals.length = 0;
      }
      frame = playing || previewImages.some(image => image?.complete === false)
        ? requestAnimationFrame(tick)
        : 0;
    };
    const invalidate = () => { cancelAnimationFrame(frame); last = performance.now(); previous = 0; if (!document.hidden) frame = requestAnimationFrame(tick); };
    const resize = new ResizeObserver(() => { width = el.clientWidth; height = el.clientHeight; invalidate(); });
    resize.observe(el); document.addEventListener('visibilitychange', invalidate);
    invalidate(); return () => { cancelAnimationFrame(frame); resize.disconnect(); document.removeEventListener('visibilitychange', invalidate); };
  }, [hand, variant, playing, speed, seek, run, onProgress]);
  return <canvas ref={ref} className={styles.canvas} aria-label={`${hand.name}：${hand.ideas[variant]}动态预览`} />;
}

export default function SettlementCandidates({ onBack }: { onBack: () => void }) {
  const [id, setId] = useState(() => new URLSearchParams(location.search).get('pattern') || 'da_dui_zi');
  const [variant, setVariant] = useState(0), [playing, setPlaying] = useState(true), [speed, setSpeed] = useState(1);
  const [time, setTime] = useState(0), [seek, setSeek] = useState(0), [run, setRun] = useState(0);
  const [choices, setChoices] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem('settlement-candidate-choices') || '{}'); } catch { return {}; } });
  const hand = HANDS.find(h => h.id === id) || HANDS[0];
  const replay = () => { setTime(0); setSeek(0); setRun(n => n + 1); setPlaying(true); };
  return <main className={`${styles.page} settlement-candidates`}>
    <header className={styles.header}><div className={styles.brand}><i>玉</i><div><h1>特效预览</h1></div></div><button className={styles.back} onClick={onBack}>原特效目录 ↗</button></header>
    <nav className="settlement-patterns" aria-label="选择牌型">{HANDS.map(h => <button key={h.id} aria-pressed={id === h.id} onClick={() => { setId(h.id); setVariant(0); replay(); }}>{h.name}{choices[h.id] !== undefined && <small> ✓</small>}</button>)}</nav>
    <div className={styles.workspace}>
      <section className={styles.preview} aria-label="候选特效预览">
        <div className={styles.previewBar}><strong>{hand.name}</strong><span>方案 {variant + 1}</span></div>
        <div className={styles.stage}><div className={styles.tableFrame} /><EffectCanvas hand={hand} variant={variant} playing={playing} speed={speed} seek={seek} run={run} onProgress={setTime} /></div>
        <div className={styles.transport}><button className={styles.play} aria-label={playing ? '暂停动画' : '播放动画'} onClick={() => { setSeek(time); setPlaying(!playing); }}>{playing ? 'Ⅱ' : '▶'}</button><button onClick={replay}>↻ 重播</button><input aria-label="动画进度" type="range" min="0" max="5.2" step=".01" value={time} onChange={e => { const v = Number(e.target.value); setTime(v); setSeek(v); setPlaying(false); }} /><span className={styles.clock}>{time.toFixed(1)} / 5.2s</span><select aria-label="播放速度" value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value=".5">0.5× 慢放</option><option value="1">1× 正常</option><option value="1.5">1.5×</option></select></div>
      </section>
      <aside className={styles.rail}><div className={styles.railHeading}><h3>选择主体方案</h3><span>01—0{hand.ideas.length}</span></div>{hand.ideas.map((idea, v) => <button className={`${styles.option} ${variant === v ? styles.selected : ''}`} key={idea} aria-pressed={variant === v} onClick={() => { setVariant(v); replay(); }}><div className={`${styles.mini} ${styles.jade}`}><span className="settlement-thumb" style={{ backgroundImage: `url(${hand.col >= 5 ? heavenEarthAtlasUrl : hand.col === 4 ? lotusAtlasUrl : atlasUrl})`, backgroundSize: hand.col === 4 ? '200% 100%' : '400% 200%', backgroundPosition: hand.col >= 5 ? `${v * 100 / 3}% ${hand.col === 6 ? 100 : 0}%` : hand.col === 4 ? `${hand.clear ? 100 : 0}% center` : `${hand.col * 100 / 3}% ${v * 100}%`, filter: hand.col >= 4 || hand.clear ? 'none' : hand.col === 1 ? 'hue-rotate(95deg) saturate(.7)' : 'hue-rotate(285deg) saturate(.9)' }} /></div><div><span className={styles.optionNum}>方案 0{v + 1}</span><strong>{idea}</strong></div><span className={styles.radio}>{variant === v ? '✓' : ''}</span></button>)}
        <button className={styles.choose} onClick={() => { const next = { ...choices, [hand.id]: variant }; setChoices(next); try { localStorage.setItem('settlement-candidate-choices', JSON.stringify(next)); } catch { /* preference remains available in memory */ } }}>标记这个方案 ↗</button><p className={styles.choice} role="status">{choices[hand.id] !== undefined ? `已标记：方案 ${choices[hand.id] + 1}` : ''}</p>
      </aside>
    </div>
  </main>;
}
