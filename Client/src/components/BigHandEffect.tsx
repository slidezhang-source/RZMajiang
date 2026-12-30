import SelectedHandEffect, { SELECTED_EFFECTS } from './SelectedHandEffect';
import { useId, type CSSProperties } from 'react';
import { PATTERN_TITLES, type BigHandPattern } from './settlementEffects';
import styles from './BigHandEffect.module.css';
import CombinedHandArt from './CombinedHandArt';
import DragonHeadArt, { PinkLotusArt } from './DragonHeadArt';
import TraditionalHandArt from './TraditionalHandArt';
import JadeCoinArt from './JadeCoinArt';
import MoonHookArt from './MoonHookArt';
import type { Card } from '@engine/types/card';
import type { CombinedPattern } from './settlementEffects';

export type BigPattern = BigHandPattern;
// Visual tiers follow the default rule's 8 / 13 / 26 point families.
export const BIG_HAND_TIERS: Record<BigPattern, number> = {
  da_dui_zi: 1, dan_diao: 2, qing_yi_se: 2, qi_dui: 2, shi_san_lan: 2, bao_ting_hu: 2, sha_bao_hu: 2,
  long_qi_dui: 3, di_long: 3, tian_hu: 3, di_hu: 3,
  qing_da_dui: 3, qing_qi_dui: 4, qing_long_qi_dui: 5, qing_di_long: 5,
  qing_dan_diao: 4,
};
export function bigHandDuration(pattern: BigPattern) { return pattern in SELECTED_EFFECTS ? 5200 : 3200 + BIG_HAND_TIERS[pattern] * 400; }

function Ornament({ pattern, paint }: { pattern: BigPattern; paint: string }) {
  switch (pattern) {
    case 'da_dui_zi': return <g data-art="bronze-gates">
      {[-1, 1].map(side => <g key={side} transform={`translate(160 94) scale(${side} 1)`}>
        <path d="M32 39V-24L69-48 110-22V42L70 58Z" /><path d="M43 32V-18L69-34 97-17V33L70 45Z" fill="none" />
        <path d="M55-9H84M55 4H84M55 17H84M63-18V26M76-18V26" fill="none" />
        <path d="M35 48Q82 76 124 38M44 54Q82 88 130 42" fill="none" />
      </g>)}
    </g>;
    case 'dan_diao': return <g data-art="solitary-lantern">
      <circle cx="160" cy="83" r="51" />
      <circle cx="160" cy="83" r="39" fill="none" strokeWidth="2" />
      <path d="M160 8V31M151 18H169M160 135V160M148 151H172" fill="none" strokeWidth="4" />
      <path d="M101 84Q126 58 160 58T219 84Q194 111 160 111T101 84Z" fill="none" strokeWidth="3" />
      <path d="M50 84H91M229 84H270M77 47L107 62M243 47L213 62M77 121L107 105M243 121L213 105" fill="none" />
      <circle cx="160" cy="84" r="8" fill={paint} />
    </g>;
    case 'qing_yi_se': return <g data-art="jade-plumage">
      {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`rotate(${(i - 4) * 18} 160 133)`}>
        <path d="M160 133C124 97 134 41 160 11C185 41 193 98 160 133Z" />
        <path d="M160 128V26M160 66L149 50M160 84L175 62M160 105L143 80" fill="none" />
      </g>)}
    </g>;
    case 'qi_dui': return <g data-art="twin-lotus">
      {[113, 207].map(x => <g key={x} transform={`translate(${x} 101)`}>
        {[-60, -30, 0, 30, 60].map(a => <path key={a} transform={`rotate(${a})`} d="M0 28C-42-2-30-40 0-61C30-40 42-2 0 28Z" />)}
        <path d="M-55 28Q0 61 55 28M-47 37Q0 68 47 37" fill="none" />
      </g>)}
    </g>;
    case 'di_long':
    case 'long_qi_dui': return <g data-art="golden-dragon">
      <path d="M68 135C-1 115 25 27 108 32C178 36 234 110 198 128C158 148 128 100 164 75C202 47 268 77 271 40" fill="none" strokeWidth="22" />
      <path d="M68 135C-1 115 25 27 108 32C178 36 234 110 198 128C158 148 128 100 164 75C202 47 268 77 271 40" fill="none" stroke="var(--shade)" strokeOpacity=".65" strokeWidth="13" strokeDasharray="1 5" />
      <path d="M249 49L239 29 255 32 259 15 271 28 292 27 286 44 300 51 283 65 264 63Z" />
      <path d="M257 29L246 8M276 28L286 6M285 53Q318 70 299 91M274 62Q295 99 269 107M87 29L81 12 98 28M118 40L126 20 137 49M156 62L176 44 174 79M78 126L95 139 111 132M74 127L84 152 104 154" fill="none" strokeWidth="3" />
      <circle cx="279" cy="39" r="3" fill="#fff5ca" stroke="none" />
      <path d="M66 135L47 152 54 134 29 137 49 124" />
    </g>;
    case 'tian_hu': return <g data-art="celestial-palace">
      <circle cx="160" cy="61" r="45" /><circle cx="160" cy="61" r="35" fill="none" />
      <path d="M92 141V63H228V141M107 140V77H213V140M130 140V79M190 140V79" fill="none" strokeWidth="5" />
      <path d="M65 69Q118 55 160 30Q201 55 255 69L234 78H86Z" />
      <path d="M96 42Q130 34 160 12Q190 34 224 42L207 49H113Z" />
      <path d="M145 140V101Q160 87 175 101V140M76 149H244M90 141H230" fill="none" strokeWidth="3" />
      <path d="M25 124Q15 109 36 107Q37 86 59 96Q88 91 82 112H106M215 122H278Q309 109 286 96Q272 69 253 89Q224 79 223 101" />
    </g>;
    case 'di_hu': return <g data-art="gilded-mountains">
      <circle cx="204" cy="47" r="27" />
      <path d="M20 129L60 63 90 85 137 19 176 69 206 47 300 131Z" />
      <path d="M60 63L62 105 90 85 108 118 137 19 151 98 176 69 192 117 206 47 222 95 246 86 259 120" fill="none" />
      <path d="M31 135Q73 111 117 128T208 128T292 129M18 147Q73 126 117 142T208 142T304 142M78 155Q136 142 165 154T247 154" fill="none" strokeWidth="2" />
      <path d="M46 117L40 92M30 100L51 91M36 90L46 80M258 118V94M245 104L271 98" fill="none" strokeWidth="3" />
    </g>;
    case 'shi_san_lan':
    case 'bao_ting_hu': return <g data-art="wind-scroll">
      <path d="M63 55Q110 25 160 50Q210 75 257 47V121Q210 151 160 126Q110 101 63 129Z" />
      <path d="M65 48V137M255 39V128" fill="none" strokeWidth="9" />
      <path d="M90 64Q130 45 168 65T232 72M91 78Q129 61 165 80T231 86M90 94Q126 77 164 95T231 102" fill="none" />
      <path d="M17 62Q49 15 120 29M199 141Q275 161 305 104M27 76Q18 54 45 57M280 126Q310 140 306 115" fill="none" strokeWidth="2" />
    </g>;
    case 'sha_bao_hu': return <g data-art="scarlet-blade">
      <path d="M53 57L147 41 126 72 150 84 123 106 126 131 53 118ZM176 42L267 54V122L161 138 180 105 161 89 187 73Z" />
      <path d="M64 49V126M258 46V132M79 66L126 58M79 81L113 76M193 65L239 71M183 114L239 107" fill="none" strokeWidth="3" />
      <path d="M253 9L143 118 93 150 128 100Z" fill={paint} stroke="#fff2ce" strokeWidth="2" />
      <path d="M256 11Q239 94 114 146M252 7Q194 30 116 136" fill="none" strokeWidth="2" />
    </g>;
  }
}

export default function BigHandEffect({ pattern, card }: { pattern: BigPattern; card: Card }) {
  const id = useId().replace(/:/g, '');
  if (pattern in SELECTED_EFFECTS) return <SelectedHandEffect key={pattern} pattern={pattern} />;
  const tier = BIG_HAND_TIERS[pattern];
  const base = pattern === 'qing_dan_diao' ? 'dan_diao' : pattern === 'qing_da_dui' ? 'da_dui_zi' : pattern === 'qing_qi_dui' ? 'qi_dui'
    : pattern === 'qing_long_qi_dui' ? 'long_qi_dui' : pattern === 'qing_di_long' ? 'di_long' : pattern;
  const combined = base !== pattern;
  const dragon = base === 'long_qi_dui' || base === 'di_long';
  const soloLotus = pattern === 'qi_dui';
  return <div className={`${styles.composition} ${styles[pattern]}`} style={{ '--tier': tier } as CSSProperties} data-pattern={pattern} data-tier={tier}>
    <div className={styles.artwork} aria-hidden="true">
      <div className={styles.aura} />
      {pattern === 'dan_diao' || pattern === 'qing_dan_diao' ? <MoonHookArt card={card} ornate={pattern === 'qing_dan_diao'} /> : pattern === 'qing_da_dui' ? <JadeCoinArt /> : pattern === 'da_dui_zi' || pattern === 'qing_yi_se' || pattern === 'tian_hu' || pattern === 'di_hu' ? <TraditionalHandArt pattern={pattern} /> : dragon ? <DragonHeadArt tone={combined ? 'jade' : base === 'di_long' ? 'earth' : 'gold'} /> : soloLotus ? <PinkLotusArt /> : combined ? <CombinedHandArt pattern={pattern as CombinedPattern} /> : <svg viewBox="0 0 320 180" className={styles.ornament}>
        <defs>
          <linearGradient id={`${id}-metal`} x1="0" y1="0" x2=".7" y2="1"><stop stopColor="var(--shine)" /><stop offset=".38" stopColor="var(--accent)" /><stop offset=".65" stopColor="var(--shade)" /><stop offset="1" stopColor="var(--shine)" /></linearGradient>
          <linearGradient id={`${id}-enamel`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--accent)" stopOpacity=".55" /><stop offset="1" stopColor="var(--shade)" stopOpacity=".9" /></linearGradient>
        </defs>
        <g fill={`url(#${id}-enamel)`} stroke={`url(#${id}-metal)`} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
          <Ornament pattern={base} paint={`url(#${id}-metal)`} />
        </g>
      </svg>}
      <div className={styles.dust}>{Array.from({ length: 10 + tier * 8 }, (_, i) => <i key={i} style={{ '--i': i, '--x': `${(i * 47 % 96) + 2}%`, '--y': `${(i * 29 % 65) + 15}%`, '--drift': `${(i % 2 ? 1 : -1) * (8 + i % 19)}px` } as CSSProperties} />)}</div>
      <span className={styles.sweep} />
    </div>
    <div className={styles.name}><span className={styles.flourish}>❧</span><strong>{PATTERN_TITLES[pattern]}</strong><span className={styles.flourish}>❧</span></div>
  </div>;
}
