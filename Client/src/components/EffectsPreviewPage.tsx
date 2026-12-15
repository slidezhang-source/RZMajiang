import TileFace from './TileFace';
import { GAME_EFFECT_CONFIG } from './gameEffectConfig';
import moonStyles from './MoonEffect.module.css';
import { pickHuVariant } from './huVariants';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fullSettlement } from '@engine/core/settlement';
import type { GameEffect } from '../state/gameReducer';
import { tileImage } from '../utils/tileMap';
import GameEffectLayer from './GameEffectLayer';
import SettlementCandidates from './SettlementCandidates';
import styles from './EffectsPreviewPage.module.css';

interface PreviewItem {
  label: string;
  group: '结算链路' | '基础动作' | '大牌牌型';
  description: string;
  effect: Omit<GameEffect, 'id'>;
}

const tong9 = { suit: 'tong' as const, rank: 9 };
const tiao1 = { suit: 'tiao' as const, rank: 1 };

const scoreExample = fullSettlement(
  ([0, 1, 2, 3] as const).map(id => ({ id, hand: [], pengArea: [], gangArea: [], discardHistory: [], isTing: id !== 1, isBaoTing: false, hasBaoTing: false })),
  0, 'zimo', undefined, ['normal'], [],
  { 0: 4, 1: 5, 2: 0, 3: 0 }, { 0: 2, 1: 3, 2: 0, 3: 0 },
  { 0: true, 1: false, 2: true, 3: true },
);

const ITEMS: PreviewItem[] = [
  ...(['pattern', 'pattern_pair', 'ji', 'pair'] as const).map((stage, index): PreviewItem => ({
    label: ['胡牌牌型分', '收取牌型分', '四家鸡杠分', '鸡杠两两结算'][index],
    group: '结算链路',
    description: stage === 'pair' ? '两两收付依次流转，完成后四家同时显示本局总分。' : '按座位顺序逐步展示和结算分数。',
    effect: { kind: `score_${stage}`, player: 0, card: tong9, settlement: scoreExample },
  })),
  { label: '点炮胡', group: '结算链路', description: '放炮方送牌，胡牌方接牌，两家共用本次抽中的花式。', effect: { kind: 'hu', player: 0, sourcePlayer: 1, card: tong9 } },
  { label: '自摸', group: '结算链路', description: '胡牌张翻面时，梅、兰、荷随机展现其一。', effect: { kind: 'hu', player: 0, card: tong9 } },
  { label: '杠上花', group: '结算链路', description: '梅兰菊各四朵、竹枝四组，高低错落、竞相盛开，绿叶枝杈环绕。', effect: { kind: 'gang_shang_hua', player: 0, card: tong9 } },
  { label: '杠上炮', group: '结算链路', description: '杠后弃牌离开牌阵，胡牌者面前绽开朱金火菊。', effect: { kind: 'gang_shang_pao', player: 0, sourcePlayer: 1, card: tong9 } },
  { label: '抢杠胡', group: '结算链路', description: '第四张牌将落未落时被截走，玉刃与兰瓣在胡牌者面前展开。', effect: { kind: 'qiang_gang', player: 0, sourcePlayer: 2, card: tong9 } },
  { label: GAME_EFFECT_CONFIG.sea_draw.title, group: '结算链路', description: '胡牌者座前升起金月，倒影随水纹展开。', effect: { kind: 'sea_draw', player: 0, card: tong9 } },
  { label: GAME_EFFECT_CONFIG.sea_discard.title, group: '结算链路', description: '放炮方的月影散开，银波移向胡牌者。', effect: { kind: 'sea_discard', player: 0, sourcePlayer: 1, card: tong9 } },
  { label: '普通翻鸡', group: '结算链路', description: '翻牌落桌，再依次展开生效鸡牌。', effect: { kind: 'fan_ji', player: 0, card: { suit: 'wan', rank: 5 }, fanJiStage: 'sequence', relatedCards: [{ suit: 'wan', rank: 4 }, { suit: 'wan', rank: 5 }, { suit: 'wan', rank: 6 }] } },
  { label: '翻出金鸡', group: '结算链路', description: '翻牌鸡与常鸡重合，增加金色印记与双层环。', effect: { kind: 'fan_ji', player: 0, card: { suit: 'tiao', rank: 9 }, fanJiStage: 'sequence', relatedCards: [tiao1], goldCards: [tiao1], isGold: true } },
  { label: '碰', group: '基础动作', description: '三张牌从两侧收拢落桌。', effect: { kind: 'peng', player: 1, card: { suit: 'wan', rank: 3 } } },
  { label: '明杠', group: '基础动作', description: '第四张牌从放杠者面前飞来，叠在三张明牌中央。', effect: { kind: 'gang', gangType: 'ming', player: 2, sourcePlayer: 0, card: { suit: 'tong', rank: 6 } } },
  { label: '暗杠', group: '基础动作', description: '一张明牌、三张牌背轻轻落定，明确展示杠牌牌值。', effect: { kind: 'gang', gangType: 'an', player: 2, card: { suit: 'tong', rank: 6 } } },
  { label: '补杠', group: '基础动作', description: '三张明牌聚拢，第四张明牌从上方补入。', effect: { kind: 'gang', gangType: 'bu', player: 2, card: { suit: 'tong', rank: 6 } } },
  { label: '报听', group: '基础动作', description: '青玉风铃摇响，听风纹扩散，牌张翻起。', effect: { kind: 'bao_ting', player: 3, card: { suit: 'tiao', rank: 7 } } },
  { label: '冲锋鸡', group: '基础动作', description: '奶金雄鸡振翅起跑，翡翠尾羽扬起，跃落后亮出冲锋鸡牌。', effect: { kind: 'chong_feng_ji', player: 0, card: tiao1 } },
  { label: '责任鸡', group: '基础动作', description: '鸡从下家面前跑走，扬尘后在上家面前入场；双方联动展示责任鸡转移。', effect: { kind: 'responsibility_ji', player: 3, sourcePlayer: 1, card: { suit: 'tong', rank: 8 } } },
  { label: '对对胡', group: '大牌牌型', description: '两枚古铜钱相向交叠，朱红绳穿插编成中国结，流苏轻摆。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'da_dui_zi' } },
  { label: '单吊', group: '大牌牌型', description: '孤月玉钩映出月白冷光，金丝悬起唯一胡牌张，轻摆后静静落定。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'dan_diao' } },
  { label: '清一色', group: '大牌牌型', description: '环形玉佩晶莹透光，流动折射与细小光粒子映衬温润玉质。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_yi_se' } },
  { label: '七对', group: '大牌牌型', description: '一朵粉红莲花层层绽放，花心与水纹映出柔光。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qi_dui' } },
  { label: '龙七对', group: '大牌牌型', description: '金色龙头昂起，金属流光与星芒闪耀。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'long_qi_dui' } },
  { label: '地龙', group: '大牌牌型', description: '与龙七对同款龙头，以土黄色泽呈现厚重光感。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'di_long' } },
  { label: '清大对', group: '大牌牌型', description: '双枚方孔玉钱相向交叠，朱红绳穿孔结扣，通透玉质映出流光，双玉坠轻摆。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_da_dui' } },
  { label: '清单吊', group: '大牌牌型', description: '通透翡翠月钩镶嵌金丝，唯一悬牌轻摆，玉内流光掠过，双重金环与环绕星芒次第亮起。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_dan_diao' } },
  { label: '清七对', group: '大牌牌型', description: '七组双生玉瓣依次旋开，十四瓣围绕玉心绽放，金色星芒沿花冠流转。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_qi_dui' } },
  { label: '清龙七', group: '大牌牌型', description: '翡翠龙头晶面透光，环形光饰与璀璨星芒辉映。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_long_qi_dui' } },
  { label: '清地龙', group: '大牌牌型', description: '同款翡翠龙头晶莹闪耀，以清地龙题字收势。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'qing_di_long' } },
  { label: '天胡', group: '大牌牌型', description: '红墙白瓦宫阙层叠升起，金饰飞檐、两侧亭台与白玉阶映照流云。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'tian_hu' } },
  { label: '地胡', group: '大牌牌型', description: '青绿山川层叠显现，江河逐条汇入大海，水波舒展，海纳百川。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'di_hu' } },
  { label: '报听胡', group: '大牌牌型', description: '玉铃鸣瑞：青玉金饰铃轻摇两次，细金声纹扩散，玉坠随铃落定。', effect: { kind: 'big_hand', player: 0, card: tong9, pattern: 'bao_ting_hu' } },
  { label: '杀报胡', group: '大牌牌型', description: '破铃凝玉：对家玉铃碎裂，玉片沿胡牌者方向散出，再汇入拼合成铃，金光重新亮起。', effect: { kind: 'big_hand', player: 0, sourcePlayer: 2, card: tong9, pattern: 'sha_bao_hu' } },
  { label: '素瓜豆', group: '结算链路', description: '捉鸡确认无鸡后，胡牌轻旋升起，玉弧与金线收拢，素字小印落定。', effect: {kind:'su_gua_dou',player:0,card:tong9} },
];

const GROUPS: PreviewItem['group'][] = ['结算链路', '基础动作', '大牌牌型'];

export default function EffectsPreviewPage() {
  const [candidateMode, setCandidateMode] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    return !query.has('effect');
  });
  const [index, setIndex] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    return Math.max(0, ITEMS.findIndex(item => query.has('pattern')
      ? item.effect.pattern === query.get('pattern')
      : item.effect.kind === query.get('effect')));
  });
  const [finished, setFinished] = useState(false);
  const [run, setRun] = useState(1);
  const [autoPlay, setAutoPlay] = useState(() => !new URLSearchParams(window.location.search).has('pattern'));
  const item = ITEMS[index];
  const sea = item.effect.kind === 'sea_draw' || item.effect.kind === 'sea_discard';
  const effect = useMemo(() => ({
    ...item.effect, id: index * 1000 + run,
    ...(item.effect.kind === 'hu' ? { huVariant: pickHuVariant() } : {}),
  }), [index, item.effect, run]);

  const [paoReady, setPaoReady] = useState<number | null>(null);
  useEffect(() => {
    if (effect.kind !== 'gang_shang_pao') return;
    const timer = window.setTimeout(() => setPaoReady(effect.id), 850);
    return () => window.clearTimeout(timer);
  }, [effect]);

  const select = useCallback((next: number) => {
    setFinished(false);
    setIndex((next + ITEMS.length) % ITEMS.length);
    setRun(value => value + 1);
  }, []);
  const complete = useCallback(() => setFinished(true), []);
  useEffect(() => {
    if (!autoPlay || !finished) return;
    const timer = window.setTimeout(() => select(index + 1), 160);
    return () => window.clearTimeout(timer);
  }, [autoPlay, finished, index, select]);

  if (candidateMode) return <SettlementCandidates onBack={() => setCandidateMode(false)} />;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>动效校样 · EFFECT PROOF</span>
          <h1>牌桌特效预览</h1>
        </div>
        <div className={styles.controls}>
          <a href="/effects-preview?candidates=ordinary-hu" className={styles.candidatesLink}>普通胡牌候选</a>
          <button type="button" onClick={() => setCandidateMode(true)}>七对 / 清七对风格候选</button>
          <button type="button" onClick={() => select(index - 1)}>上一项</button>
          <button type="button" className={styles.primary} onClick={() => select(index)}>重播当前</button>
          <button type="button" onClick={() => select(index + 1)}>下一项</button>
          <label><input type="checkbox" checked={autoPlay} onChange={event => setAutoPlay(event.target.checked)} /> 自动轮播</label>
        </div>
      </header>

      <div className={styles.content}>
        <aside className={styles.catalog} aria-label="特效目录">
          {GROUPS.map(group => <section key={group}>
            <h2>{group}</h2>
            <div className={styles.itemGrid}>
              {ITEMS.map((candidate, candidateIndex) => candidate.group === group && (
                <button
                  type="button"
                  key={`${candidate.effect.kind}-${candidate.label}`}
                  title={candidate.description}
                  className={candidateIndex === index ? styles.active : undefined}
                  onClick={() => select(candidateIndex)}
                >
                  <span>{String(candidateIndex + 1).padStart(2, '0')}</span>{candidate.label}
                </button>
              ))}
            </div>
          </section>)}
        </aside>

        <section className={`${styles.stage} ${moonStyles.surface}`} data-sea-bottom={sea || undefined} aria-label={`${item.label}特效舞台`}>
          <div className={moonStyles.water} aria-hidden="true" />
          <div className={`${styles.seat} ${styles.topSeat}`}><span>对家</span><i /></div>
          <div className={`${styles.seat} ${styles.leftSeat}`}><span>上家</span><i /></div>
          <div className={`${styles.seat} ${styles.rightSeat}`}><span>下家</span><i /></div>
          <div className={`${styles.seat} ${styles.bottomSeat}`}><span>自己</span><i /></div>
          <div className={styles.wallTop}>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
          <div className={styles.wallBottom}>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
          <div className={styles.wallLeft}>{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
          <div className={styles.wallRight}>{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
          <div className={styles.centerMark}><strong>捉 鸡</strong><span>{sea ? '海底 · 余 3 张' : '牌墙余量 46'}</span></div>
          <div className={styles.hand} aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(rank => <TileFace key={rank} src={tileImage({ suit: 'tong', rank })} alt="" />)}
          </div>

          <GameEffectLayer
            key={effect.id}
            activeKong={effect.kind === 'gang_shang_pao' ? { id: -1, kind: 'gang', gangType: 'an', player: 1, card: tiao1 } : null}
            effect={effect.kind === 'gang_shang_pao' && paoReady !== effect.id ? undefined : effect}
            selfPlayerId={0}
            onComplete={complete}
          />

          <div className={styles.nowPlaying}>
            <span>{index + 1} / {ITEMS.length} · {item.group}</span>
            <strong>{item.label}</strong>
            <p>{item.description}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
