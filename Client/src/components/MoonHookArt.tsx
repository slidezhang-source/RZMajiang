import { useId, type CSSProperties } from 'react';
import type { Card } from '@engine/types/card';
import { tileImage } from '../utils/tileMap';
import styles from './MoonHookArt.module.css';

export default function MoonHookArt({ card, ornate = false }: { card: Card; ornate?: boolean }) {
  const id=useId().replace(/:/g,'');
  const moon='M208 24C150 4 101 40 99 94C96 151 153 181 202 149C156 157 126 126 132 83C137 51 165 29 208 24Z';
  return <svg viewBox="0 0 320 220" className={`${styles.scene} ${ornate ? styles.ornate : ''}`} data-art={ornate ? 'emerald-moon-hook' : 'solitary-moon-hook'} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}jade`} x1=".1" y1="0" x2=".85" y2="1"><stop stopColor={ornate ? '#eaffed' : '#fffefa'}/><stop offset=".22" stopColor={ornate ? '#8cf3c8' : '#d8edf0'} stopOpacity=".9"/><stop offset=".43" stopColor={ornate ? '#147b66' : '#7aadb7'} stopOpacity=".65"/><stop offset=".55" stopColor="#f4ffff"/><stop offset=".78" stopColor={ornate ? '#58cda6' : '#abcdd5'} stopOpacity=".8"/><stop offset="1" stopColor={ornate ? '#caffeb' : '#eafaff'}/></linearGradient>
      <radialGradient id={`${id}halo`}><stop stopColor="#d9f4ff" stopOpacity=".22"/><stop offset="1" stopColor="#b5e3f5" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}gold`}><stop stopColor="#b29b62"/><stop offset=".5" stopColor="#fbe9b7"/><stop offset="1" stopColor="#b99e61"/></linearGradient>
      <clipPath id={`${id}tile`}><rect x="-19" y="14" width="38" height="53" rx="4"/></clipPath>
      {ornate && <>
        <clipPath id={`${id}moonClip`}><path d={moon}/></clipPath>
        <linearGradient id={`${id}silk`}><stop stopColor="#c8ffe9" stopOpacity="0"/><stop offset=".5" stopColor="#fffde0" stopOpacity=".9"/><stop offset="1" stopColor="#c8ffe9" stopOpacity="0"/></linearGradient>
      </>}
    </defs>
    <ellipse cx="157" cy="100" rx="108" ry="95" fill={`url(#${id}halo)`} className={styles.halo}/>
    {ornate && <g className={styles.orbit} fill="none" stroke={`url(#${id}gold)`}>
      <ellipse cx="158" cy="100" rx="101" ry="85" strokeWidth=".8"/>
      <ellipse cx="158" cy="100" rx="111" ry="94" strokeDasharray="1 8" opacity=".55"/>
    </g>}
    <g className={styles.moon}>
      <path d={moon} fill={`url(#${id}jade)`} stroke="#e9fbff" strokeWidth="1.3"/>
      <path d="M191 26C142 23 108 54 107 94C104 138 144 163 184 153" fill="none" stroke="#f2fcff" strokeWidth="2.5" opacity=".85"/>
      <path d="M175 32C145 47 130 69 127 94Q127 139 178 151" fill="none" stroke="#a0cbd7" strokeWidth="1.3"/>
      <path d="M107 80Q121 78 133 82M102 89Q118 85 130 91M115 127Q126 119 140 123" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1"/>
      <path d="M198 148Q210 145 214 136Q216 127 209 129Q205 130 206 136" fill="none" stroke={`url(#${id}jade)`} strokeWidth="3" strokeLinecap="round"/>
      {ornate && <>
        <path d={moon} fill="none" stroke={`url(#${id}gold)`} strokeWidth="1.5"/>
        <path d="M120 55Q114 77 122 91Q113 104 126 122M133 43Q117 52 118 69M129 131Q145 151 168 151" fill="none" stroke="#edfff4" strokeWidth="1.2" opacity=".85"/>
        <g clipPath={`url(#${id}moonClip)`}>
          <path d="M91 92Q122 53 147 84M103 134Q125 100 156 123" fill="none" stroke="#bcffe1" strokeWidth="9" opacity=".25"/>
          <rect className={styles.sheen} x="50" y="5" width="40" height="174" fill={`url(#${id}silk)`}/>
        </g>
        <path d="M107 90L114 98 107 107 101 98Z" fill={`url(#${id}jade)`} stroke="#fff0b7" strokeWidth="1"/>
      </>}
    </g>
    <g transform="translate(208 136)">
      <g className={styles.suspension}>
        <path d="M0 0V14M-7 14Q0 6 7 14" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1.1"/>
        <rect x="-21" y="13" width="42" height="57" rx="5" fill="#b9d8db" stroke={`url(#${id}gold)`} strokeWidth="1.2"/>
        {ornate && <rect x="-24" y="10" width="48" height="63" rx="7" fill="none" stroke={`url(#${id}gold)`} strokeWidth="1" className={styles.frameGlow}/>}
        <image href={tileImage(card)} x="-19" y="14" width="38" height="53" clipPath={`url(#${id}tile)`}/>
        <path d="M-16 17H-8M-16 17V25M16 17H8M16 17V25M-16 64H-8M16 64H8" stroke="#ead8a4" fill="none" strokeWidth=".8"/>
        <path className={styles.tileLight} d="M-17 18V62M-13 16H13" stroke="#efffff" fill="none" strokeWidth="1.2"/>
        {ornate && <path d="M-24 21L-28 28-24 35M24 21L28 28 24 35M0 70V77M0 76L3 80 0 83-3 80Z" fill={`url(#${id}jade)`} stroke="#f4e1a8" strokeWidth=".8"/>}
      </g>
    </g>
    <g className={styles.stars} fill="#e8f7ff"><circle cx="176" cy="69" r="1.1"/><circle cx="236" cy="98" r="1"/><path d="M223 46L224 50 228 51 224 52 223 56 222 52 218 51 222 50Z"/><circle cx="80" cy="120" r=".9"/></g>
    {ornate && <g fill="#e8ffdf">{Array.from({length:20},(_,i)=><g key={i} transform={`translate(${158+Math.cos(i*2.4)*104} ${100+Math.sin(i*2.4)*85})`}><path className={styles.spark} style={{'--i':i} as CSSProperties} d="M0-3L1-1 3 0 1 1 0 3-1 1-3 0-1-1Z"/></g>)}</g>}
  </svg>;
}
