import type { KongDuelKind } from './KongDuelArt';

let context: AudioContext | undefined;
/** One short, quiet synthesized impact per duel, never one per seat. */
export function playKongDuelSound(kind: KongDuelKind, playbackRate: number): () => void {
  if (typeof window === 'undefined' || !window.AudioContext || !navigator.userActivation?.hasBeenActive) return () => {};
  const nodes: OscillatorNode[] = [];
  let cancelled = false;
  try {
    context ??= new AudioContext();
    const ctx = context;
    const start = () => {
      if (cancelled || ctx.state !== 'running') return;
      const at = ctx.currentTime + 1.4 / playbackRate;
      const frequencies = kind === 'gang_shang_pao' ? [95, 53, 137] : [740, 1174, 1865];
      frequencies.forEach((frequency, index) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = kind === 'gang_shang_pao' ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency, at);
        oscillator.frequency.exponentialRampToValueAtTime(kind === 'gang_shang_pao' ? frequency*.3 : frequency*.96, at+.55);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(.045/(index+1), at+.012);
        gain.gain.exponentialRampToValueAtTime(.0001, at+.65);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(at);
        oscillator.stop(at+.7);
        nodes.push(oscillator);
      });
    };
    if (ctx.state === 'running') start();
    else void ctx.resume().then(start).catch(() => {});
  } catch { /* Audio is optional; a blocked device must not interrupt settlement. */ }
  return () => { cancelled = true; nodes.forEach(node => { try { node.stop(); } catch { /* already ended */ } }); };
}
