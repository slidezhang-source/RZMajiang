import TileFace from './TileFace';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CLICK_SUPPRESS_AFTER_DRAG_MS } from './dragDiscard';
import { startHandDrag } from './handDragGesture';
import { tileImage } from '../utils/tileMap';
import { cardEq, cardKey, cardName, type Card } from '@engine/types/card';
import type { BaoTingAction, DiscardAction } from '@engine/types/action';
import { recommendedDiscardIndex, type RecommendedHandAction } from './playerHandRecommendation';
import type { TingHint } from './tingHints';
import styles from './PlayerHand.module.css';

interface Props {
  exchange?: {selected: number[]; canToggle: (index:number)=>boolean; onToggle:(index:number)=>void};
  hand: Card[];
  decisionId?: number | null;
  promptRevision?: number;
  lastDrawnIndex: number | null;
  canDiscard: boolean;
  isBaoTing?: boolean;
  legalDiscards: DiscardAction[];
  recommendedAction: RecommendedHandAction | null;
  onDiscard: (action: DiscardAction) => void;
  interactionMode?: 'normal' | 'locked' | 'bao_ting';
  baoTingActions?: BaoTingAction[];
  onBaoTing?: (action: BaoTingAction) => void;
  bestKey?: string | null;
  tingHints?: ReadonlyMap<string, TingHint>;
  onHoverCard?: (card: Card | null) => void;
  animateDeal?: boolean;
  debugReplaceEnabled?: boolean;
  onDebugReplace?: (index: number) => void;
}

const useGestureLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const EMPTY_TING_HINTS = new Map<string, TingHint>();

export default function PlayerHand({
  hand,
  decisionId,
  promptRevision,
  exchange,
  lastDrawnIndex,
  canDiscard,
  isBaoTing = false,
  legalDiscards,
  recommendedAction,
  onDiscard,
  interactionMode = 'normal',
  baoTingActions = [],
  onBaoTing,
  bestKey,
  tingHints = EMPTY_TING_HINTS,
  onHoverCard,
  animateDeal = false,
  debugReplaceEnabled = false,
  onDebugReplace,
}: Props) {
  const markerId = useId().replace(/:/g, '');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const pointerType = useRef('');
  const handKey = hand.map(cardKey).join(',');
  const gesture = useRef<(() => void) | null>(null);
  const suppressUntil = useRef(0);
  const committed = useRef(false);
  const legalKey = [...legalDiscards, ...baoTingActions].map(action => cardKey(action.card)).join(',');
  useGestureLayoutEffect(() => {
    committed.current = false;
    return () => gesture.current?.();
  }, [decisionId, promptRevision, handKey, legalKey, interactionMode, canDiscard, isBaoTing, lastDrawnIndex, debugReplaceEnabled, exchange]);
  useEffect(() => {
    setSelectedIndex(null);
    onHoverCard?.(null);
  }, [promptRevision, handKey, lastDrawnIndex, interactionMode, canDiscard, isBaoTing, debugReplaceEnabled, onHoverCard]);
  const recommendedIndex = recommendedDiscardIndex(hand, lastDrawnIndex, recommendedAction);
  const markedKeys = new Set<string>();
  const bestIndex = isBaoTing ? lastDrawnIndex : hand.findIndex(card => cardKey(card) === bestKey);
  return (
    <div className={styles.handShell} onClickCapture={event => {
      if (performance.now() < suppressUntil.current || gesture.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    }} onContextMenu={event => { if (gesture.current) event.preventDefault(); }}>
      <div className={styles.hand} aria-disabled={interactionMode === 'locked' || undefined} data-card-zone="hand" data-chicken-group="hand">
        {hand.map((card, i) => {
          const discard = legalDiscards.find(action => cardEq(action.card, card));
          const baoTing = baoTingActions.find(action => cardEq(action.card, card));
          const isBaoTingCandidate = interactionMode === 'bao_ting' && Boolean(baoTing);
          const isLockedAfterBaoTing = isBaoTing && canDiscard && i !== lastDrawnIndex;
          const isEnabled = interactionMode === 'bao_ting'
            ? isBaoTingCandidate
            : interactionMode === 'normal' && canDiscard && !isLockedAfterBaoTing && Boolean(discard);
          const canPlay = exchange ? exchange.canToggle(i) : isEnabled && !debugReplaceEnabled;
          const isDimmed = interactionMode === 'locked'
            || (interactionMode === 'bao_ting' && !isBaoTingCandidate)
            || isLockedAfterBaoTing;
          const isRecommended = interactionMode === 'normal' && !isLockedAfterBaoTing && i === recommendedIndex;
          const key = cardKey(card);
          const tingHint = isEnabled
            ? tingHints.get(key) : undefined;
          const showMarker = Boolean(tingHint || isBaoTingCandidate) && !markedKeys.has(key);
          if (showMarker) markedKeys.add(key);
          const isBest = showMarker && Boolean(tingHint) && interactionMode === 'normal' && canDiscard
            && i === bestIndex && key === bestKey;
          const playAction = () => {
            // 出牌后清空关联牌悬停状态，避免鼠标仍停在原手牌上时牌桌高亮残留。
            if(exchange) { exchange.onToggle(i); return; }
            setSelectedIndex(null);
            onHoverCard?.(null);
            if (interactionMode === 'bao_ting' && baoTing) onBaoTing?.(baoTing);
            else if (discard) onDiscard(discard);
          };
          const enterCard = () => {
            if (!isLockedAfterBaoTing) onHoverCard?.(card);
          };
          const leaveCard = () => {
            onHoverCard?.(null);
          };
          return (
            <span
              key={`${card.suit}${card.rank}-${i}`}
              className={`${styles.tileWrap} ${i === lastDrawnIndex ? styles.gap : ''} ${exchange?.selected.includes(i) ? styles.exchangeSelected : ''} ${tingHint || isBaoTingCandidate ? styles.tingCandidate : ''}`}
              data-dealing-tile={animateDeal || undefined}
              onPointerDown={event => { if (!gesture.current && event.isPrimary) pointerType.current = event.pointerType; }}
              onPointerEnter={event => {
                if (!gesture.current && event.pointerType === 'mouse') {
                  setSelectedIndex(null);
                  enterCard();
                }
              }}
              onPointerLeave={event => { if (!gesture.current && event.pointerType === 'mouse') leaveCard(); }}
              onClick={event => {
                if (!canPlay) return;
                const touch = pointerType.current === 'touch' && event.detail > 0;
                if (!touch && event.target === event.currentTarget) return;
                if (touch && !exchange && selectedIndex !== i) {
                  setSelectedIndex(i);
                  enterCard();
                } else {
                  playAction();
                }
              }}
            >
              {debugReplaceEnabled && (
                <button
                  type="button"
                  className={styles.replaceButton}
                  onClick={event => { event.stopPropagation(); onDebugReplace?.(i); }}
                  aria-label={`替换${cardName(card)}`}
                ><span className={styles.replacePrefix}>替</span>换</button>
              )}
              <TileFace
                data-drag-enabled={canDiscard && canPlay && !exchange || undefined}
                onPointerDown={event => {
                  if (!event.currentTarget.dataset.dragEnabled || !event.isPrimary || event.button !== 0 || gesture.current || committed.current) return;
                  const zone = event.currentTarget.closest('[data-game-table]')?.querySelector<HTMLElement>('[data-discard-drop-zone]');
                  if (!zone) return;
                  pointerType.current = event.pointerType;
                  event.preventDefault();
                  gesture.current = startHandDrag(event.nativeEvent, event.currentTarget, zone, (dragged, submit) => {
                    gesture.current = null;
                    if (dragged) suppressUntil.current = performance.now() + CLICK_SUPPRESS_AFTER_DRAG_MS;
                    if (submit) {
                      committed.current = true;
                      playAction();
                    }
                  });
                }}
                src={tileImage(card)}
                alt={`${card.rank}${card.suit}`}
                className={[styles.tile, canPlay ? styles.enabled : styles.disabled, isDimmed ? styles.dimmed : '', isBest ? styles.bestTile : ''].filter(Boolean).join(' ')}
                data-recommended={isRecommended ? 'true' : undefined}
                data-ting-discard={tingHint || isBaoTingCandidate ? 'true' : undefined}
                data-bao-ting-candidate={isBaoTingCandidate ? 'true' : undefined}
                data-table-tile="true"
                data-card-key={key}
                data-touch-selected={selectedIndex === i || undefined}
                onFocus={enterCard}
                onBlur={leaveCard}
                onKeyDown={canPlay ? event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    playAction();
                  }
                } : undefined}
                aria-label={exchange ? `${cardName(card)} 第${i+1}张` : undefined}
                aria-pressed={exchange ? exchange.selected.includes(i) : undefined}
                aria-disabled={exchange ? !canPlay : undefined}
                role={canPlay || exchange ? 'button' : undefined}
                tabIndex={canPlay ? 0 : -1}
                draggable={false}
              />
              {showMarker && <span className={styles.tingMark} data-ting-marker="glow" data-best={isBest} aria-hidden="true">
                <svg viewBox="0 0 28 24" fill="none" focusable="false">
                  {isBest && <ellipse data-best-ring="true" cx="14" cy="12" rx="13" ry="11" stroke="var(--ting-gold-4)" strokeWidth="1.5" />}
                  <defs>
                    <linearGradient id={`${markerId}-ting-${i}`} x1="5" y1="4" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                      <stop stopColor="var(--mark-1)" />
                      <stop offset=".38" stopColor="var(--mark-2)" />
                      <stop offset=".7" stopColor="var(--mark-3)" />
                      <stop offset="1" stopColor="var(--mark-4)" />
                    </linearGradient>
                  </defs>
                  <path d="M4 5.5 14 9.5 24 5.5 14 21Z" fill={`url(#${markerId}-ting-${i})`} />
                  <path d="M4 5.5 14 13V21Z" fill="white" fillOpacity=".3" />
                  <path d="M24 5.5 14 13V21Z" fill="black" fillOpacity=".22" />
                  <path d="m4 5.5 10 4 10-4M14 13v7" stroke="white" strokeOpacity=".65" strokeWidth=".65" strokeLinejoin="round" />
                  <path d="m8 2 6 2.3L20 2" stroke="var(--mark-4)" strokeOpacity=".45" strokeWidth=".7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
