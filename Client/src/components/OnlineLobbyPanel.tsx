import { DEFAULT_AGENT_STRATEGY } from '@engine/agent/types';
import GameRulesEditor from './GameRulesEditor';
import { useState, type FormEvent } from 'react';
import ExchangeRulesEditor from './ExchangeRulesEditor';
import type {OpeningExchangeRules} from '@engine/config/exchange';
import type { AgentStrategyProfile } from '@engine/agent/types';
import type { PlayerId } from '@engine/types/game';
import { AI_HINT_STRATEGY_OPTIONS, strategyLabel } from '../agent/agentHint';
import type { OnlineLobbyState } from '../hooks/useOnlineGame';
import styles from './OnlineLobbyPanel.module.css';

interface Props {
  lobby: OnlineLobbyState;
  onCreateRoom: (nickname: string) => Promise<void>;
  onJoinRoom: (roomCode: string, nickname: string) => Promise<void>;
  onReady: (ready: boolean) => void;
  onAddBot: (strategy: AgentStrategyProfile) => void;
  onRemoveBot: (playerId: PlayerId) => void;
  onSetSeatStrategy: (playerId: PlayerId, strategy: AgentStrategyProfile) => void;
  onStart: () => void;
  onSetGameRules?: (rules:import('@engine/config/game').GameRules) => void;
  onSetAIInterval?: (ms: number) => void;
  onSetExchangeRules?:(rules:OpeningExchangeRules|null)=>void;
  onLeave: () => void;
  onBack: () => void;
}

export default function OnlineLobbyPanel({
  lobby,
  onCreateRoom,
  onJoinRoom,
  onReady,
  onAddBot,
  onRemoveBot,
  onSetSeatStrategy,
  onStart,
  onSetAIInterval,
  onSetExchangeRules,
  onSetGameRules,
  onLeave,
  onBack,
}: Props) {
  const [nickname, setNickname] = useState('玩家');
  const [roomCode, setRoomCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const room = lobby.room;
  const selfSeat = room?.seats.find(seat => seat?.playerId === room.selfPlayerId) ?? null;
  const canStart = Boolean(selfSeat?.isHost && room?.status === 'waiting' && room.seats.every(seat => seat && (seat.isHost || seat.ready)));
  const startRequirement = room?.status !== 'waiting' || canStart ? null
    : room.seats.some(seat => !seat) ? '等待座位补齐' : '等待其他玩家准备';
  const canAddBot = Boolean(selfSeat?.isHost && room?.status === 'waiting' && room.seats.some(seat => seat === null));

  const submit = async (operation: () => Promise<void>) => {
    setSubmitting(true);
    try {
      await operation();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    void submit(() => onCreateRoom(nickname));
  };

  const handleJoin = (event: FormEvent) => {
    event.preventDefault();
    void submit(() => onJoinRoom(roomCode.trim().toUpperCase(), nickname));
  };

  if (!room) {
    return (
      <section className={styles.panel} aria-label="联机房间">
        <div className={styles.header}>
          <div>
            <h1>联机对战</h1>
          </div>
          <button type="button" className={styles.textButton} onClick={onBack}>返回首页</button>
        </div>
        <label className={styles.field}>
          <span>昵称</span>
          <input maxLength={16} value={nickname} onChange={event => setNickname(event.target.value)} />
        </label>
        <div className={styles.entryGrid}>
          <form className={styles.entryCard} onSubmit={handleCreate}>
            <button type="submit" disabled={submitting}>创建房间</button>
          </form>
          <form className={styles.entryCard} onSubmit={handleJoin}>
            <input
              aria-label="房间码"
              maxLength={6}
              inputMode="numeric"
              pattern="[0-9]{6}"
              value={roomCode}
              onChange={event => setRoomCode(event.target.value.replace(/\D/g, ''))}
              placeholder="六位房间码"
            />
            <button type="submit" disabled={submitting || !/^\d{6}$/.test(roomCode.trim())}>加入房间</button>
          </form>
        </div>
        {lobby.reconnecting && <p className={styles.status} role="status">正在恢复连接…</p>}
        {lobby.error && <p className={styles.error}>{lobby.error}</p>}
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-label="联机房间">
      <div className={styles.header}>
        <div>
          <h1>房间 {room.roomCode}</h1>
          {!lobby.connected && <p role="status">{lobby.reconnecting ? '正在重连…' : '连接已断开'}</p>}
        </div>
        <button type="button" className={styles.textButton} onClick={onLeave}>退出房间</button>
      </div>
      <div className={styles.seats}>
        {room.seats.map((seat, index) => (
          <div key={index} className={`${styles.seat} ${seat?.playerId === room.selfPlayerId ? styles.selfSeat : ''}`}>
            <div className={styles.seatName}>
              <span>{index + 1} 号位</span>
              <strong>{seat?.nickname ?? '空位'}</strong>
            </div>
            {seat && seat.control !== 'bot' && <em>
              {seat.isHost ? '房主' : seat.ready ? '已准备' : '未准备'}
              {!seat.connected && ' · 已断线'}
            </em>}
            {seat?.control === 'bot' && (!selfSeat?.isHost || room.status !== 'waiting') && <em>{strategyLabel(seat.strategy)}</em>}
            {seat?.control === 'bot' && selfSeat?.isHost && room.status === 'waiting' && (
              <div className={styles.botControls}>
                <select
                  aria-label={`${seat.nickname}策略`}
                  value={seat.strategy}
                  onChange={event => onSetSeatStrategy(seat.playerId, event.target.value as AgentStrategyProfile)}
                >
                  {AI_HINT_STRATEGY_OPTIONS.map(option => (
                    <option key={option.profile} value={option.profile}>{option.label}</option>
                  ))}
                </select>
                <button type="button" onClick={() => onRemoveBot(seat.playerId)}>移除</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className={styles.roomActions}>
        {selfSeat?.isHost && startRequirement && <span className={styles.startRequirement}>{startRequirement}</span>}
        {canAddBot && (
          <button type="button" className={styles.secondary} onClick={() => onAddBot(DEFAULT_AGENT_STRATEGY)}>添加人机</button>
        )}
        {selfSeat && !selfSeat.isHost && (
          <button type="button" onClick={() => onReady(!selfSeat.ready)}>
            {selfSeat.ready ? '取消准备' : '准备'}
          </button>
        )}
        {selfSeat?.isHost && (
          <button type="button" className={styles.primary} disabled={!canStart} onClick={onStart}>开始牌局</button>
        )}
      </div>
      <details className={styles.roomSettings}>
        <summary>
          <strong>房间设置</strong>
          <span>{room.gameRules?.mode === 'three' ? '三丁拐' : room.gameRules?.mode === 'two' ? '二丁拐' : '标准模式'} · {room.gameRules?.missingSuit ? '缺一门 · ' : ''}{room.openingExchange ? '开局换牌 · ' : ''}{(room.aiActionIntervalMs ?? 500) / 1000} 秒</span>
        </summary>
        <div className={styles.settingsFields}>
          <label className={styles.pace}>人机响应间隔（秒）
            <input type="number" min="0" max="5" step="0.1" key={room.aiActionIntervalMs}
              defaultValue={(room.aiActionIntervalMs ?? 500) / 1000} disabled={!selfSeat?.isHost || room.status !== 'waiting'}
              onBlur={event => {
                const input = event.currentTarget;
                if (input.validity.valid && Number.isFinite(input.valueAsNumber)) onSetAIInterval?.(Math.round(input.valueAsNumber * 1000));
                else input.value = String((room.aiActionIntervalMs ?? 500) / 1000);
              }} />
          </label>
          <GameRulesEditor value={room.gameRules} onChange={rules => onSetGameRules?.(rules)} disabled={!selfSeat?.isHost || room.status !== 'waiting'}/>
          <ExchangeRulesEditor value={room.openingExchange} onChange={rules=>onSetExchangeRules?.(rules)} disabled={!selfSeat?.isHost||room.status!=='waiting'}/>
        </div>
      </details>
      {lobby.error && <p className={styles.error} role="alert">{lobby.error}</p>}
    </section>
  );
}
