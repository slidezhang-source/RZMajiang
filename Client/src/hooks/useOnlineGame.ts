import { createSeededRandom } from '@engine/core/table';
import { settlementEffects, winningEffects } from '../components/settlementEffects';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { Action } from '@engine/types/action';
import type {OpeningExchangeRules} from '@engine/config/exchange';
import type { AgentStrategyProfile } from '@engine/agent/types';
import type { PlayerId } from '@engine/types/game';
import type { GameEffect, UIState } from '../state/gameReducer';
import { createInitialState, gameReducer } from '../state/gameReducer';
import { OnlineGameClient } from '../online/OnlineGameClient';
import type {
  CommandResultPayload,
  DecisionRequiredPayload,
  ErrorPayload,
  ProjectedGameEvent,
  PlayerGameView,
  RoomBindingPayload,
  RoomStateView,
  ServerMessageEnvelope,
} from '../../../Server/protocol';

const RESUME_STORAGE_KEY = 'rzmajiang-online-resume';

type ResumeBinding = RoomBindingPayload;
type RoomRuleFields = 'scoringRules' | 'chickenRules';
// 协议版本 2 的旧服务端不会发送这两个字段。
type ReceivedRoomState = Omit<RoomStateView, RoomRuleFields> & Partial<Pick<RoomStateView, RoomRuleFields>>;

export interface OnlineLobbyState {
  connected: boolean;
  reconnecting: boolean;
  room: ReceivedRoomState | null;
  error: string | null;
}

export function useOnlineGame(enabled = true): {
  state: UIState;
  lobby: OnlineLobbyState;
  createRoom: (nickname: string) => Promise<void>;
  joinRoom: (roomCode: string, nickname: string) => Promise<void>;
  setReady: (ready: boolean) => void;
  addBot: (strategy: AgentStrategyProfile) => void;
  removeBot: (playerId: PlayerId) => void;
  setSeatStrategy: (playerId: PlayerId, strategy: AgentStrategyProfile) => void;
  startGame: () => void;
  setGameRules: (rules:import('@engine/config/game').GameRules) => void;
  setAIInterval: (ms: number) => void;
  setTrusteeship: (enabled: boolean) => void;
  setExchangeRules:(rules:OpeningExchangeRules|null)=>void;
  finishExchangeAnimation:()=>void;
  rematch: () => void;
  performAction: (action: Action) => void;
  dismissGameEffect: (id: number) => void;
  leaveRoom: () => void;
} {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => createInitialState());
  const [lobby, setLobby] = useState<OnlineLobbyState>({
    connected: false,
    reconnecting: false,
    room: null,
    error: null,
  });
  const clientRef = useRef<OnlineGameClient | null>(null);
  const bindingRef = useRef<ResumeBinding | null>(loadResumeBinding());
  const gameRevisionRef = useRef(0);
  const decisionIdRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentionallyClosedRef = useRef(false);
  const effectIdRef = useRef(0);

  const enqueueEffect = useCallback((effect: Omit<GameEffect, 'id'>) => {
    dispatch({ type: 'SHOW_GAME_EFFECT', effect: { ...effect, id: ++effectIdRef.current } });
  }, []);

  const handleGameEvent = useCallback((event: ProjectedGameEvent) => {
    switch (event.type) {
      case 'exchange_status': dispatch({type:'EXCHANGE_STATUS',rules:event.rules,submitted:event.submitted});break;
      case 'exchange_resolved': dispatch({type:'EXCHANGE_RESOLVED',source:event.source,direction:event.direction,counts:event.counts,outgoing:event.outgoing,incoming:event.incoming});break;
      case 'draw':
        dispatch({ type: 'LOG_EVENT', player: event.player, action: 'draw', ...(event.card ? { card: event.card } : {}) });
        break;
      case 'discard':
        dispatch({ type: 'LOG_EVENT', player: event.player, action: 'discard', card: event.card, beforeOnlineSync: true });
        break;
      case 'peng':
        dispatch({ type: 'CLAIM_PENDING_DISCARD' });
        dispatch({ type: 'LOG_EVENT', player: event.player, action: 'peng', card: event.card });
        enqueueEffect({ kind: 'peng', player: event.player, sourcePlayer: event.fromPlayer, card: event.card, detail: '碰牌成立' });
        break;
      case 'gang':
        if (event.gangType === 'ming') dispatch({ type: 'CLAIM_PENDING_DISCARD' });
        dispatch({ type: 'LOG_EVENT', player: event.player, action: event.gangType === 'an' ? 'an_gang' : event.gangType === 'ming' ? 'ming_gang' : 'bu_gang', card: event.card });
        enqueueEffect({ kind: 'gang', gangType: event.gangType, player: event.player, sourcePlayer: event.fromPlayer, card: event.card, detail: event.gangType === 'an' ? '暗杠' : event.gangType === 'ming' ? '明杠' : '补杠' });
        break;
      case 'bao_ting':
        dispatch({ type: 'DECLARE_BAO_TING', player: event.player, shiSanLan: event.shiSanLan });
        enqueueEffect({ kind: 'bao_ting', player: event.player, card: event.card });
        break;
      case 'hu':
        if (!event.isSelfDraw) dispatch({ type: 'CLAIM_PENDING_DISCARD' });
        dispatch({ type: 'LOG_EVENT', player: event.player, action: event.isSelfDraw ? 'zimo' : 'dian_pao_hu', card: event.card });
        break;
      case 'chong_feng_ji':
        enqueueEffect({ kind: 'chong_feng_ji', player: event.player, card: event.card, detail: '无人响应 · 冲锋成立' });
        break;
      case 'responsibility_ji':
        dispatch({ type: 'MARK_SPECIAL_CHICKEN', chicken: {
          kind: 'responsibility_ji', playerId: event.player, card: event.card,
          zone: event.claimType === 'hu' ? 'hand' : 'meld',
        } });
        enqueueEffect({ kind: 'responsibility_ji', player: event.player, sourcePlayer: event.fromPlayer, card: event.card, detail: event.claimType === 'peng' ? '碰牌转移' : event.claimType === 'ming_gang' ? '明杠转移' : '胡牌认领' });
        break;
      case 'settlement':
        decisionIdRef.current = null;
        [...winningEffects(event.result, createSeededRandom(event.seed)), ...settlementEffects(event.result)].forEach(enqueueEffect);
        dispatch({ type: 'SETTLE', result: event.result });
        break;
      case 'game_started':
        break;
    }
  }, [enqueueEffect]);

  const handleMessage = useCallback((message: ServerMessageEnvelope) => {
    if (typeof message.gameRevision === 'number') gameRevisionRef.current = message.gameRevision;
    switch (message.type) {
      case 'room_created':
      case 'room_joined':
      case 'room_resumed': {
        const binding = message.payload as ResumeBinding;
        bindingRef.current = binding;
        saveResumeBinding(binding);
        setLobby(current => ({ ...current, error: null, reconnecting: false }));
        break;
      }
      case 'room_state': {
        const room = message.payload as ReceivedRoomState;
        setLobby(current => ({ ...current, room, error: null }));
        break;
      }
      case 'state_sync': {
        const view = message.payload as PlayerGameView;
        decisionIdRef.current = view.pendingDecision?.decisionId ?? null;
        dispatch({ type: 'ONLINE_SYNC', view });
        break;
      }
      case 'decision_required': {
        const { snapshot } = message.payload as DecisionRequiredPayload;
        decisionIdRef.current = snapshot.decisionId;
        dispatch({ type: 'RECORD_SNAPSHOT', snapshot });
        dispatch({
          type: 'ACTION_REQUEST',
          player: snapshot.playerId,
          decisionId: snapshot.decisionId,
          available: snapshot.availableActions,
          mode: snapshot.phase,
        });
        break;
      }
      case 'game_event':
        handleGameEvent(message.payload as ProjectedGameEvent);
        break;
      case 'command_result': {
        const result = message.payload as CommandResultPayload;
        if(!result.accepted)setLobby(current=>({...current,error:result.message??'动作未被接受，请重新选择'}));
        else setLobby(current=>({...current,error:null}));
        if (!result.accepted) {
          setLobby(current => ({ ...current, error: `操作未执行：${result.reason ?? '未知原因'}` }));
          const binding = bindingRef.current;
          if (binding) clientRef.current?.send('request_sync', {}, binding.roomId);
        }
        break;
      }
      case 'error':
        setLobby(current => ({ ...current, error: (message.payload as ErrorPayload).message }));
        break;
    }
  }, [handleGameEvent]);

  const scheduleReconnect = useCallback(() => {
    if (intentionallyClosedRef.current || !bindingRef.current || reconnectTimerRef.current) return;
    setLobby(current => ({ ...current, reconnecting: true }));
    reconnectTimerRef.current = setTimeout(() => {
      reconnectTimerRef.current = null;
      const binding = bindingRef.current;
      const client = clientRef.current;
      if (!binding || !client) return;
      void client.connect()
        .then(() => client.send('resume_room', {
          roomCode: binding.roomCode,
          resumeToken: binding.resumeToken,
        }))
        .catch(() => scheduleReconnect());
    }, 1_000);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    intentionallyClosedRef.current = false;
    const client = new OnlineGameClient({
      onMessage: handleMessage,
      onConnectionChange: connected => {
        setLobby(current => ({ ...current, connected, reconnecting: connected ? false : current.reconnecting }));
        if (!connected) scheduleReconnect();
      },
    });
    clientRef.current = client;
    const binding = bindingRef.current;
    if (binding) {
      setLobby(current => ({ ...current, reconnecting: true, error: null }));
      void client.connect()
        .then(() => client.send('resume_room', {
          roomCode: binding.roomCode,
          resumeToken: binding.resumeToken,
        }))
        .catch(() => scheduleReconnect());
    }
    return () => {
      intentionallyClosedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      client.close();
      clientRef.current = null;
    };
  }, [enabled, handleMessage, scheduleReconnect]);

  const connect = useCallback(async () => {
    intentionallyClosedRef.current = false;
    const client = clientRef.current;
    if (!client) throw new Error('联机客户端尚未初始化');
    await client.connect();
    return client;
  }, []);

  const createRoom = useCallback(async (nickname: string) => {
    setLobby(current => ({ ...current, error: null }));
    const client = await connect();
    client.send('create_room', { nickname });
  }, [connect]);

  const joinRoom = useCallback(async (roomCode: string, nickname: string) => {
    setLobby(current => ({ ...current, error: null }));
    const client = await connect();
    client.send('join_room', { roomCode, nickname });
  }, [connect]);

  const setReady = useCallback((ready: boolean) => {
    const binding = bindingRef.current;
    if (binding) clientRef.current?.send('set_ready', { ready }, binding.roomId);
  }, []);

  const addBot = useCallback((strategy: AgentStrategyProfile) => {
    const binding = bindingRef.current;
    if (binding) clientRef.current?.send('add_bot', { strategy }, binding.roomId);
  }, []);

  const removeBot = useCallback((playerId: PlayerId) => {
    const binding = bindingRef.current;
    if (binding) clientRef.current?.send('remove_bot', { playerId }, binding.roomId);
  }, []);

  const setSeatStrategy = useCallback((playerId: PlayerId, strategy: AgentStrategyProfile) => {
    const binding = bindingRef.current;
    if (binding) clientRef.current?.send('set_seat_strategy', { playerId, strategy }, binding.roomId);
  }, []);

  const startGame = useCallback(() => {
    const binding = bindingRef.current;
    if (binding) clientRef.current?.send('start_game', {}, binding.roomId);
  }, []);

  const setGameRules = useCallback((rules:import('@engine/config/game').GameRules) => {
    const binding=bindingRef.current; if(binding)clientRef.current?.send('set_game_rules',{rules},binding.roomId);
  }, []);
  const setExchangeRules=useCallback((rules:OpeningExchangeRules|null)=>{
    const binding=bindingRef.current;if(binding)clientRef.current?.send('set_exchange_rules',{rules},binding.roomId);
  },[]);
  const finishExchangeAnimation=useCallback(()=>dispatch({type:'END_EXCHANGE_ANIMATION'}),[]);

  const rematch = useCallback(() => {
    const binding = bindingRef.current;
    if (!binding) return;
    dispatch({ type: 'RESET' });
    clientRef.current?.send('set_ready', { ready: true }, binding.roomId);
  }, []);

  const performAction = useCallback((action: Action) => {
    const binding = bindingRef.current;
    const decisionId = decisionIdRef.current;
    const client = clientRef.current;
    if (!binding || decisionId === null || !client) return;
    decisionIdRef.current = null;
    dispatch({ type: 'ACTION_DONE' });
    client.submitAction(binding.roomId, decisionId, gameRevisionRef.current, action);
  }, []);

  const dismissGameEffect = useCallback((id: number) => {
    dispatch({ type: 'DISMISS_GAME_EFFECT', id });
  }, []);

  const leaveRoom = useCallback(() => {
    const binding = bindingRef.current;
    intentionallyClosedRef.current = true;
    if (binding) clientRef.current?.send('leave_room', {}, binding.roomId);
    clientRef.current?.close();
    bindingRef.current = null;
    clearResumeBinding();
    setLobby({ connected: false, reconnecting: false, room: null, error: null });
    dispatch({ type: 'RESET' });
  }, []);

  return {
    state,
    lobby,
    createRoom,
    joinRoom,
    setReady,
    addBot,
    removeBot,
    setSeatStrategy,
    startGame,
    setAIInterval(ms) {
      const binding = bindingRef.current;
      if (binding) clientRef.current?.send('set_ai_interval', {ms}, binding.roomId);
    },
    setTrusteeship(enabled) {
      const binding = bindingRef.current;
      if (binding) clientRef.current?.send('set_trusteeship', {enabled}, binding.roomId);
    },
    setExchangeRules,
    setGameRules,
    finishExchangeAnimation,
    rematch,
    performAction,
    dismissGameEffect,
    leaveRoom,
  };
}

function loadResumeBinding(): ResumeBinding | null {
  try {
    const raw = localStorage.getItem(RESUME_STORAGE_KEY);
    return raw ? JSON.parse(raw) as ResumeBinding : null;
  } catch {
    return null;
  }
}

function saveResumeBinding(binding: ResumeBinding): void {
  localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(binding));
}

function clearResumeBinding(): void {
  localStorage.removeItem(RESUME_STORAGE_KEY);
}
