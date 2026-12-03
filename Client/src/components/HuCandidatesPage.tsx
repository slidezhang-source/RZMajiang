import { useState } from 'react';
import type { Card } from '@engine/types/card';
import HuEffect from './HuEffect';
import { HU_VARIANTS } from './huVariants';
import styles from './HuCandidatesPage.module.css';

const tile: Card = { suit:'wan', rank:6 };
function Sample({variant, name, selfDraw}: typeof HU_VARIANTS[number] & {selfDraw: boolean}) {
  const [run, replay] = useState(0);
  return <article className={styles.sample}>
    <header><h2>{name}</h2><button onClick={()=>replay(run + 1)} aria-label={`重播${name}`}>重播</button></header>
    <div className={styles.stage} key={run}>
      {!selfDraw && <HuEffect variant={variant} mode="discard" card={tile}/>}
      <HuEffect variant={variant} mode={selfDraw ? 'zimo' : 'receive'} card={tile}/>
    </div>
  </article>;
}

export default function HuCandidatesPage() {
  const [selfDraw, setSelfDraw] = useState(false);
  const [run, replay] = useState(0);
  return <main className={styles.page}>
    <div className={styles.wrap}>
      <a className={styles.back} href="/effects-preview?effect=hu">返回牌桌特效</a>
      <div className={styles.heading}>
        <h1>普通胡牌动效候选</h1>
        <div className={styles.controls}>
          <div className={styles.switch} role="group" aria-label="胡牌方式">
            <button aria-pressed={!selfDraw} onClick={()=>setSelfDraw(false)}>放炮与接胡</button>
            <button aria-pressed={selfDraw} onClick={()=>setSelfDraw(true)}>自摸</button>
          </div>
          <button onClick={()=>replay(run+1)}>全部重播</button>
        </div>
      </div>
      <div className={styles.grid}>
        {HU_VARIANTS.map(item=><Sample key={`${item.variant}-${run}-${selfDraw}`} {...item} selfDraw={selfDraw}/>)}
      </div>
    </div>
  </main>;
}
