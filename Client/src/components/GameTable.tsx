import moonStyles from './MoonEffect.module.css';
import { seaBottomActive } from '@engine/config/game';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import { decideWithLocalAlgorithm } from '../agent/localAlgorithmDecision';
import { INITIAL_AI_HINT, type AIHintState } from '../agent/agentHint';
import { EMPTY_LOCAL_SCORE_LEDGER } from '../state/localScoreLedger';
import type { DecisionSnapshot } from '@engine/types/snapshot';
import TableTool from './TableTool';
import TableBottomTools from './TableBottomTools';
import TableSettingsDialog from './TableSettingsDialog';
import {TableSeats} from './TableSeats';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useGameEngine } from '../hooks/useGameEngine';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { useTableVoice } from '../hooks/useTableVoice';
import type { BaoTingAction, DiscardAction } from '@engine/types/action';
import { publicTileDanger } from '../../../Agent/algorithm/guizhou-v3';
import { rankDiscardTingCandidates } from './discardTingValue';
import { cardsToCountMap, cardKey, cardName, type Card } from '@engine/types/card';
import type { PlayerId } from '@engine/types/game';
import { DEFAULT_AGENT_STRATEGY } from '@engine/agent/types';
import type { PlayerView } from '../state/gameReducer';
import PlayerHand from './PlayerHand';
import ExchangePanel from './ExchangePanel';
import { ExchangeAnimation, ExchangeHand } from './ExchangeAnimation';
import PlayerMeldArea from './PlayerMeldArea';
import OpponentArea from './OpponentArea';
import DiscardPool from './DiscardPool';
import TurnIndicator from './TurnIndicator';
import ActionBar from './ActionBar';
import SettlementModal from './SettlementModal';
import LogPanel from './LogPanel';
import SnapshotPanel from './SnapshotPanel';
import DebugTilePicker from './DebugTilePicker';
import AIDecisionDock from './AIDecisionDock';
import { PendingDiscardList, usePendingDiscards } from './PendingDiscardTile';
import { hiddenDiscardIndexes } from './discardHandoff';
import GameEffectLayer from './GameEffectLayer';
import ChickenTableHighlights from './ChickenTableHighlights';
import GameStartPanel from './GameStartPanel';
import RulesGuidePanel from './RulesGuidePanel';
import OnlineLobbyPanel from './OnlineLobbyPanel';
import TingStatusHint from './TingStatusHint';
import ScoreLedgerModal from './ScoreLedgerModal';
import ExitGameDialog from './ExitGameDialog';
import { getCurrentTingHint, getDiscardTingHints, tingDiscardRecords } from './tingHints';
import { chickenHighlightMode, shouldShowSettlement } from './settlementVisibility';
import { buildChickenHighlightRules } from './chickenHighlightState';
import { DEFAULT_CHICKEN_RULES } from '@engine/config/chicken';
import { DEFAULT_SCORING_RULES } from '@engine/config/scoring';
import type { BaoTingDecision } from '../state/interaction';
import styles from './GameTable.module.css';

type TablePopup = 'snapshot' | 'log' | 'settings' | 'tools' | 'ting' | 'debug' | 'settlement' | 'score' | 'exit' | 'guide';

export default function GameTable() {
  const supportsOnlineMode = window.location.protocol !== 'mahjong:';
  const [gameMode, setGameMode] = useState<'local' | 'online'>('local');
  const [tileSize, setTileSize] = useState<'standard' | 'large'>(() => {
    try { return window.localStorage.getItem('rz-mahjong-tile-size') === 'standard' ? 'standard' : 'large'; }
    catch { return 'large'; }
  });
  useEffect(() => {
    try { window.localStorage.setItem('rz-mahjong-tile-size', tileSize); } catch { /* 存储不可用时本次选择仍然有效。 */ }
  }, [tileSize]);
  const local = useGameEngine();
  const online = useOnlineGame(gameMode === 'online');
  const isOnline = gameMode === 'online';
  const {
    state,
    performAction,
    getDebugWallCards,
    debugSwapCard,
    aiDecisionConfig,
    playerDecisionConfigs,
    setPlayerDecisionConfig,
    trusteeshipThinking,
    aiActionIntervalMs,
    setAIActionIntervalMs,
    noShuffleEnabled,
    setNoShuffleEnabled,
    scoringRules,
    chickenRules,
    roundRuleProfile,
    clearScoreLedger,
    dismissGameEffect,
    startNewGame,
    rematchLocalGame,
    returnToStart,
  } = local;
  const activeState = isOnline ? online.state : state;
  useTableVoice(activeState.logEntries, gameMode);
  const room = online.lobby.room;
  const roomScoring = room?.scoringRules && room.chickenRules ? {
    scoringRules: room.scoringRules,
    chickenRules: room.chickenRules,
  } : undefined;
  const seat = room?.seats[online.state.selfPlayerId];
  const trusteeshipEnabled = isOnline ? Boolean(seat?.trusteeship) : local.trusteeshipEnabled;
  const setTrusteeshipEnabled = isOnline ? online.setTrusteeship : local.setTrusteeshipEnabled;
  const scoreLedger = isOnline ? room?.scoreLedger ?? EMPTY_LOCAL_SCORE_LEDGER : local.scoreLedger;
  const [onlineHint, setOnlineHint] = useState<{snapshot: DecisionSnapshot; hint: AIHintState} | null>(null);
  const snapshot = online.state.snapshots.at(-1);
  const canHint = snapshot && snapshot.decisionId === online.state.decisionId && online.state.waitingForHuman;
  const aiHint = isOnline
    ? (canHint && onlineHint?.snapshot === snapshot && !trusteeshipEnabled ? onlineHint.hint : INITIAL_AI_HINT)
    : local.aiHint;
  const requestAIHint = isOnline ? () => {
    if (!canHint || !room || !seat) return;
    const config = resolveAgentStrategyConfig({profile: seat.strategy, decisionMode: 'algorithm'});
    try {
      const result = decideWithLocalAlgorithm(snapshot, config, room.roomId);
      setOnlineHint({snapshot, hint: {...INITIAL_AI_HINT, status: 'ready', decisionId: snapshot.decisionId,
        action: result.action, rationale: result.response?.rationale ?? '', source: result.source}});
    } catch (error) {
      setOnlineHint({snapshot, hint: {...INITIAL_AI_HINT, status: 'error', decisionId: snapshot.decisionId,
        rationale: error instanceof Error ? error.message : '无法计算当前建议'}});
    }
  } : local.requestAIHint;
  const activePerformAction = isOnline ? online.performAction : performAction;
  const activeDismissGameEffect = isOnline ? online.dismissGameEffect : dismissGameEffect;

  const [hoveredHandCard, setHoveredHandCard] = useState<Card | null>(null);
  const [openPopup, setOpenPopup] = useState<TablePopup | null>(null);
  const [guideTrigger, setGuideTrigger] = useState<HTMLButtonElement | null>(null);
  const togglePopup = (popup: TablePopup) => setOpenPopup(current => current === popup ? null : popup);
  const closePopup = useCallback(() => setOpenPopup(null), []);
  const isPopover = openPopup === 'snapshot' || openPopup === 'log' || openPopup === 'ting' || openPopup === 'tools' || openPopup === 'guide';
  const [debugSwapEnabled, setDebugSwapEnabled] = useState(false);
  const [debugReplaceIndex, setDebugReplaceIndex] = useState<number | null>(null);
  const [debugWallCards, setDebugWallCards] = useState<Card[]>([]);
  const [debugSwapError, setDebugSwapError] = useState<string | null>(null);
  const hasSettlement = Boolean(activeState.settlement);
  const settlementReady = shouldShowSettlement(hasSettlement, true, activeState.gameEffects);
  const chickenHighlightRules = useMemo(() => {
    const result = activeState.settlement;
    // 对局进行中不在牌桌上标记鸡牌，避免持续光晕干扰操作。
    // 结算完成后，结算面板和“查看牌桌”仍使用完整的鸡牌高亮。
    if (!result) return null;
    const fanPaiJiCards = result?.fanPaiJiCards ?? (result?.fanPaiJi ? [result.fanPaiJi] : []);
    if (!result?.flippedCard || result.huPlayer === null || fanPaiJiCards.length === 0) return null;
    return buildChickenHighlightRules(result, activeState.specialChicken);
  }, [activeState.settlement, activeState.specialChicken]);
  const highlightMode = activeState.settlement
    ? chickenHighlightMode(Boolean(chickenHighlightRules), activeState.gameEffects)
    : chickenHighlightRules ? 'persistent' : null;

  useEffect(() => {
    setOpenPopup(current => {
      if (current === 'guide') return current;
      return settlementReady ? 'settlement' : current === 'settlement' ? null : current;
    });
  }, [settlementReady]);

  useEffect(() => {
    if (openPopup === 'guide' || (!isPopover && openPopup !== 'debug')) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenPopup(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPopover, openPopup]);

  const selfPlayerId = activeState.selfPlayerId;
  const selfPlayer = getPlayerView(activeState.players, selfPlayerId);
  const [baoTingChoice, setBaoTingChoice] = useState<{
    promptRevision: number;
    value: BaoTingDecision;
  }>({ promptRevision: -1, value: 'offered' });
  const baoTingActions = activeState.availableActions.filter(
    (action): action is BaoTingAction => action.type === 'bao_ting',
  );
  const hasBaoTingOffer = activeState.waitingForHuman
    && activeState.promptMode === 'discard'
    && baoTingActions.length > 0;
  const hasHuBeforeBaoTing = hasBaoTingOffer
    && activeState.availableActions.some(action => action.type === 'hu');
  const baoTingDecision = baoTingChoice.promptRevision === activeState.promptRevision
    ? baoTingChoice.value
    : hasHuBeforeBaoTing ? 'hu_offered' : 'offered';
  const robOffer = activeState.availableActions.find(a => a.type === 'hu' && 'robbingKong' in a && a.robbingKong);
  const forcedWin = activeState.availableActions.length === 1 && activeState.availableActions[0].type === 'hu';
  const seaActive = activeState.phase === 'playing' && seaBottomActive(activeState.gameRules, activeState.wallRemaining);
  const handInteractionMode = forcedWin ? 'locked' : hasBaoTingOffer
    ? baoTingDecision === 'selecting'
      ? 'bao_ting'
      : baoTingDecision === 'offered' || baoTingDecision === 'hu_offered'
        ? 'locked'
        : 'normal'
    : 'normal';
  const canDiscard = !forcedWin && !trusteeshipEnabled
    && !activeState.exchange && !activeState.exchangeAnimation
    && activeState.waitingForHuman
    && activeState.promptMode === 'discard'
    && (!hasBaoTingOffer || baoTingDecision === 'declined');
  const turnPrompt = activeState.waitingForHuman && !activeState.exchange && !activeState.exchangeAnimation
    && !trusteeshipEnabled
    ? robOffer && 'card' in robOffer ? `抢杠胡 · ${cardName(robOffer.card)}${forcedWin ? ' · 海底必胡' : ''}`
      : forcedWin ? '海底必胡，请选择胡' : activeState.promptMode === 'response' ? '轮到你响应'
      : canDiscard ? '轮到你出牌'
      : hasBaoTingOffer ? baoTingDecision === 'hu_offered' ? '请选择胡或过'
        : baoTingDecision === 'selecting' ? '请选择亮起的牌完成报听' : '请选择报听或过'
      : undefined
    : undefined;
  const { visible, claimedIds, complete } = usePendingDiscards({
    logEntries: activeState.logEntries,
    pendingDiscard: activeState.pendingDiscard,
    players: activeState.players,
    restoredThroughLogId: activeState.restoredThroughLogId,
  });
  const hiddenIndexes = (player: PlayerView) =>
    hiddenDiscardIndexes(visible, player.id, player.discards, activeState.pendingDiscard, claimedIds);
  const latestDiscard = useMemo(() => {
    const latest = [...activeState.logEntries].reverse().find(entry => entry.action === 'discard');
    return latest && !claimedIds.has(latest.id) ? latest : null;
  }, [activeState.logEntries, claimedIds]);
  const canDebugSwap = !forcedWin && !isOnline
    && !trusteeshipEnabled
    && activeState.phase === 'playing'
    && activeState.waitingForHuman
    && activeState.promptMode === 'discard'
    && !activeState.exchange
    && !activeState.exchangeAnimation
    && !activeState.settlement;

  useEffect(() => {
    if (canDebugSwap) return;
    setDebugSwapEnabled(false);
    setDebugReplaceIndex(null);
    setDebugSwapError(null);
    setOpenPopup(current => current === 'debug' ? null : current);
  }, [canDebugSwap]);
  const legalDiscards = activeState.availableActions.filter(
    (action): action is DiscardAction => action.type === 'discard'
  );
  const selfMeldCount = Math.floor(selfPlayer.pengCards.length / 3) + selfPlayer.gangEntries.length;
  const visibleCards = useMemo(() => [
    ...(selfPlayer.hand ?? []),
    ...activeState.players.flatMap(player => [
      ...player.discards,
      ...player.pengCards,
      ...player.gangEntries.flatMap(entry => entry.cards),
    ]),
  ], [activeState.players, selfPlayer.hand]);
  const scoreContext = useMemo(() => {
    const records = activeState.publicDiscardRecords ?? tingDiscardRecords(activeState.logEntries);
    return {
      playerId: selfPlayerId,
      pengCards: selfPlayer.pengCards,
      gangEntries: selfPlayer.gangEntries,
      discardRecords: records,
      discardHistory: records.filter(record => record.playerId === selfPlayerId).map(record => record.card),
      gameRules: activeState.gameRules,
      scoringRules: isOnline ? DEFAULT_SCORING_RULES : scoringRules,
      chickenRules: isOnline ? DEFAULT_CHICKEN_RULES : chickenRules,
      isBaoTing: selfPlayer.isBaoTing,
      shiSanLanWait: selfPlayer.shiSanLanWait,
    };
  }, [activeState.gameRules, activeState.logEntries, activeState.publicDiscardRecords, selfPlayerId, selfPlayer.pengCards, selfPlayer.gangEntries, selfPlayer.isBaoTing, scoringRules, selfPlayer.shiSanLanWait, chickenRules, isOnline]);
  const canShowDiscardTingHints = canDiscard || handInteractionMode === 'bao_ting';
  const discardTingHints = useMemo(
    () => canShowDiscardTingHints && selfPlayer.hand
      ? getDiscardTingHints(selfPlayer.hand, selfMeldCount, visibleCards, {
        ...scoreContext, previewBaoTing: handInteractionMode === 'bao_ting',
      })
      : new Map(),
    [canShowDiscardTingHints, selfPlayer.hand, selfMeldCount, visibleCards, scoreContext, handInteractionMode],
  );
  const bestKey = useMemo(() => {
    if (!canDiscard || !discardTingHints.size) return null;
    // Moving the candidate from our hand to our river preserves visible counts.
    const visible = cardsToCountMap(visibleCards);
    const opponents = activeState.players.filter(p => p.id !== selfPlayerId).map(p => ({
      isBaoTing: Boolean(p.isBaoTing),
      meldCount: p.pengCards.length / 3 + p.gangEntries.length,
      discards: activeState.publicDiscardRecords?.filter(r => r.playerId === p.id).map(r => r.card) ?? p.discards,
    }));
    const legalKeys = new Set(activeState.availableActions.flatMap(a => a.type === 'discard' ? [cardKey(a.card)] : []));
    const candidates = new Map([...discardTingHints].filter(([key]) => legalKeys.has(key)));
    return rankDiscardTingCandidates(candidates, card => publicTileDanger(visible, opponents, activeState.wallRemaining, card)).bestKey;
  }, [canDiscard, discardTingHints, visibleCards, activeState.players, selfPlayerId, activeState.publicDiscardRecords,
    activeState.availableActions, activeState.wallRemaining]);
  const hoveredTingHint = hoveredHandCard && handInteractionMode !== 'locked'
    ? discardTingHints.get(cardKey(hoveredHandCard)) : undefined;
  const currentTingHint = useMemo(
    () => activeState.phase === 'playing' && selfPlayer.hand
      ? getCurrentTingHint(selfPlayer.hand, selfMeldCount, visibleCards, activeState.lastDrawnIndex, scoreContext)
      : null,
    [activeState.lastDrawnIndex, activeState.phase, selfPlayer.hand, selfMeldCount, visibleCards, scoreContext],
  );
  useEffect(() => {
    if (!currentTingHint) setOpenPopup(current => current === 'ting' ? null : current);
  }, [currentTingHint]);
  const cumulativeSelfScore = useMemo(
    () => scoreLedger.games.reduce((total, game) => total + game.scores[selfPlayerId], 0),
    [scoreLedger.games, selfPlayerId],
  );

  const showOnlineLobby = isOnline && (!room || (room.status !== 'playing' && !online.state.settlement));
  useEffect(() => {
    if (showOnlineLobby || (!isOnline && activeState.phase === 'idle')) setOpenPopup(null);
  }, [showOnlineLobby, isOnline, activeState.phase]);

  if (showOnlineLobby) {
    return (
      <div className={`${styles.table} ${styles.startTable}`}>
        <OnlineLobbyPanel
          lobby={online.lobby}
          onCreateRoom={online.createRoom}
          onJoinRoom={online.joinRoom}
          onReady={online.setReady}
          onAddBot={online.addBot}
          onRemoveBot={online.removeBot}
          onSetSeatStrategy={online.setSeatStrategy}
          onStart={online.startGame}
          onSetGameRules={online.setGameRules}
          onSetExchangeRules={online.setExchangeRules}
          onSetAIInterval={online.setAIInterval}
          onLeave={online.leaveRoom}
          onBack={() => setGameMode('local')}
        />
      </div>
    );
  }

  if (!isOnline && activeState.phase === 'idle') {
    return (
      <div className={`${styles.table} ${styles.startTable}`}>
        <GameStartPanel
          onStart={options => { void startNewGame(options); }}
          onOnline={supportsOnlineMode ? () => setGameMode('online') : undefined}
        />
      </div>
    );
  }

  // 逆时针: 底(自己) → 右(下家) → 上(对家) → 左(上家)
  const count = activeState.players.length;
  const relative = (offset: number) => activeState.players.find(p => p.id === (selfPlayerId + offset) % count);
  const right = count > 2 ? relative(1) : undefined;
  const top = count === 2 ? relative(1) : count === 4 ? relative(2) : undefined;
  const left = count > 2 ? relative(count - 1) : undefined;
  const onlineSettingsSeat = isOnline && seat?.control !== 'bot' ? seat : undefined;

  return (
    <TableSeats.Provider value={activeState.players.map(p=>p.id)}><div className={`${styles.table} ${moonStyles.surface}`} data-game-table="true" data-sea-bottom={seaActive || undefined} data-tile-size={tileSize} data-waiting-for-self={Boolean(turnPrompt)}
      onClickCapture={event => {
        if (isPopover && openPopup !== 'guide' && event.target instanceof Element
          && !event.target.closest(`[data-table-popup="${openPopup}"]`)) closePopup();
      }}>
      <div className={moonStyles.water} aria-hidden="true" />
      <header className={styles.tableHeader}>
        {(!isOnline || onlineSettingsSeat) && <TableTool aria-haspopup="dialog"
          aria-expanded={openPopup === 'settings'} onClick={() => togglePopup('settings')}>设置</TableTool>}
        <span className={styles.tableBrand}>黔中牌室</span>
        <span className={styles.modeBadge}>{isOnline ? '好友对局' : '单机练习'} · {count === 2 ? '二丁拐' : count === 3 ? '三丁拐' : '标准模式'}</span>
      </header>
      {activeState.exchangeAnimation && <ExchangeAnimation value={activeState.exchangeAnimation} selfPlayerId={selfPlayerId} onComplete={isOnline?online.finishExchangeAnimation:()=>{}}/>}
      {(activeState.gameEffects[0] || activeState.activeKong) && (
        <GameEffectLayer
          activeKong={activeState.activeKong}
          effect={activeState.gameEffects[0]}
          selfPlayerId={selfPlayerId}
          onComplete={activeDismissGameEffect}
        />
      )}
      <div className={styles.trusteeshipControl} role="group" aria-label="牌桌工具">
        {!isOnline && (
          <TableTool
            type="button"
            disabled={!canDebugSwap}
            aria-pressed={debugSwapEnabled}
            title={canDebugSwap ? '单机调试：将手牌与牌墙中的牌交换' : '只可在自己的出牌阶段使用'}
            onClick={() => {
              setDebugSwapEnabled(current => {
                const next = !current;
                if (next) setDebugWallCards(getDebugWallCards());
                else setDebugReplaceIndex(null);
                setDebugSwapError(null);
                return next;
              });
            }}
          >搓牌</TableTool>
        )}
        <TableTool
          className={styles.guideTool}
          aria-label="打开规则速查"
          aria-haspopup="dialog"
          aria-expanded={openPopup === 'guide'}
          onClick={event => {
            setGuideTrigger(event.currentTarget);
            togglePopup('guide');
          }}
        >规则</TableTool>
        <div className={styles.tools} data-table-popup="snapshot">
          <TableTool aria-expanded={openPopup === 'snapshot'} onClick={() => togglePopup('snapshot')}>牌局快照</TableTool>
          <SnapshotPanel snapshots={activeState.snapshots} playerId={selfPlayer.id} open={openPopup === 'snapshot'} />
        </div>
        <LogPanel entries={activeState.logEntries} expanded={openPopup === 'log'} onToggle={() => togglePopup('log')} />
        <TableTool as="label" className={styles.tileSizeControl}>
          <span>牌面</span>
          <select aria-label="牌面大小" value={tileSize} onChange={event => setTileSize(event.target.value as 'standard' | 'large')}>
            <option value="standard">标准</option>
            <option value="large">大号</option>
          </select>
        </TableTool>
        {!isOnline && <TableTool data-tone="danger" onClick={() => togglePopup('exit')}>退出</TableTool>}
      </div>
      {top && <div className={styles.top}>
        <OpponentArea selfPlayerId={selfPlayerId} player={top} position="top" highlightCard={hoveredHandCard} revealHand={hasSettlement} animateDeal={activeState.phase === 'dealing'} />
      </div>}
      {left && <div className={styles.left}>
        <OpponentArea selfPlayerId={selfPlayerId} player={left} position="left" highlightCard={hoveredHandCard} revealHand={hasSettlement} animateDeal={activeState.phase === 'dealing'} />
      </div>}
      {right && <div className={styles.right}>
        <OpponentArea selfPlayerId={selfPlayerId} player={right} position="right" highlightCard={hoveredHandCard} revealHand={hasSettlement} animateDeal={activeState.phase === 'dealing'} />
      </div>}

      <div className={styles.center} data-discard-drop-zone>
        <PendingDiscardList discards={visible} selfPlayerId={selfPlayerId} onComplete={complete} />
        {top && <div className={styles.discardTop}>
          <DiscardPool playerId={top.id} cards={top.discards} position="top" highlightLast={latestDiscard?.player === top.id} highlightCard={hoveredHandCard} hiddenIndexes={hiddenIndexes(top)} />
        </div>}
        {right && <div className={styles.discardRight}>
          <DiscardPool playerId={right.id} cards={right.discards} position="right" highlightLast={latestDiscard?.player === right.id} highlightCard={hoveredHandCard} hiddenIndexes={hiddenIndexes(right)} />
        </div>}
        <div className={styles.discardBottom}>
          <DiscardPool playerId={selfPlayer.id} cards={selfPlayer.discards} position="bottom" highlightLast={latestDiscard?.player === selfPlayer.id} highlightCard={hoveredHandCard} hiddenIndexes={hiddenIndexes(selfPlayer)} />
        </div>
        {left && <div className={styles.discardLeft}>
          <DiscardPool playerId={left.id} cards={left.discards} position="left" highlightLast={latestDiscard?.player === left.id} highlightCard={hoveredHandCard} hiddenIndexes={hiddenIndexes(left)} />
        </div>}
        <div className={styles.centerControls}>
          <div className={styles.turnCore}>
            <span className={styles.wallCount} aria-live="polite">{seaActive && '海底 · '}剩<strong>{activeState.wallRemaining}</strong>张</span>
            {activeState.phase === 'dealing' ? (
              <span className={styles.dealingLabel}>正在发牌</span>
            ) : activeState.exchange || activeState.exchangeAnimation ? (
              <span className={styles.dealingLabel}>开局换牌</span>
            ) : !hasSettlement ? (
              <TurnIndicator player={activeState.currentPlayer} selfPlayerId={selfPlayerId} prompt={turnPrompt} />
            ) : null}
          </div>
          {settlementReady && openPopup !== 'settlement' && (
            <button
              type="button"
              className={styles.viewSettlementButton}
              onClick={() => togglePopup('settlement')}
            >
              <span>本局已结束</span>
              查看结算
            </button>
          )}
        </div>
      </div>
      <div className={styles.tingHintSlot}>
        {(currentTingHint || hoveredTingHint) && <TingStatusHint
          hint={currentTingHint}
          hoverHint={openPopup === null ? hoveredTingHint : undefined}
          hoverLabel={hoveredHandCard ? `打出${cardName(hoveredHandCard)}后听牌` : undefined}
          open={openPopup === 'ting'}
          onToggle={() => togglePopup('ting')}
        />}
      </div>
      <TableBottomTools expanded={openPopup === 'tools'} onToggle={() => togglePopup('tools')}>
          <button
            type="button"
            className={styles.scoreLedgerButton}
            onClick={() => togglePopup('score')}
            aria-label={`查看总得分，累计${signedScore(cumulativeSelfScore)}，已记录${scoreLedger.games.length}局`}
          >
            <span>总得分</span>
            <b>{signedScore(cumulativeSelfScore)}</b>
          </button>
          <AIDecisionDock
            hint={aiHint}
            hintDisabled={settlementReady || (isOnline && !canHint) || !activeState.waitingForHuman || trusteeshipEnabled || hasBaoTingOffer || Boolean(activeState.exchange) || Boolean(activeState.exchangeAnimation)}
            onRequestHint={() => {
              setOpenPopup('tools');
              requestAIHint();
            }}
            trusteeshipEnabled={trusteeshipEnabled}
            trusteeshipThinking={isOnline ? false : trusteeshipThinking}
            onToggleTrusteeship={() => setTrusteeshipEnabled(!trusteeshipEnabled)}
          />
      </TableBottomTools>

      <div className={styles.actions}>
        <ActionBar
          availableActions={activeState.availableActions}
          waitingForHuman={!trusteeshipEnabled && activeState.waitingForHuman&&!activeState.exchangeAnimation&&!activeState.exchange}
          promptMode={activeState.promptMode}
          aiHint={aiHint}
          onAction={activePerformAction}
          baoTingDecision={baoTingDecision}
          onBaoTingDecision={value => setBaoTingChoice({
            promptRevision: activeState.promptRevision,
            value,
          })}
        />
      </div>
      <div className={styles.handArea} data-player-id={selfPlayerId}>
        <div className={styles.handRow}>
          <div className={styles.meldSlot}>
            <PlayerMeldArea
              selfPlayerId={selfPlayerId}
              pengCards={selfPlayer.pengCards}
              gangEntries={selfPlayer.gangEntries}
              highlightCard={hoveredHandCard}
            />
          </div>
      {activeState.exchange && selfPlayer.hand && <ExchangePanel key={`exchange-${activeState.snapshots.find(s=>s.phase==='exchange')?.decisionId??0}`}
        hand={selfPlayer.hand} rules={activeState.exchange.rules} submitted={activeState.exchange.submitted} selfPlayerId={selfPlayerId}
        enabled={activeState.waitingForHuman&&activeState.promptMode==='exchange'&&!activeState.exchangeAnimation}
        onSubmit={activePerformAction} snapshot={[...activeState.snapshots].reverse().find(s=>s.phase==='exchange'&&s.playerId===selfPlayerId)}
        profile={isOnline ? online.lobby.room?.seats[selfPlayerId]?.strategy ?? DEFAULT_AGENT_STRATEGY : playerDecisionConfigs[selfPlayerId].profile}
        error={isOnline?online.lobby.error:null}/ >}
          {activeState.exchangeAnimation && <ExchangeHand value={activeState.exchangeAnimation}/>}
          {selfPlayer.hand && !activeState.exchange && !activeState.exchangeAnimation && (
            <PlayerHand
              decisionId={activeState.decisionId}
              promptRevision={activeState.promptRevision}
              hand={selfPlayer.hand}
              lastDrawnIndex={activeState.lastDrawnIndex}
              canDiscard={(canDiscard || (handInteractionMode === 'bao_ting' && !trusteeshipEnabled)) && !debugSwapEnabled}
              isBaoTing={selfPlayer.isBaoTing}
              legalDiscards={legalDiscards}
              interactionMode={trusteeshipEnabled ? 'locked' : handInteractionMode}
              baoTingActions={baoTingActions}
              recommendedAction={handInteractionMode === 'normal' && (aiHint.action?.type === 'discard' || aiHint.action?.type === 'bao_ting') ? aiHint.action : null}
              tingHints={discardTingHints}
              bestKey={bestKey}
              onHoverCard={setHoveredHandCard}
              onDiscard={activePerformAction}
              onBaoTing={activePerformAction}
              animateDeal={activeState.phase === 'dealing'}
              debugReplaceEnabled={debugSwapEnabled && canDebugSwap}
              onDebugReplace={index => {
                setDebugReplaceIndex(index);
                setDebugWallCards(getDebugWallCards());
                setDebugSwapError(null);
                setOpenPopup('debug');
              }}
            />
          )}
        </div>
      </div>

      {openPopup === 'debug' && debugSwapEnabled && debugReplaceIndex !== null && selfPlayer.hand?.[debugReplaceIndex] && (
        <DebugTilePicker
          replacedCard={selfPlayer.hand[debugReplaceIndex]}
          wallCards={debugWallCards}
          error={debugSwapError}
          onClose={closePopup}
          onSelect={targetCard => {
            const handCard = selfPlayer.hand?.[debugReplaceIndex];
            if (!handCard) return;
            const result = debugSwapCard(
              handCard,
              targetCard,
              debugReplaceIndex,
              debugReplaceIndex === activeState.lastDrawnIndex,
            );
            if (!result.accepted) {
              setDebugSwapError(result.message ?? '当前无法完成搓牌');
              setDebugWallCards(getDebugWallCards());
              return;
            }
            setDebugWallCards(getDebugWallCards());
            setDebugReplaceIndex(null);
            setDebugSwapError(null);
            closePopup();
          }}
        />
      )}

      {chickenHighlightRules && highlightMode && (
        <ChickenTableHighlights
          rules={chickenHighlightRules}
          animated={highlightMode === 'animated'}
        />
      )}

      {activeState.settlement && settlementReady && openPopup === 'settlement' && (
        <SettlementModal
          result={activeState.settlement}
          selfPlayerId={selfPlayerId}
          specialChicken={activeState.specialChicken}
          onNewGame={isOnline ? online.rematch : () => { void rematchLocalGame(); }}
          onViewTable={closePopup}
        />
      )}
      {openPopup === 'settings' && !isOnline && <TableSettingsDialog onClose={closePopup} settings={{
        mode: 'local', intervalMs: aiActionIntervalMs, onIntervalChange: setAIActionIntervalMs,
        noShuffle: noShuffleEnabled, onNoShuffleChange: setNoShuffleEnabled,
        strategies: activeState.players.map(player => ({
          playerId: player.id,
          label: player.id === selfPlayerId ? '我的提示 / 托管' : player.name,
          config: player.id === selfPlayerId ? aiDecisionConfig : playerDecisionConfigs[player.id],
        })),
        onStrategyChange: setPlayerDecisionConfig,
      }} />}
      {openPopup === 'settings' && onlineSettingsSeat && <TableSettingsDialog onClose={closePopup} settings={{
        mode: 'online', strategy: onlineSettingsSeat.strategy,
        onStrategyChange: profile => online.setSeatStrategy(onlineSettingsSeat.playerId, profile),
      }} />}
      {openPopup === 'score' && (
        <ScoreLedgerModal
          ledger={scoreLedger}
          onClose={closePopup}
          onClear={isOnline ? undefined : clearScoreLedger}
          selfPlayerId={selfPlayerId}
          roomNames={isOnline ? room?.seats.map(s => s?.nickname ?? '空座') : undefined}
        />
      )}
      {openPopup === 'guide' && guideTrigger && (
        <RulesGuidePanel
          rules={{
            ...(isOnline ? roomScoring : { scoringRules, chickenRules }),
            gameRules: isOnline ? room?.gameRules : activeState.gameRules,
            openingExchange: isOnline ? room?.openingExchange : roundRuleProfile?.openingExchange,
          }}
          ruleName={isOnline ? (roomScoring ? '房间规则' : '默认计分') : roundRuleProfile?.ruleProfileName ?? '当前规则'}
          trigger={guideTrigger}
          onClose={closePopup}
        />
      )}
      {!isOnline && openPopup === 'exit' && (
        <ExitGameDialog
          onCancel={closePopup}
          onConfirm={() => {
            closePopup();
            returnToStart();
          }}
        />
      )}
    </div></TableSeats.Provider>
  );
}

function signedScore(score: number): string {
  return `${score > 0 ? '+' : ''}${score}`;
}

function getPlayerView(players: PlayerView[], playerId: PlayerId): PlayerView {
  const player = players.find(item => item.id === playerId);
  if (!player) throw new Error(`Missing player view for player ${playerId}`);
  return player;
}
