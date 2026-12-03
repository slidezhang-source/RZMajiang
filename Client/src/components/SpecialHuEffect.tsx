import styles from './SpecialHuEffect.module.css';
import FourGentlemenBouquet from './FourGentlemenBouquet';

export default function SpecialHuEffect() {
  return <div className={`${styles.effect} ${styles.gang_shang_hua} ${styles.winner}`}
    data-special-hu="gang_shang_hua" data-special-role="winner">
    <div className={styles.stage} aria-hidden="true"><div className={styles.halo}/><FourGentlemenBouquet/></div>
    <strong className={styles.title}>杠上花</strong>
  </div>;
}
