import { DEFAULT_AGENT_STRATEGY } from '../Engine/agent/types';
import { GameEngine, type GameEngineOptions } from '../Engine/engine';
import { chooseFallbackCandidate } from '../Engine/agent/fallback';
import type { AgentStrategyProfile } from '../Engine/agent/types';
import type { Action, ActionExecutionResult } from '../Engine/types/action';
import type { GameEvent } from '../Engine/types/event';
import type { PlayerId, SettlementResult } from '../Engine/types/game';
import type { DecisionSnapshot } from '../Engine/types/snapshot';
import type { PlayerGameView, ProjectedGameEvent, RoomStateView } from './protocol';
import { createPlayerGameView } from './playerView';

export interface GameSessionCallbacks {
  playerIds: () => PlayerId[];
  sendGameEvent: (playerId: PlayerId, event: ProjectedGameEvent, gameRevision: number) => void;
  sendState: (playerId: PlayerId, view: PlayerGameView) => void;
  decisionRequired: (snapshot: DecisionSnapshot, gameRevision: number) => void;
}

export class GameSession {
  private readonly engine: GameEngine;
  private readonly pendingDecisions = new Map<PlayerId, DecisionSnapshot>();
  private readonly queuedNotifications: Array<() => void> = [];
  private gameRevision = 0;
  private seed: number | null = null;
  private settlement: SettlementResult | null = null;
  private started = false;
  private transitioning = false;

  constructor(private readonly callbacks: GameSessionCallbacks, options: GameEngineOptions = {}) {
    this.engine = new GameEngine(options);
    this.registerEngineEvents();
  }

  start(seed: number): void {
    if (this.started) throw new Error('牌局已经开始');
    this.started = true;
    this.seed = seed >>> 0;
    this.settlement = null;
    this.runTransition(() => {
      this.engine.start({ humanSeat: 1, seed: this.seed! });
      return true;
    });
  }

  submitAction(
    playerId: PlayerId,
    decisionId: number,
    action: Action,
  ): ActionExecutionResult {
    const pending = this.pendingDecisions.get(playerId);
    if (!pending || pending.decisionId !== decisionId) {
      return { accepted: false, reason: 'illegal_action' };
    }

    this.pendingDecisions.delete(playerId);
    let result: ActionExecutionResult = { accepted: false, reason: 'illegal_action' };
    this.runTransition(() => {
      result = this.engine.play(playerId, action);
      return result.accepted;
    });
    if (!result.accepted) this.pendingDecisions.set(playerId, pending);
    return result;
  }

  submitFallback(
    playerId: PlayerId,
    decisionId: number,
    profile: AgentStrategyProfile = DEFAULT_AGENT_STRATEGY,
  ): ActionExecutionResult {
    const pending = this.pendingDecisions.get(playerId);
    if (!pending || pending.decisionId !== decisionId) {
      return { accepted: false, reason: 'illegal_action' };
    }
    return this.submitAction(
      playerId,
      decisionId,
      chooseFallbackCandidate(pending, profile).action,
    );
  }

  getPendingDecision(playerId: PlayerId): DecisionSnapshot | undefined {
    const snapshot = this.pendingDecisions.get(playerId);
    return snapshot ? structuredClone(snapshot) : undefined;
  }

  getGameRevision(): number {
    return this.gameRevision;
  }

  getRuleConfiguration(): Pick<RoomStateView, 'scoringRules' | 'chickenRules'> {
    return {
      scoringRules: this.engine.getScoringRules(),
      chickenRules: this.engine.getChickenRules(),
    };
  }

  getPlayerView(playerId: PlayerId): PlayerGameView {
    if (!this.started) throw new Error('牌局尚未开始');
    const view = createPlayerGameView({
      context: this.engine.getContext(),
      playerId,
      gameRevision: this.gameRevision,
      pendingDecision: this.pendingDecisions.get(playerId),
      settlement: this.settlement,
      revealedSeed: this.settlement ? this.seed : null,
    });
    return { ...view, activeKong: this.engine.getActiveKong() };
  }

  private runTransition(operation: () => boolean): void {
    if (this.transitioning) throw new Error('不允许嵌套执行牌局状态迁移');
    this.transitioning = true;
    let changed = false;
    try {
      changed = operation();
    } finally {
      this.transitioning = false;
    }
    if (!changed) {
      this.queuedNotifications.length = 0;
      return;
    }
    this.gameRevision += 1;
    const notifications = this.queuedNotifications.splice(0);
    for (const notify of notifications) notify();
    this.syncAllPlayers();
  }

  private queue(notification: () => void): void {
    if (this.transitioning) {
      this.queuedNotifications.push(notification);
    } else {
      notification();
    }
  }

  private registerEngineEvents(): void {
    this.engine.on('exchange:status',(event:Extract<GameEvent,{type:'exchange:status'}>)=>{
      this.queue(()=>this.broadcast({type:'exchange_status',rules:event.rules,submitted:event.submitted}));
    });
    this.engine.on('exchange:resolved',(event:Extract<GameEvent,{type:'exchange:resolved'}>)=>{
      this.queue(()=>{
        for(const recipient of this.callbacks.playerIds()) this.callbacks.sendGameEvent(recipient,{
          type:'exchange_resolved',source:event.source,direction:event.direction,
          outgoing:structuredClone(event.outgoing[recipient]),incoming:structuredClone(event.incoming[recipient]),
          counts:Object.fromEntries(Object.entries(event.outgoing).map(([id,cards])=>[id,cards.length])) as Record<PlayerId,number>,
        },this.gameRevision);
      });
    });
    this.engine.on('game:start', (event: Extract<GameEvent, { type: 'game:start' }>) => {
      this.queue(() => {
        const handCounts = { 0: 0, 1: 0, 2: 0, 3: 0 } as Record<PlayerId, number>;
        for (const id of [0, 1, 2, 3] as PlayerId[]) handCounts[id] = event.hands[id].length;
        this.broadcast({
          type: 'game_started',
          dealer: event.dealer,
          handCounts,
          wallRemaining: event.wallRemaining,
        });
      });
    });

    this.engine.on('draw', (event: Extract<GameEvent, { type: 'draw' }>) => {
      this.queue(() => {
        const wallRemaining = this.engine.getContext().table.wall.length;
        for (const recipient of this.callbacks.playerIds()) {
          this.callbacks.sendGameEvent(recipient, {
            type: 'draw',
            player: event.player,
            ...(recipient === event.player ? { card: structuredClone(event.card) } : {}),
            wallRemaining,
          }, this.gameRevision);
        }
      });
    });

    this.engine.on('decision:snapshot', () => {
      // 决策快照只通过紧随其后的 action:request 定向发送，绝不广播。
    });

    this.engine.on('action:request', (event: Extract<GameEvent, { type: 'action:request' }>) => {
      this.pendingDecisions.set(event.player, structuredClone(event.snapshot));
      this.queue(() => this.callbacks.decisionRequired(
        structuredClone(event.snapshot),
        this.gameRevision,
      ));
    });

    this.engine.on('discard', (event: Extract<GameEvent, { type: 'discard' }>) => {
      this.queue(() => this.broadcast({ type: 'discard', player: event.player, card: structuredClone(event.card) }));
    });
    this.engine.on('peng', (event: Extract<GameEvent, { type: 'peng' }>) => {
      this.queue(() => this.broadcast({
        type: 'peng',
        player: event.player,
        card: structuredClone(event.card),
        fromPlayer: event.fromPlayer,
      }));
    });
    this.engine.on('gang', (event: Extract<GameEvent, { type: 'gang' }>) => {
      this.queue(() => this.broadcast({
        type: 'gang',
        player: event.player,
        card: structuredClone(event.card),
        gangType: event.gangType,
        ...(event.fromPlayer === undefined ? {} : { fromPlayer: event.fromPlayer }),
      }));
    });
    this.engine.on('hu', (event: Extract<GameEvent, { type: 'hu' }>) => {
      this.queue(() => this.broadcast({
        type: 'hu',
        player: event.player,
        card: structuredClone(event.card),
        isSelfDraw: event.isSelfDraw,
        ...(event.dianPaoPlayer === undefined ? {} : { dianPaoPlayer: event.dianPaoPlayer }),
      }));
    });
    this.engine.on('chong_feng_ji', (event: Extract<GameEvent, { type: 'chong_feng_ji' }>) => {
      this.queue(() => this.broadcast({
        type: 'chong_feng_ji',
        player: event.player,
        card: structuredClone(event.card),
      }));
    });
    this.engine.on('bao_ting', (event: Extract<GameEvent, { type: 'bao_ting' }>) => {
      this.broadcast(event);
    });
    this.engine.on('responsibility_ji', (event: Extract<GameEvent, { type: 'responsibility_ji' }>) => {
      this.queue(() => this.broadcast({
        type: 'responsibility_ji',
        player: event.player,
        fromPlayer: event.fromPlayer,
        card: structuredClone(event.card),
        claimType: event.claimType,
      }));
    });
    this.engine.on('game:over', (event: Extract<GameEvent, { type: 'game:over' }>) => {
      this.pendingDecisions.clear();
      this.settlement = structuredClone(event.result);
      this.queue(() => this.broadcast({
        type: 'settlement',
        result: structuredClone(event.result),
        seed: this.seed!,
      }));
    });
  }

  private broadcast(event: ProjectedGameEvent): void {
    for (const playerId of this.callbacks.playerIds()) {
      this.callbacks.sendGameEvent(playerId, structuredClone(event), this.gameRevision);
    }
  }

  private syncAllPlayers(): void {
    for (const playerId of this.callbacks.playerIds()) {
      this.callbacks.sendState(playerId, this.getPlayerView(playerId));
    }
  }
}
