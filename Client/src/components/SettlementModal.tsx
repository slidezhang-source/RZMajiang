import TileFace from './TileFace';
import { ownScoreValue, settlementScoreSummary } from './settlementScoreSummary';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cardKey, cardName, type Card } from '@engine/types/card';
import type { PlayerId, SettlementPlayerCards, SettlementResult } from '@engine/types/game';
import { tileImage } from '../utils/tileMap';
import { buildPlayerMeldGroups } from './playerMeldGroups';
import GoldChickenTile from './GoldChickenTile';
import {
  buildChickenHighlightRules,
  chickenTileStatus,
  chickenDisplayStatus,
  type ChickenTileStatus,
  type ChickenTileZone,
  type SpecialChickenHighlight,
} from './chickenHighlightState';
import styles from './SettlementModal.module.css';
import shell from './dialogShell.module.css';
import { explainJiPayment, settlementPlayerNames } from './settlementExplanation';

const PATTERN_NAMES: Record<string, string> = {
  normal: '小牌', da_dui_zi: '大对子', dan_diao: '单吊', qing_yi_se: '清一色',
  qi_dui: '七对', long_qi_dui: '龙七对', tian_hu: '天胡',
  di_hu: '地胡', di_long: '地龙', shi_san_lan: '十三烂', bao_ting_hu: '报听胡', sha_bao_hu: '杀报胡',
};

const SPECIAL_NAMES: Record<string, string> = {
  qiang_gang: '抢杠胡', gang_shang_hua: '杠上花',
  gang_shang_pao: '杠上炮', tong_xing_zheng: '通行证',
};

const PLAYER_NAME = ['你', '玩家B', '玩家C', '玩家D'];

function signedScore(score: number): string {
  return `${score >= 0 ? '+' : ''}${score}`;
}

function paymentDescription(result: SettlementResult, playerId: PlayerId, names = PLAYER_NAME): string[] {
  const reason = result.flowerPigPlayers?.includes(playerId)
    ? [result.paymentType === 'liuju' ? `花猪：按天胡基础分 ${result.flowerPigPenalty ?? 0} 分赔付每名听牌玩家` : '花猪：按未听牌结算'] : [];
  return reason.concat(result.pairResults
    .filter(pair => pair.from === playerId || pair.to === playerId)
    .map(pair => pair.from === playerId
      ? `支付给${names[pair.to]} ${pair.amount}分`
      : `从${names[pair.from]}收取 ${pair.amount}分`));
}

interface OpponentScoreDetail {
  opponentId: PlayerId;
  pattern: number;
  ji: number;
  gang: number;
  total: number;
}

function pairResult(result: SettlementResult, playerId: PlayerId, opponentId: PlayerId) {
  return result.pairResults.find(pair => (
    (pair.from === playerId && pair.to === opponentId)
    || (pair.from === opponentId && pair.to === playerId)
  ));
}

function pairValue(
  result: SettlementResult,
  playerId: PlayerId,
  opponentId: PlayerId,
  kind: 'Ji' | 'Gang',
): [number, number] {
  const kindKey = kind === 'Ji' ? 'ji' : 'gang';
  return [ownScoreValue(result, playerId, opponentId, kindKey), ownScoreValue(result, opponentId, playerId, kindKey)];
}

function categoryDelta(
  selfValue: number,
  opponentValue: number,
  selfTing: boolean,
  opponentTing: boolean,
): number {
  if (selfTing && opponentTing) return selfValue - opponentValue;
  if (selfTing) return selfValue + opponentValue;
  if (opponentTing) return -(selfValue + opponentValue);
  return 0;
}

function patternDelta(
  result: SettlementResult,
  playerId: PlayerId,
  opponentId: PlayerId,
): number {
  const pairPay = pairResult(result, playerId, opponentId)?.breakdown.patternPay;
  if (result.paymentType === 'liuju') {
    if (result.tingStatus[playerId] === result.tingStatus[opponentId]) return 0;
    const amount = pairPay ?? 0;
    return result.tingStatus[playerId] ? amount : -amount;
  }

  const winners = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  let delta = 0;
  for (const winner of winners) {
    const patternScore = result.huDetails?.[winner]?.finalPatternScore
      ?? (winner === result.huPlayer ? result.finalPatternScore : 0);
    const opponentPays = result.paymentType === 'zimo' || result.dianPaoPlayer === opponentId;
    const playerPays = result.paymentType === 'zimo' || result.dianPaoPlayer === playerId;
    if (winner === playerId && opponentPays) delta += patternScore;
    if (winner === opponentId && playerPays) delta -= patternScore;
  }
  return delta;
}

export function buildOpponentScoreDetails(
  result: SettlementResult,
  playerId: PlayerId,
): OpponentScoreDetail[] {
  return (result.activePlayerIds ?? [0, 1, 2, 3] as PlayerId[])
    .filter(opponentId => opponentId !== playerId)
    .map(opponentId => {
      const [selfJi, opponentJi] = pairValue(result, playerId, opponentId, 'Ji');
      const [selfGang, opponentGang] = pairValue(result, playerId, opponentId, 'Gang');
      const pattern = patternDelta(result, playerId, opponentId);
      const ji = categoryDelta(
        selfJi,
        opponentJi,
        result.tingStatus[playerId],
        result.tingStatus[opponentId],
      );
      const gang = categoryDelta(
        selfGang,
        opponentGang,
        result.tingStatus[playerId],
        result.tingStatus[opponentId],
      );
      return { opponentId, pattern, ji, gang, total: pattern + ji + gang };
    });
}

function scoringJiDescription(result: SettlementResult, playerId: PlayerId): string {
  const player = result.playerCards[playerId];
  const rules = buildChickenHighlightRules(result);
  if (result.paymentType === 'liuju') return '流局不捉鸡，全部鸡牌无效';
  if (rules.burnedPlayerId === playerId) return '烧鸡，全部鸡牌无效';
  const cards = [
    ...player.hand.map(card => ({ card, zone: 'hand' as const, isChongFengJi: false })),
    ...player.pengArea.map(card => ({ card, zone: 'meld' as const, isChongFengJi: false })),
    ...player.gangArea.flatMap(gang => gang.cards.map(card => ({ card, zone: 'meld' as const, isChongFengJi: false }))),
    ...player.revealedJi.map(entry => ({ ...entry, zone: 'revealed' as const })),
  ].map(entry => ({
    ...entry,
    status: chickenTileStatus(rules, playerId, entry.zone, entry.card),
  })).filter((entry): entry is typeof entry & { status: ChickenTileStatus } => entry.status !== null);
  if (cards.length === 0) return '无计分鸡牌';

  const groups = new Map<string, { count: number; chongFeng: number; status: ChickenTileStatus }>();
  for (const entry of cards) {
    const name = `${entry.status}:${cardName(entry.card)}`;
    const group = groups.get(name) ?? { count: 0, chongFeng: 0, status: entry.status };
    group.count += 1;
    if (entry.isChongFengJi) group.chongFeng += 1;
    groups.set(name, group);
  }
  return [...groups.entries()].map(([key, group]) => (
    `${group.status === 'reverse' ? '反赔：' : group.status === 'gold' ? '金鸡：' : group.status === 'fan' ? '翻牌鸡：' : '常鸡：'}${key.split(':')[1]}×${group.count}${group.chongFeng ? `（含冲锋${group.chongFeng}张）` : ''}`
  )).join('、');
}

interface Props {
  result: SettlementResult;
  selfPlayerId?: PlayerId;
  specialChicken?: SpecialChickenHighlight | null;
  onNewGame: () => void;
  onViewTable: () => void;
}

function SmallTile({
  card,
  description,
  className,
  tooltip,
  jiStatus = null,
  isChongFengJi = false,
}: {
  card: Card;
  description: string;
  className: string;
  tooltip?: string;
  jiStatus?: ChickenTileStatus | null;
  isChongFengJi?: boolean;
}) {
  const jiLabel = jiStatus === 'special' ? (isChongFengJi ? '冲锋鸡' : '责任鸡')
    : jiStatus === 'reverse' ? '反赔鸡'
      : jiStatus === 'gold' ? (isChongFengJi ? '冲锋金鸡' : '金鸡')
        : jiStatus === 'fan' ? '翻牌鸡'
          : jiStatus === 'chang' ? '常鸡' : '';
  const alt = `${description}：${cardName(card)}`;
  const title = `${tooltip ?? cardName(card)}${jiLabel ? `（${jiLabel}）` : ''}`;
  const tileClass = `${styles.tile} ${className}`;
  if (jiStatus === 'gold') {
    return (
      <GoldChickenTile
        card={card}
        alt={alt}
        title={title}
        className={tileClass}
        jiStatus={jiStatus}
        isChongFengJi={isChongFengJi}
        settlement
      />
    );
  }
  if (!jiStatus) {
    return <TileFace className={tileClass} src={tileImage(card)} alt={alt} title={title} draggable={false} />;
  }
  return (
    <span
      className={tileClass}
      title={title}
      data-ji="true"
      data-ji-status={jiStatus}
      data-chong-feng-ji={isChongFengJi || undefined}
    >
      <TileFace src={tileImage(card)} alt={alt} draggable={false} />
      {jiStatus === 'special' && <b className={styles.seal} aria-hidden="true">{isChongFengJi ? '冲' : '责'}</b>}
    </span>
  );
}

function PlayerSettlementRow({
  player,
  result,
  specialChicken,
  onOpenScoreDetails,
  playerNames,
}: {
  player: SettlementPlayerCards;
  result: SettlementResult;
  specialChicken: SpecialChickenHighlight | null;
  onOpenScoreDetails: (playerId: PlayerId, trigger: HTMLButtonElement) => void;
  playerNames: string[];
}) {
  const meldGroups = buildPlayerMeldGroups(player.pengArea, player.gangArea);
  const chickenRules = buildChickenHighlightRules(result);
  const jiStatus = (card: Card, zone: ChickenTileZone) => (
    chickenTileStatus(chickenRules, player.id, zone, card)
  );
  const score = result.scoreBreakdowns[player.id];
  const specialMeldGroupIndex = specialChicken?.zone === 'meld' && specialChicken.playerId === player.id
    ? meldGroups.findIndex(group => cardKey(group.cards[0]) === cardKey(specialChicken.card))
    : -1;
  const specialHandIndex = specialChicken?.zone === 'hand' && specialChicken.playerId === player.id
    ? player.hand.findIndex(card => cardKey(card) === cardKey(specialChicken.card))
    : -1;
  const specialRevealedCard = specialChicken?.zone === 'revealed' && specialChicken.playerId === player.id
    ? cardKey(specialChicken.card) : null;
  const alreadyMarkedCharge = specialChicken?.kind === 'chong_feng_ji' && player.revealedJi.some(
    entry => entry.isChongFengJi && cardKey(entry.card) === specialRevealedCard,
  );
  const specialRevealedIndex = specialRevealedCard && !alreadyMarkedCharge
    ? player.revealedJi.findIndex(entry => cardKey(entry.card) === specialRevealedCard) : -1;
  const huPlayers = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  const isWinner = huPlayers.includes(player.id);
  const winnerDetail = result.huDetails?.[player.id];
  const winnerPatterns = winnerDetail?.patterns ?? result.patterns;
  const winnerSpecialHu = winnerDetail?.specialHu ?? result.specialHu;
  const winnerIsSuGuaDou = winnerDetail?.isSuGuaDou ?? result.isSuGuaDou;
  const isDianPao = result.dianPaoPlayer === player.id;
  const status = result.flowerPigPlayers?.includes(player.id) ? '花猪 · 未听'
    : isWinner ? (result.paymentType === 'zimo' ? '自摸' : '胡牌')
      : result.tingStatus[player.id] ? '听牌' : '未听';
  const winnerTags = isWinner ? [
    ...winnerPatterns.map(pattern => ({ key: pattern, label: PATTERN_NAMES[pattern] ?? pattern, tone: 'pattern' as const })),
    ...winnerSpecialHu.map(special => ({ key: special, label: SPECIAL_NAMES[special] ?? special, tone: 'special' as const })),
    ...(result.seaBottomMultiplier
      ? [{ key: 'sea-bottom', label: '海底捞月', tone: 'special' as const }] : []),
    ...(winnerIsSuGuaDou ? [{ key: 'su-gua-dou', label: '素瓜豆', tone: 'special' as const }] : []),
  ] : [];

  return (
    <article
      className={`${styles.playerRow} ${isWinner ? styles.winnerRow : ''} ${isDianPao ? styles.dianPaoRow : ''}`}
      aria-label={`${playerNames[player.id]}结算牌面`}
      data-winner={isWinner || undefined}
      data-dian-pao={isDianPao || undefined}
    >
      <div className={styles.playerIdentity}>
        <strong className={styles.playerName}>{playerNames[player.id]}</strong>
        <div className={styles.statuses}>
          <span
            className={`${styles.statusBadge} ${isWinner ? styles.winBadge : result.tingStatus[player.id] ? styles.tingBadge : styles.notTingBadge}`}
            data-status={isWinner ? 'win' : result.tingStatus[player.id] ? 'ting' : 'not-ting'}
          >
            {status}
          </span>
          {winnerTags.map(tag => (
            <span
              key={tag.key}
              className={`${styles.statusBadge} ${tag.tone === 'pattern' ? styles.patternBadge : styles.specialBadge}`}
            >
              {tag.label}
            </span>
          ))}
          {isDianPao && <span className={`${styles.statusBadge} ${styles.dianPaoBadge}`}>点炮</span>}
        </div>
      </div>

      <div className={styles.playerBody}>
        <div className={styles.cardZones}>
          {player.hand.length > 0 && (
            <div className={styles.handTiles} data-card-zone="hand">
              {player.hand.map((card, index) => (
                <SmallTile
                  key={index}
                  card={card}
                  description={`${playerNames[player.id]}手牌`}
                  className={styles.handTile}
                  jiStatus={chickenDisplayStatus(jiStatus(card, 'hand'), index === specialHandIndex)}
                />
              ))}
            </div>
          )}

          {meldGroups.length > 0 && (
            <div className={styles.meldGroups} data-card-zone="meld">
              {meldGroups.map((group, groupIndex) => {
                const actionName = group.kind === 'peng' ? '碰'
                  : group.gangType === 'an' ? '暗杠' : group.gangType === 'bu' ? '补杠' : '明杠';
                const hoverDescription = group.kind === 'gang' && group.gangType === 'ming'
                  ? `${actionName}，来源：${group.fromPlayer === undefined ? '未知' : playerNames[group.fromPlayer]}`
                  : actionName;
                return (
                  <div key={`${group.kind}-${groupIndex}`} className={styles.handTiles} aria-label={hoverDescription}>
                    {group.cards.map((card, cardIndex) => (
                      <SmallTile
                        key={cardIndex}
                        card={card}
                        description={`${playerNames[player.id]}${actionName}`}
                        className={styles.handTile}
                        tooltip={`${hoverDescription} · ${cardName(card)}`}
                        jiStatus={chickenDisplayStatus(jiStatus(card, 'meld'), groupIndex === specialMeldGroupIndex && cardIndex === 0)}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {player.revealedJi.length > 0 && (
            <div className={`${styles.handTiles} ${styles.revealedZone}`} data-card-zone="revealed">
              <span className={styles.zoneName}>明牌鸡</span>
              {player.revealedJi.map(({ card, isChongFengJi }, index) => (
                <SmallTile
                  key={index}
                  card={card}
                  description={`${playerNames[player.id]}打出的明牌鸡`}
                  className={styles.handTile}
                  jiStatus={chickenDisplayStatus(jiStatus(card, 'revealed'), isChongFengJi || index === specialRevealedIndex)}
                  isChongFengJi={isChongFengJi || (index === specialRevealedIndex && specialChicken?.kind === 'chong_feng_ji')}
                />
              ))}
            </div>
          )}
        </div>

        <div className={styles.scoreBreakdown}>
          {(['pattern', 'ji', 'gang'] as const).map((kind, index) => {
            const summary = settlementScoreSummary(result, player.id, kind);
            if (summary.uniform === 0) return null;
            const title = ['牌', '鸡', '杠'][index];
            const values = summary.uniform !== undefined ? [signedScore(summary.uniform)]
              : summary.entries.map(entry => `${playerNames[entry.playerId]}:${signedScore(entry.value)}`);
            return (
              <span key={kind} className={styles.ownScoreSummary}
                aria-label={`${playerNames[player.id]}${title}单家收取或反赔 ${values.join(' ')}`}>
                <b>{title}</b>{values.map(value => <small key={value}>{value}</small>)}
              </span>
            );
          })}
        </div>
      </div>
      <div className={styles.scoreEnd}>
        <strong
          className={`${styles.totalScore} ${score.total < 0 ? styles.negative : ''}`}
          aria-label={`${playerNames[player.id]}获得分数 ${signedScore(score.total)}`}
        >
          {signedScore(score.total)}
        </strong>
        <button className={styles.detailsButton} type="button" onClick={event => onOpenScoreDetails(player.id, event.currentTarget)}>
          明细
        </button>
      </div>
    </article>
  );
}

export function ScoreDetailsDialog({
  playerId,
  result,
  onClose,
  selfPlayerId = 0,
}: {
  playerId: PlayerId;
  result: SettlementResult;
  onClose: () => void;
  selfPlayerId?: PlayerId;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const score = result.scoreBreakdowns[playerId];
  const playerNames = settlementPlayerNames(selfPlayerId);
  const payments = paymentDescription(result, playerId, playerNames);
  const opponentDetails = buildOpponentScoreDetails(result, playerId);
  const playerName = playerNames[playerId];

  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Tab' && !dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        closeButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const trapFocus = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return;
    const focusable = [...(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ) ?? [])].filter(element => !element.hasAttribute('disabled'));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={`${shell.theme} ${styles.detailsOverlay}`} onClick={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={dialogRef}
        className={`${shell.surface} ${styles.detailsDialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="score-details-title"
        onKeyDown={trapFocus}
      >
        <header>
          <div>
            <small>本局计分</small>
            <h2 id="score-details-title">{playerName}的计分明细</h2>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="关闭计分明细" autoFocus>×</button>
        </header>
        <div className={styles.scoreDetails}>
          <div><span>牌型实际净收付</span><strong>{signedScore(score.pattern)}</strong></div>
          <div><span>鸡实际净收付</span><strong>{signedScore(score.ji)}</strong></div>
          <div className={styles.jiCards}><span>鸡牌明细 · 本人牌值 {result.jiScores[playerId]}</span><small>{scoringJiDescription(result, playerId)}</small></div>
          {opponentDetails.some(detail => detail.ji !== 0) && <div className={styles.jiExplanation} aria-label="逐家鸡分计算">
            <strong>鸡分为什么这样算</strong>
            {opponentDetails.filter(detail => detail.ji !== 0).map(detail => {
              const [selfValue, opponentValue] = pairValue(result, playerId, detail.opponentId, 'Ji');
              return <article key={detail.opponentId}>
                <header><b>与{playerNames[detail.opponentId]}结算</b><strong>{signedScore(detail.ji)} 分</strong></header>
                <p>{playerName}：{scoringJiDescription(result, playerId)} · 本组牌值 {selfValue}</p>
                <p>{playerNames[detail.opponentId]}：{scoringJiDescription(result, detail.opponentId)} · 本组牌值 {opponentValue}</p>
                {(selfValue !== result.jiScores[playerId] || opponentValue !== result.jiScores[detail.opponentId]) &&
                  <p>本组牌值已包含责任鸡调整。</p>}
                <p className={styles.jiFormula}>{explainJiPayment({
                  selfName: playerName,
                  opponentName: playerNames[detail.opponentId],
                  selfValue,
                  opponentValue,
                  selfTing: result.tingStatus[playerId],
                  opponentTing: result.tingStatus[detail.opponentId],
                  isDraw: result.paymentType === 'liuju',
                })}</p>
              </article>;
            })}
          </div>}
          <div><span>杠实际净收付</span><strong>{signedScore(score.gang)}</strong></div>
          <div className={styles.rawScore}><span>本人杠牌值</span><small>{result.gangScores[playerId]}</small></div>
          <div className={styles.opponentDetails}>
            <span>逐家拆分</span>
            <div className={styles.detailTable}>
              <div className={styles.detailTableHeader}><b>对家</b><b>牌</b><b>鸡</b><b>杠</b><b>小计</b></div>
              {opponentDetails.map(detail => (
                <div key={detail.opponentId}>
                  <b>{playerNames[detail.opponentId]}</b>
                  <span>{signedScore(detail.pattern)}</span>
                  <span>{signedScore(detail.ji)}</span>
                  <span>{signedScore(detail.gang)}</span>
                  <strong>{signedScore(detail.total)}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.paymentList}>
            <span>最终转账</span>
            {payments.length > 0
              ? payments.map(payment => <small key={payment}>{payment}</small>)
              : <small>本局无逐家支付</small>}
          </div>
          <div className={styles.detailTotal}><span>合计</span><strong>{signedScore(score.total)}</strong></div>
        </div>
      </section>
    </div>
  );
}

export default function SettlementModal({ result, selfPlayerId = 0, specialChicken = null, onNewGame, onViewTable }: Props) {
  const playerNames = settlementPlayerNames(selfPlayerId);
  const [scoreDetailsPlayer, setScoreDetailsPlayer] = useState<PlayerId | null>(null);
  const scoreDetailsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const huPlayers = result.huPlayers ?? (result.huPlayer === null ? [] : [result.huPlayer]);
  const fanPaiJiCards = result.fanPaiJiCards ?? (result.fanPaiJi ? [result.fanPaiJi] : []);
  const chickenRules = buildChickenHighlightRules(result);
  const openScoreDetails = (playerId: PlayerId, trigger: HTMLButtonElement) => {
    scoreDetailsTriggerRef.current = trigger;
    setScoreDetailsPlayer(playerId);
  };
  const closeScoreDetails = useCallback(() => {
    setScoreDetailsPlayer(null);
    window.requestAnimationFrame(() => scoreDetailsTriggerRef.current?.focus());
  }, []);
  useEffect(() => {
    if (scoreDetailsPlayer !== null) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onViewTable(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scoreDetailsPlayer, onViewTable]);
  return (
    <div className={`${shell.theme} ${styles.overlay}`} data-entrance="deferred-settlement" onClick={event => {
      if (event.target === event.currentTarget) onViewTable();
    }}>
      <div className={`${shell.surface} ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="settlement-title"
        aria-hidden={scoreDetailsPlayer !== null || undefined}>
        <header className={`${shell.header} ${styles.modalHeader}`}>
          <div className={styles.headingGroup}>
            <h2 id="settlement-title" className={shell.title}>{huPlayers.length > 1 ? '一炮多响' : result.huPlayer !== null ? '胡牌结算' : '流局结算'}</h2>
          </div>
          {fanPaiJiCards.length > 0 && (
            <div className={styles.jiReveal} aria-label={`翻牌鸡：${fanPaiJiCards.map(cardName).join('、')}`}>
              {result.flippedCard && (
                <>
                  <span>翻出</span>
                  <SmallTile card={result.flippedCard} description="翻出的牌" className={styles.jiTile} />
                  <span className={styles.arrow}>→</span>
                </>
              )}
              <strong>翻牌鸡</strong>
              <div className={styles.jiTiles}>
                {fanPaiJiCards.map((card, index) => (
                  <SmallTile
                    key={`${cardKey(card)}-${index}`}
                    card={card}
                    description="翻牌鸡"
                    className={styles.jiTile}
                    jiStatus={chickenRules.enabled ? (chickenRules.goldKeys.has(cardKey(card)) ? 'gold' : 'fan') : null}
                  />
                ))}
              </div>
            </div>
          )}
        </header>

        <section className={styles.playerList} aria-label="玩家结算牌面" tabIndex={0}>
          {(result.activePlayerIds ?? [0, 1, 2, 3] as PlayerId[]).map(id => (
            <PlayerSettlementRow
              key={id}
              player={result.playerCards[id]}
              result={result}
              specialChicken={specialChicken}
              onOpenScoreDetails={openScoreDetails}
              playerNames={playerNames}
            />
          ))}
        </section>
        <footer className={styles.footer}>
          <button type="button" className={`${styles.btn} ${styles.secondaryBtn}`} onClick={onViewTable}>查看牌桌</button>
          <button type="button" className={styles.btn} onClick={onNewGame}>再来一局</button>
        </footer>
      </div>
      {scoreDetailsPlayer !== null && (
        <ScoreDetailsDialog
          playerId={scoreDetailsPlayer}
          result={result}
          selfPlayerId={selfPlayerId}
          onClose={closeScoreDetails}
        />
      )}
    </div>
  );
}
