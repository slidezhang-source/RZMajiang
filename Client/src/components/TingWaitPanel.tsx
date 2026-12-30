import TileFace from './TileFace';
import { cardName } from '@engine/types/card';
import type { Pattern } from '@engine/types/game';
import { tileImage } from '../utils/tileMap';
import type { TingHint } from './tingHints';
import styles from './TingWaitPanel.module.css';

interface Props {
  hint: TingHint;
  label?: string;
  className?: string;
}

const PATTERN_LABELS: Record<Pattern, string> = {
  normal: '小牌', da_dui_zi: '大对子', dan_diao: '单吊', qing_yi_se: '清一色',
  qi_dui: '七对', long_qi_dui: '龙七对', di_long: '地龙', tian_hu: '天胡',
  di_hu: '地胡', shi_san_lan: '十三烂', bao_ting_hu: '报听', sha_bao_hu: '杀报胡',
};

export default function TingWaitPanel({ hint, label = '听牌提示', className = '' }: Props) {
  const ji = hint.jiScore ?? 0;
  const gang = hint.gangScore ?? 0;
  return (
    <div className={`${styles.panel} ${className}`} role="tooltip" aria-label={label}
      aria-description={`${hint.waits.length} 种听口，剩 ${hint.totalRemaining} 张`}>
      <div className={styles.scores} aria-label="自己的鸡分和杠分">
        <div><span>鸡</span><b>{ji}</b></div>
        <div><span>杠</span><b>{gang}</b></div>
        <div className={styles.total}><span>已有底分</span><b>{ji + gang}<small>分</small></b></div>
      </div>
      {(hint.responsibilityScore ?? 0) > 0 && <p className={styles.note}>鸡分含责任鸡 {hint.responsibilityScore} 分</p>}
      <div className={styles.waits}>
        {hint.waits.map(wait => {
          const patterns = (wait.patterns ?? []).filter(pattern => pattern !== 'normal' && pattern !== 'bao_ting_hu');
          const baoTing = hint.baoTing || wait.patterns?.includes('bao_ting_hu');
          return (
            <article key={`${wait.card.suit}-${wait.card.rank}`} className={`${styles.wait} ${wait.remaining === 0 ? styles.exhausted : ''}`}>
              <TileFace src={tileImage(wait.card)} alt={`听张：${cardName(wait.card)}`} draggable={false} />
              <div className={styles.waitInfo}>
                <div>剩 <b className={styles.waitNumber}>{wait.remaining}</b></div>
                <div><b className={styles.waitNumber}>{wait.score}</b> 分</div>
                {(patterns.length > 0 || baoTing) && <div className={styles.tags}>
                  {patterns.map(pattern => <span key={pattern}>{PATTERN_LABELS[pattern]}</span>)}
                  {baoTing && <span className={styles.baoTing}>{hint.baoTing === 'preview' ? '报听后' : '报听'}</span>}
                </div>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
