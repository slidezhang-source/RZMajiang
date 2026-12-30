import { estimateWin, winChoice } from './agent/winValue';
import { seaBottomActive, validateGameRules, validateGameExchange, activePlayerIds, type GameRules } from './config/game';
/**
 * 游戏引擎 - 顶层协调
 * 事件驱动：组装 table + rules + fsm + settlement
 */

/**
 * 轻量事件发射器（浏览器兼容，不依赖 Node events）
 */
type Listener = (...args: any[]) => void;

class EventBus {
  private listeners: Map<string, Listener[]> = new Map();

  on(event: string, listener: Listener): void {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
  }

  emit(event: string, ...args: any[]): void {
    const list = this.listeners.get(event);
    if (list) {
      for (const fn of list) {
        fn(...args);
      }
    }
  }
}

import { allCards, cardEq, cardKey, cardSort, isChangJi } from './types/card';
import { defaultExchangeCards, validateExchangeCards, validateOpeningExchange, type OpeningExchangeRules } from './config/exchange';
import type { Card } from './types/card';
import type { Action, ActionExecutionResult } from './types/action';
import type { GameEvent } from './types/event';
import type { DecisionSnapshot } from './types/snapshot';
import type {
  PlayerId,
  SeatNumber,
  GameStartOptions,
  PlayerState,
  TableState,
  DiscardRecord,
  GameContext,
  Phase,
  Pattern,
  SpecialHu,
} from './types/game';
import {
  createWall,
  deal,
  draw,
  replaceDraw,
  flipForJi,
  createPlayer,
  createSeededRandom,
  isCompleteWall,
} from './core/table';
import {
  canPlayerDianPaoHu,
  getPatterns,
  getAvailableActions,
  getFanPaiJiCards,
  chargeDiscards,
  calcJiScoreFull,
  calcGangScore,
  getSpecialHu,
} from './core/rules';
import {
  fullSettlement,
  getSettlementTingStatus,
  liujuSettlement,
  multiHuSettlement,
} from './core/settlement';
import { transition, nextPlayer, type SideEffect } from './core/fsm';
import { createDecisionSnapshot } from './snapshot';
import { preferMissingSuitActions } from './agent/missingSuit';
import { chooseExchange } from './agent/exchange';
import {
  createScoringRules,
  type ScoringRules,
  type ScoringRulesOverrides,
} from './config/scoring';
import {
  createChickenRules,
  type ChickenRules,
  type ChickenRulesOverrides,
} from './config/chicken';

/** AI 控制器接口 */
export interface AIController {
  /** 根据公平玩家视角的快照返回要执行的动作。 */
  onActionRequest(snapshot: DecisionSnapshot): Action;
}

export interface GameEngineOptions {
  gameRules?: GameRules;
  openingExchange?: OpeningExchangeRules | null;
  /** 局部覆盖默认计分模板；未提供的配置项继续使用 scoring-rules.json5。 */
  scoringRules?: ScoringRulesOverrides;
  /** 常鸡牌与翻牌鸡模式；未提供时使用贵州捉鸡麻将默认规则。 */
  chickenRules?: ChickenRulesOverrides;
}

/** 内置：简单随机AI */
export class RandomAI implements AIController {
  onActionRequest(snapshot: DecisionSnapshot): Action {
    if (snapshot.phase === 'exchange') {
      return snapshot.gameRules?.missingSuit && snapshot.gameRules.allowedSuits.length === 3
        ? chooseExchange(snapshot, 'conservative').action : snapshot.availableActions[0];
    }
    const available = preferMissingSuitActions(snapshot, snapshot.availableActions, action => action);
    // 比较胡牌和保听，再考虑杠、碰或出牌。
    const winDecision = winChoice(snapshot, 'balanced');
    if (winDecision) return winDecision;

    const gang = available.find(a => a.type === 'an_gang' || a.type === 'bu_gang');
    if (gang) return gang;

    const peng = available.find(a => a.type === 'peng');
    if (peng) return peng;

    const mingGang = available.find(a => a.type === 'ming_gang');
    if (mingGang) return mingGang;

    const pass = available.find(a => a.type === 'pass');
    if (pass) return pass;

    // 随机出牌
    const discards = available.filter(a => a.type === 'discard');
    if (discards.length > 0) {
      return discards[Math.floor(Math.random() * discards.length)];
    }

    return { type: 'pass' };
  }
}

export class GameEngine extends EventBus {
  readonly gameRules: GameRules;
  readonly activePlayerIds: PlayerId[];
  private readonly openingExchange: OpeningExchangeRules | null;
  private exchangeSubmissions = new Map<PlayerId, Card[]>();
  private exchangeDirection: 1 | -1 | 2 = 1;
  private readonly scoringRules: ScoringRules;
  private readonly chickenRules: ChickenRules;
  /** 每位玩家本局实际取得新牌的次数；庄家开局多发的一张视为第一次摸牌。 */
  private drawCounts: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  private players: PlayerState[] = [];
  private table!: TableState;
  private aiControllers: Map<PlayerId, AIController> = new Map();
  private responseActions: Map<PlayerId, Action> = new Map();
  private responseOptions: Map<PlayerId, Action[]> = new Map();
  private pendingResponsePlayers: Set<PlayerId> = new Set();
  private robResponders: PlayerId[] = [];
  private responseStage: 'rob' | 'hu' | 'claim' | null = null;
  private gameOver: boolean = false;
  /** 正在处理杠后补摸牌的玩家；该玩家完成本次出牌后清除。 */
  private gangReplacementPlayer?: PlayerId;
  private decisionCounter: number = 0;
  private roundSeed = 0;
  private events: {
    isQiangGang?: boolean;
    isGangShang?: boolean;
  } = {};

  constructor(options: GameEngineOptions = {}) {
    super();
    this.gameRules = validateGameRules(options.gameRules);
    this.activePlayerIds = activePlayerIds(this.gameRules);
    this.openingExchange = validateOpeningExchange(options.openingExchange);
    validateGameExchange(this.gameRules, this.openingExchange);
    this.scoringRules = createScoringRules(options.scoringRules);
    this.chickenRules = createChickenRules(options.chickenRules);
    this.chickenRules = { ...this.chickenRules, changJiCards: this.chickenRules.changJiCards.filter(c => this.gameRules.allowedSuits.includes(c.suit)) };
  }

  /** 返回当前牌局实际使用的只读计分规则。 */
  getScoringRules(): ScoringRules {
    return this.scoringRules;
  }

  /** 返回当前牌局实际使用的只读鸡牌规则。 */
  getChickenRules(): ChickenRules {
    return this.chickenRules;
  }

  /** 获取当前游戏上下文 */
  getContext(): GameContext {
    return {
      players: this.players,
      table: this.table,
    };
  }

  /** 补摸后到该张弃牌响应结束，重连视图可据此恢复公开杠牌。 */
  getActiveKong() {
    const { currentPlayer, currentPhase, lastDiscardIsGangShangPao } = this.table;
    const inKongTurn = currentPhase === 'discard' && this.gangReplacementPlayer === currentPlayer;
    if (!inKongTurn && !(currentPhase === 'response' && lastDiscardIsGangShangPao)) return null;
    const meld = this.players[currentPlayer].gangArea.at(-1);
    return meld ? { player: currentPlayer, gangType: meld.type, card: { ...meld.cards[0] }, fromPlayer: meld.fromPlayer } : null;
  }

  /** 获取玩家状态 */
  getPlayer(id: PlayerId): PlayerState {
    return this.players[id];
  }

  /**
   * 单机调试：把手牌中的一张牌与牌墙正常摸牌方向最靠前的目标牌对调。
   * 该能力不属于游戏 Action，也不会通过联机协议暴露。
   */
  debugSwapHandCard(
    playerId: PlayerId,
    handCard: Card,
    targetCard: Card,
    selectedIsLastDrawn = false,
  ): ActionExecutionResult {
    if (this.gameOver) return { accepted: false, reason: 'game_over' };
    if (this.table.currentPhase !== 'discard') return { accepted: false, reason: 'invalid_phase' };
    if (this.table.currentPlayer !== playerId) return { accepted: false, reason: 'wrong_player' };

    const player = this.players[playerId];
    const handIndex = player.hand.findIndex(card => cardEq(card, handCard));
    if (handIndex < 0) {
      return { accepted: false, reason: 'illegal_action', message: '手牌中不存在要替换的牌' };
    }

    // wall.pop() 是正常摸牌方向，因此从数组末端寻找最近的目标牌。
    let wallIndex = -1;
    for (let index = this.table.wall.length - 1; index >= 0; index -= 1) {
      if (cardEq(this.table.wall[index]!, targetCard)) {
        wallIndex = index;
        break;
      }
    }
    if (wallIndex < 0) {
      return { accepted: false, reason: 'illegal_action', message: '牌墙中没有这张牌' };
    }

    const replacedCard = { ...player.hand[handIndex]! };
    player.hand[handIndex] = { ...this.table.wall[wallIndex]! };
    this.table.wall[wallIndex] = replacedCard;
    player.hand = cardSort(player.hand);

    if (this.table.lastDrawn && cardEq(this.table.lastDrawn, replacedCard)) {
      const stillHasLastDrawn = player.hand.some(card => cardEq(card, this.table.lastDrawn!));
      if (selectedIsLastDrawn || !stillHasLastDrawn) this.table.lastDrawn = { ...targetCard };
    }

    // 搓牌会使当前决策快照失效；立刻基于新手牌生成下一份合法决策。
    this.askAction(playerId);
    return { accepted: true };
  }

  /** 设置 AI 控制器 */
  setAI(id: PlayerId, ai: AIController): void {
    this.aiControllers.set(id, ai);
  }

  /** 开始新游戏；数字参数保留为测试用固定庄家，配置参数用于可复现牌局。 */
  start(dealer?: PlayerId): void;
  start(options?: GameStartOptions): void;
  start(dealerOrOptions?: PlayerId | GameStartOptions): void {
    this.players = this.activePlayerIds.map(id => ({ ...createPlayer(id), gameRules: this.gameRules }));
    const options = typeof dealerOrOptions === 'object' ? dealerOrOptions : undefined;
    const count = this.activePlayerIds.length;
    const humanSeat = Math.min(options?.humanSeat ?? 1, count) as SeatNumber;
    const seed = options?.seed === undefined
      ? Math.floor(Math.random() * 4294967296) >>> 0
      : options.seed >>> 0;
    const random = createSeededRandom(seed);
    this.roundSeed = seed;
    const fixedDealer = typeof dealerOrOptions === 'number'
      ? dealerOrOptions
      : options?.dealer;
    const dealerSeat = fixedDealer === undefined
      ? (Math.floor(random() * count) + 1) as SeatNumber
      : ((((humanSeat - 1 + fixedDealer) % count) + 1) as SeatNumber);
    const d = fixedDealer ?? (((dealerSeat - humanSeat + count) % count) as PlayerId);

    if (!this.activePlayerIds.includes(d)) throw new Error('庄家不在本局座位中');
    const wall = options?.wall && isCompleteWall(options.wall, this.gameRules.allowedSuits)
      ? options.wall.map(card => ({ ...card }))
      : createWall(allCards().filter(c => this.gameRules.allowedSuits.includes(c.suit)), random);
    const { hands, remaining, steps } = deal(wall, d, this.activePlayerIds);

    for (const id of this.activePlayerIds) {
      // 开局事件会把 hands 交给异步 UI；内部状态必须使用独立副本，
      // 否则后续摸打会提前改写尚未被 UI 消费的初始手牌。
      this.players[id].hand = hands[id].map(card => ({ ...card }));
    }

    this.table = {
      gameRules: this.gameRules,
      wall: remaining,
      discardZone: [],
      discardRecords: [],
      currentPhase: 'deal' as Phase,
      currentPlayer: d,
      dealer: d,
      turnCount: 0,
      lastDiscard: undefined,
      lastDiscardIsGangShangPao: false,
      // 发牌流程最后单独给庄家的那张牌，就是庄家的第一次摸牌。
      lastDrawn: steps.at(-1)?.cards[0] ? { ...steps.at(-1)!.cards[0]! } : undefined,
      tongXingZheng: new Set(),
    };

    this.gameOver = false;
    this.robResponders = [];
    this.clearResponseState();
    this.gangReplacementPlayer = undefined;
    this.decisionCounter = 0;
    this.events = {};
    this.drawCounts = { 0: 0, 1: 0, 2: 0, 3: 0 };
    this.drawCounts[d] = 1;
    this.exchangeSubmissions.clear();
    const directions: Array<1 | -1 | 2> = count === 4 ? [1, -1, 2] : count === 3 ? [1, -1] : [1];
    this.exchangeDirection = directions[Math.floor(createSeededRandom(seed ^ 0x58434847)() * directions.length)];

    this.emit('game:start' as GameEvent['type'], {
      type: 'game:start',
      dealer: d,
      humanSeat,
      dealerSeat,
      seed,
      hands: { ...hands },
      dealSteps: steps,
      wallRemaining: remaining.length,
    });

    // 庄家14张，直接进入出牌阶段
    if (this.openingExchange && !(this.openingExchange.mode === 'free' && this.openingExchange.maxCount === 0)) {
      this.table.currentPhase = 'exchange';
      this.table.openingExchange = {rules:{...this.openingExchange},submitted:[]};
      this.emitExchangeStatus();
      for (const id of this.activePlayerIds) {
        this.emitActionRequest(id, [{type:'exchange',cards:defaultExchangeCards(this.players[id].hand,this.openingExchange)}]);
      }
    } else this.doDiscardPhase(d);
  }

  private emitExchangeStatus(): void {
    const state = this.table.openingExchange!;
    this.emit('exchange:status', {type:'exchange:status',rules:{...state.rules},submitted:[...state.submitted]});
  }

  private submitExchange(playerId: PlayerId, action: Action): ActionExecutionResult {
    if (!this.players[playerId] || !this.openingExchange) return {accepted:false,reason:'wrong_player'};
    if (this.exchangeSubmissions.has(playerId)) return {accepted:false,reason:'already_responded'};
    if (!action || action.type !== 'exchange') return {accepted:false,reason:'illegal_action'};
    const message = validateExchangeCards(this.players[playerId].hand, action.cards, this.openingExchange);
    if (message) return {accepted:false,reason:'illegal_action',message};
    // Validate aggregate capacity before accepting the last submission; no partial mutation.
    if (this.openingExchange.source === 'wall' && action.cards.length + [...this.exchangeSubmissions.values()].reduce((n,c)=>n+c.length,0) > this.table.wall.length) {
      return {accepted:false,reason:'illegal_action',message:'原牌墙不足以递补'};
    }
    this.exchangeSubmissions.set(playerId,cardSort(action.cards).map(c=>({...c})));
    this.table.openingExchange!.submitted = [...this.exchangeSubmissions.keys()];
    this.emitExchangeStatus();
    if (this.exchangeSubmissions.size === this.activePlayerIds.length) this.resolveExchange();
    return {accepted:true};
  }

  private resolveExchange(): void {
    const order = this.activePlayerIds.map(i => ((this.table.dealer+i)%this.activePlayerIds.length) as PlayerId);
    const outgoing = Object.fromEntries(order.map(id=>[id,this.exchangeSubmissions.get(id)!])) as Record<PlayerId,Card[]>;
    const incoming: Record<PlayerId,Card[]> = {0:[],1:[],2:[],3:[]};
    const kept = this.players.map(p => {
      const hand = [...p.hand];
      for (const card of outgoing[p.id]) hand.splice(hand.findIndex(c=>cardEq(c,card)),1);
      return hand;
    });
    const wall = [...this.table.wall];
    const source = this.openingExchange!.source;
    if (source === 'players') {
      for (const id of order) incoming[((id+this.exchangeDirection+this.activePlayerIds.length)%this.activePlayerIds.length) as PlayerId] = outgoing[id].map(c=>({...c}));
    } else {
      for (let round=0;round<14;round++) for (const id of order) {
        if (round < outgoing[id].length) incoming[id].push(wall.pop()!);
      }
      // Normal draw order is the reverse of the internal wall array.
      wall.unshift(...order.flatMap(id=>outgoing[id]).reverse());
    }
    for (const id of order) this.players[id].hand = cardSort([...kept[id],...incoming[id]]);
    this.table.wall = wall;
    const hands = Object.fromEntries(this.players.map(p=>[p.id,p.hand.map(c=>({...c}))])) as Record<PlayerId,Card[]>;
    this.emit('exchange:resolved',{type:'exchange:resolved',source,direction:source==='players'?this.exchangeDirection:null,
      hands, outgoing:structuredClone(outgoing),incoming:structuredClone(incoming),wallRemaining:wall.length});
    this.table.openingExchange = undefined;
    this.table.lastDrawn = this.players[this.table.dealer].hand.at(-1);
    this.doDiscardPhase(this.table.dealer);
  }

  /**
   * 玩家执行动作
   */
  play(playerId: PlayerId, action: Action): ActionExecutionResult {
    if (this.gameOver) return { accepted: false, reason: 'game_over' };

    const phase = this.table.currentPhase;
    const current = this.table.currentPlayer;
    if (phase === 'exchange') return this.submitExchange(playerId,action);

    if (phase === 'discard' && playerId !== current) {
      return { accepted: false, reason: 'wrong_player' };
    }

    if (phase === 'response') {
      // 收集响应
      if (playerId === current) return { accepted: false, reason: 'wrong_player' }; // 出牌者不响应自己
      if (!this.pendingResponsePlayers.has(playerId)) {
        return { accepted: false, reason: 'not_pending_response' };
      }
      if (this.responseActions.has(playerId)) {
        return { accepted: false, reason: 'already_responded' };
      }
      const requestedOptions = this.responseOptions.get(playerId) ?? [];
      if (!requestedOptions.some(option => this.actionsEqual(option, action))) {
        return { accepted: false, reason: 'illegal_action' };
      }
      this.responseActions.set(playerId, action);
      this.resolveResponseIfReady();
      return { accepted: true };
    }

    if (phase === 'discard') {
      if (!this.isLegalAction(playerId, action)) {
        return { accepted: false, reason: 'illegal_action' };
      }
      this.handleDiscardPhase(playerId, action);
      return { accepted: true };
    }

    return { accepted: false, reason: 'invalid_phase' };
  }

  private isLegalAction(playerId: PlayerId, requested: Action): boolean {
    const available = getAvailableActions(
      this.players[playerId],
      this.table,
      this.getContext(),
      this.scoringRules,
    );
    return available.some(action => this.actionsEqual(action, requested));
  }

  private actionsEqual(available: Action, requested: Action): boolean {
    if (available.type !== requested.type) return false;
    if (available.type === 'discard' && requested.type === 'discard') {
      return cardEq(available.card, requested.card);
    }
    if (available.type === 'peng' && requested.type === 'peng') {
      return cardEq(available.discard, requested.discard);
    }
    if (available.type === 'ming_gang' && requested.type === 'ming_gang') {
      return cardEq(available.discard, requested.discard);
    }
    if (available.type === 'bu_gang' && requested.type === 'bu_gang') {
      return cardEq(available.card, requested.card);
    }
    if (available.type === 'an_gang' && requested.type === 'an_gang') {
      return available.cards.length === requested.cards.length
        && available.cards.every((card, index) => cardEq(card, requested.cards[index]!));
    }
    if (available.type === 'bao_ting' && requested.type === 'bao_ting') {
      if (available.shiSanLan !== requested.shiSanLan) return false;
      return cardEq(available.card, requested.card);
    }
    return true;
  }

  private handleDiscardPhase(playerId: PlayerId, action: Action): void {
    const player = this.players[playerId];

    switch (action.type) {
      case 'discard': {
        const card = action.card;
        // 从手牌移除
        const idx = player.hand.findIndex(c => cardEq(c, card));
        if (idx === -1) return;
        player.hand.splice(idx, 1);
        player.discardHistory.push(card);

        this.table.discardZone.push(card);
        const previous = this.table.discardRecords.at(-1);
        const afterMeld = this.gangReplacementPlayer === playerId
          || (previous?.claimType === 'peng' && previous.claimedBy === playerId);
        this.table.discardRecords.push({ playerId, card: { ...card }, afterMeld });
        this.table.lastDiscard = card;
        this.table.lastDiscardIsGangShangPao = this.gangReplacementPlayer === playerId;
        this.table.lastDrawn = undefined;
        this.gangReplacementPlayer = undefined;

        this.emit('discard' as GameEvent['type'], {
          type: 'discard',
          player: playerId,
          card,
        });

        // 进入响应阶段
        this.table.currentPhase = 'response';
        this.clearResponseState();
        this.askResponses(playerId);
        break;
      }

      case 'an_gang': {
        const cards: readonly Card[] = action.cards;
        // 贵州麻将的暗杠必须是当前手牌中的四张同牌。
        // availableActions 会预先过滤；执行层仍需再次校验，避免非法客户端
        // 用不足四张或混合牌面的 payload 直接制造暗杠。
        if (cards.length !== 4 || !cards[0] || !cards.every(card => cardEq(card, cards[0]))) return;

        // 从手牌移除4张
        let removed = 0;
        const toRemove: number[] = [];
        for (let i = player.hand.length - 1; i >= 0 && removed < 4; i--) {
          if (cardEq(player.hand[i], cards[0])) {
            toRemove.push(i);
            removed++;
          }
        }
        if (toRemove.length !== 4) return;
        for (const i of toRemove) player.hand.splice(i, 1);

        player.gangArea.push({
          cards: Array.from({ length: 4 }, () => ({ ...cards[0] })),
          type: 'an',
        });
        this.table.tongXingZheng.add(playerId);
        this.gangReplacementPlayer = playerId;

        this.emit('gang' as GameEvent['type'], {
          type: 'gang',
          player: playerId,
          gangType: 'an',
          card: cards[0],
        });

        this.drawAfterKong(playerId);
        break;
      }

      case 'bu_gang': {
        const card = action.card;
        // 从手牌移除
        const idx = player.hand.findIndex(c => cardEq(c, card));
        if (idx === -1) return;
        player.hand.splice(idx, 1);

        // 检查是否被抢杠
        const canBeQiangGang = this.checkQiangGang(playerId, card);
        if (canBeQiangGang) {
          // 被抢杠胡，补杠视为未成功，杠分不结
          // 由抢杠胡处理
          return;
        }

        this.completeBuGang(playerId, card);
        break;
      }

      case 'hu': {
        // 自摸胡
        this.doHu(playerId, undefined, true);
        break;
      }

      case 'bao_ting': {
        player.isBaoTing = true;
        player.hasBaoTing = true;
        if (action.shiSanLan) {
          // 独立于洗牌和换牌的随机序列。只从弃牌后剩余的 13 张中选，重放可复现。
          const remaining = player.hand.filter(card => !cardEq(card, action.card));
          const random = createSeededRandom(this.roundSeed ^ 0x534c414e ^ playerId);
          player.shiSanLanWait = { ...remaining[Math.floor(random() * remaining.length)] };
        }
        this.emit('bao_ting', { type: 'bao_ting', player: playerId, card: action.card,
          ...(action.shiSanLan && { shiSanLan: true }) });
        // 报听与首次弃牌是同一个确认动作，之后才进入其他玩家响应阶段。
        this.handleDiscardPhase(playerId, { type: 'discard', card: action.card });
        break;
      }
    }
  }

  private doDraw(playerId: PlayerId): void {
    const result = draw(this.table.wall);
    if (!result) {
      // 流局
      this.doLiuju();
      return;
    }

    this.table.wall = result.remaining;
    this.table.currentPlayer = playerId;
    this.table.lastDrawn = result.card;
    this.table.lastDiscardIsGangShangPao = false;
    this.gangReplacementPlayer = undefined;
    this.table.currentPhase = 'draw';

    const player = this.players[playerId];
    this.drawCounts[playerId] += 1;
    player.hand.push(result.card);
    player.hand = cardSort(player.hand);

    this.emit('draw' as GameEvent['type'], {
      type: 'draw',
      player: playerId,
      card: result.card,
    });

    // 进入出牌阶段
    this.doDiscardPhase(playerId);
  }

  private doDiscardPhase(playerId: PlayerId): void {
    this.table.currentPhase = 'discard';
    this.table.currentPlayer = playerId;
    this.table.turnCount += 1;
    this.askAction(playerId);
  }

  private askAction(playerId: PlayerId): void {
    const player = this.players[playerId];
    const ctx = this.getContext();
    const available = getAvailableActions(player, this.table, ctx, this.scoringRules);

    this.emitActionRequest(playerId, available);
  }

  private askResponses(discardingPlayer: PlayerId): void {
    const discard = this.table.lastDiscard;
    if (!discard) return;

    const ctx = this.getContext();
    const huChoices = new Map<PlayerId, Action[]>();
    const claimChoices = new Map<PlayerId, Action[]>();

    for (const id of this.activePlayerIds) {
      if (id === discardingPlayer) continue;

      const available = getAvailableActions(this.players[id], this.table, ctx, this.scoringRules);
      if (available.some(action => action.type === 'hu')) {
        // 能胡的玩家一次看到胡、碰、杠、过。
        huChoices.set(id, available.filter(action => (
          action.type === 'hu' || action.type === 'ming_gang' || action.type === 'peng' || action.type === 'pass'
        )));
      } else if (available.some(action => action.type === 'ming_gang' || action.type === 'peng')) {
        claimChoices.set(id, available.filter(action => (
          action.type === 'ming_gang' || action.type === 'peng' || action.type === 'pass'
        )));
      }
    }

    if (huChoices.size > 0) {
      this.requestResponseChoices('hu', huChoices);
      return;
    }

    this.requestResponseChoices('claim', claimChoices);
  }

  private askClaimResponses(
    discardingPlayer: PlayerId,
    resolvedHuChoices: Map<PlayerId, Action> = new Map(),
  ): void {
    const ctx = this.getContext();
    const claimChoices = new Map<PlayerId, Action[]>();
    for (const id of this.activePlayerIds) {
      if (id === discardingPlayer || resolvedHuChoices.has(id)) continue;
      const available = getAvailableActions(this.players[id], this.table, ctx, this.scoringRules);
      const choices = available.filter(action => (
        action.type === 'ming_gang' || action.type === 'peng' || action.type === 'pass'
      ));
      if (!choices.some(action => action.type === 'ming_gang' || action.type === 'peng')) continue;
      claimChoices.set(id, choices);
    }

    this.requestResponseChoices('claim', claimChoices, resolvedHuChoices);
  }

  private requestResponseChoices(
    stage: 'rob' | 'hu' | 'claim',
    choicesByPlayer: Map<PlayerId, Action[]>,
    initialResponses: Map<PlayerId, Action> = new Map(),
  ): void {
    this.responseActions = new Map(initialResponses);
    this.responseOptions = new Map(choicesByPlayer);
    this.pendingResponsePlayers = new Set([
      ...initialResponses.keys(),
      ...choicesByPlayer.keys(),
    ]);
    this.responseStage = stage;

    if (choicesByPlayer.size === 0) {
      this.resolveResponse();
      return;
    }

    for (const [playerId, available] of choicesByPlayer) {
      this.emitActionRequest(playerId, available);
    }
  }

  private emitActionRequest(playerId: PlayerId, available: Action[]): void {
    const snapshot = createDecisionSnapshot(
      this.getContext(),
      playerId,
      available,
      ++this.decisionCounter,
      this.scoringRules.enabledPatterns,
    );
    snapshot.scoringRules = structuredClone(this.scoringRules);
    snapshot.chickenRules = structuredClone(this.chickenRules);
    snapshot.discardRecords = this.table.discardRecords.map(r => ({ ...r, card: { ...r.card } }));
    snapshot.afterKong = this.table.currentPhase === 'discard' && this.gangReplacementPlayer === playerId;
    if (snapshot.availableActions.some(action => action.type === 'hu')) {
      const selfDraw = this.table.currentPhase === 'discard';
      const card = selfDraw ? this.table.lastDrawn! : this.table.lastDiscard!;
      const detail = this.winnerDetails(playerId, card, selfDraw, selfDraw ? undefined : this.table.currentPlayer);
      snapshot.winEstimate = estimateWin(this.getContext(), playerId, detail.patterns, detail.specialHu,
        this.scoringRules, this.chickenRules);
    }
    this.emit('decision:snapshot' as GameEvent['type'], {
      type: 'decision:snapshot',
      snapshot,
    });

    const ai = this.aiControllers.get(playerId);
    if (ai) {
      // AI 玩家自动响应
      const action = ai.onActionRequest(snapshot);
      this.play(playerId, action);
    } else {
      // 人类玩家：emit 事件等待输入
      this.emit('action:request' as GameEvent['type'], {
        type: 'action:request',
        player: playerId,
        available: snapshot.availableActions,
        snapshot,
      });
    }
  }

  private resolveResponse(): void {
    const discard = this.table.lastDiscard;
    if (!discard) return;

    const current = this.table.currentPlayer;
    const actions = this.responseActions;

    // 胡优先；能胡玩家在这一阶段也可以直接选择碰或杠。
    const huPlayers: PlayerId[] = [];
    const gangPlayers: PlayerId[] = [];
    const pengPlayers: PlayerId[] = [];

    for (const [id, action] of actions) {
      if (action.type === 'hu') huPlayers.push(id);
      else if (action.type === 'ming_gang') gangPlayers.push(id);
      else if (action.type === 'peng') pengPlayers.push(id);
    }

    if (this.responseStage === 'rob') {
      this.clearResponseState();
      const [winner] = huPlayers;
      if (winner !== undefined) {
        this.robResponders = [];
        this.table.pendingBuGang = false;
        this.doHu(winner, current, false);
      } else if (!this.offerNextKongResponse()) {
        this.table.pendingBuGang = false;
        this.events.isQiangGang = false;
        this.completeBuGang(current, discard);
      }
      return;
    }

    if (this.responseStage === 'hu') {
      if (huPlayers.length > 0) {
        const orderedHuPlayers = this.orderResponders(current, huPlayers);
        this.clearResponseState();
        this.doMultiHu(orderedHuPlayers, current);
        return;
      }

      // 保留本阶段已经选择的碰/杠/过，只向其余可碰杠玩家询问。
      this.askClaimResponses(current, new Map(actions));
      return;
    }

    this.clearResponseState();

    // 杠
    if (gangPlayers.length > 0) {
      const gangId = this.nearestResponder(current, gangPlayers);
      const player = this.players[gangId];
      const card = discard;

      // 从手牌移除3张
      let removed = 0;
      const toRemove: number[] = [];
      for (let i = player.hand.length - 1; i >= 0 && removed < 3; i--) {
        if (cardEq(player.hand[i], card)) {
          toRemove.push(i);
          removed++;
        }
      }
      for (const i of toRemove) player.hand.splice(i, 1);

      player.gangArea.push({
        cards: [card, card, card, card],
        type: 'ming',
        fromPlayer: current,
      });
      const claimedDiscard = this.claimLastDiscard(current, gangId, 'ming_gang');
      this.table.tongXingZheng.add(gangId);
      this.gangReplacementPlayer = gangId;
      this.table.lastDiscard = undefined;

      this.emit('gang' as GameEvent['type'], {
        type: 'gang',
        player: gangId,
        gangType: 'ming',
        card,
        fromPlayer: current,
      });
      this.emitResponsibilityJiIfNeeded(claimedDiscard);

      this.drawAfterKong(gangId);
      return;
    }

    // 碰
    if (pengPlayers.length > 0) {
      const pengId = this.nearestResponder(current, pengPlayers);
      const player = this.players[pengId];
      const card = discard;

      // 从手牌移除2张
      let removed = 0;
      const toRemove: number[] = [];
      for (let i = player.hand.length - 1; i >= 0 && removed < 2; i--) {
        if (cardEq(player.hand[i], card)) {
          toRemove.push(i);
          removed++;
        }
      }
      for (const i of toRemove) player.hand.splice(i, 1);

      player.pengArea.push(card, card, card);
      const claimedDiscard = this.claimLastDiscard(current, pengId, 'peng');
      this.table.lastDiscard = undefined;

      this.emit('peng' as GameEvent['type'], {
        type: 'peng',
        player: pengId,
        card,
        fromPlayer: current,
      });
      this.emitResponsibilityJiIfNeeded(claimedDiscard);

      // 轮到碰的玩家出牌
      this.doDiscardPhase(pengId);
      return;
    }

    // 全员放弃后，首张常鸡才正式成为冲锋鸡；响应窗口关闭前不提前播放。
    const unclaimedDiscard = this.findLastDiscardRecord(current);
    if (unclaimedDiscard && this.chickenRules.enabled.changJi && this.chickenRules.enabled.chongFengJi
      && chargeDiscards(this.table.discardRecords, this.chickenRules.changJiCards, this.chickenRules.enabled.followChong).has(unclaimedDiscard)) {
      this.emit('chong_feng_ji' as GameEvent['type'], {
        type: 'chong_feng_ji',
        player: current,
        card: unclaimedDiscard.card,
      });
    }

    // 无人响应 → 下家摸牌
    const next = nextPlayer(current, this.activePlayerIds);
    this.doDraw(next);
  }

  private resolveResponseIfReady(): void {
    if (this.table.currentPhase !== 'response') return;
    const allResponded = [...this.pendingResponsePlayers]
      .every(playerId => this.responseActions.has(playerId));
    if (allResponded) {
      this.resolveResponse();
    }
  }

  private nearestResponder(discardingPlayer: PlayerId, players: PlayerId[]): PlayerId {
    return this.orderResponders(discardingPlayer, players)[0]!;
  }

  private orderResponders(discardingPlayer: PlayerId, players: PlayerId[]): PlayerId[] {
    return [...players].sort((left, right) => (
      ((left - discardingPlayer + this.players.length) % this.players.length) - ((right - discardingPlayer + this.players.length) % this.players.length)
    ));
  }

  private clearResponseState(): void {
    this.responseActions.clear();
    this.responseOptions.clear();
    this.pendingResponsePlayers.clear();
    this.responseStage = null;
  }

  private completeBuGang(playerId: PlayerId, card: Card): void {
    const player = this.players[playerId];
    this.table.lastDiscard = undefined;
    let removedPengCards = 0;
    player.pengArea = player.pengArea.filter(pengCard => {
      if (removedPengCards < 3 && cardEq(pengCard, card)) {
        removedPengCards++;
        return false;
      }
      return true;
    });
    player.gangArea.push({ cards: [card, card, card, card], type: 'bu' });
    this.table.tongXingZheng.add(playerId);
    this.gangReplacementPlayer = playerId;

    this.emit('gang' as GameEvent['type'], {
      type: 'gang',
      player: playerId,
      gangType: 'bu',
      card,
    });

    this.drawAfterKong(playerId);
  }

  private drawAfterKong(playerId: PlayerId): void {
    const result = replaceDraw(this.table.wall);
    if (!result) {
      this.doLiuju();
      return;
    }
    this.table.wall = result.remaining;
    this.table.lastDrawn = result.card;
    this.drawCounts[playerId] += 1;
    const player = this.players[playerId];
    player.hand = cardSort([...player.hand, result.card]);
    this.emit('draw', { type: 'draw', player: playerId, card: result.card });
    this.doDiscardPhase(playerId);
  }

  private checkQiangGang(playerId: PlayerId, card: Card): boolean {
    const responders = this.activePlayerIds.filter(id => id !== playerId &&
      canPlayerDianPaoHu(this.players[id], card, this.getContext(), {
        isQiangGang: true, isGangShangPao: false, isShaBaoHu: false, scoringRules: this.scoringRules,
      }));
    if (!responders.length) return false;
    this.table.currentPhase = 'response';
    this.table.lastDiscard = card;
    this.table.lastDiscardIsGangShangPao = false;
    this.events.isQiangGang = true;
    this.table.pendingBuGang = true;
    this.robResponders = responders;
    return this.offerNextKongResponse();
  }

  private offerNextKongResponse(): boolean {
    const player = this.robResponders.shift();
    if (player === undefined) return false;
    const options: Action[] = seaBottomActive(this.gameRules, this.table.wall.length)
      ? [{ type: 'hu' }] : [{ type: 'hu' }, { type: 'pass' }];
    this.requestResponseChoices('rob', new Map([[player, options]]));
    return true;
  }

  private doHu(huPlayerId: PlayerId, dianPaoPlayer: PlayerId | undefined, isSelfDraw: boolean): void {
    const card = isSelfDraw ? this.table.lastDrawn! : this.table.lastDiscard!;

    this.emit('hu' as GameEvent['type'], {
      type: 'hu',
      player: huPlayerId,
      dianPaoPlayer,
      card,
      isSelfDraw,
    });

    // 结算
    this.doSettlement([huPlayerId], dianPaoPlayer, isSelfDraw);
  }

  private doMultiHu(huPlayerIds: PlayerId[], dianPaoPlayer: PlayerId): void {
    const card = this.table.lastDiscard!;
    for (const huPlayerId of huPlayerIds) {
      this.emit('hu' as GameEvent['type'], {
        type: 'hu',
        player: huPlayerId,
        dianPaoPlayer,
        card,
        isSelfDraw: false,
      });
    }
    this.doSettlement(huPlayerIds, dianPaoPlayer, false);
  }

  private winnerDetails(huPlayerId: PlayerId, huCard: Card, isSelfDraw: boolean, dianPaoPlayer?: PlayerId) {
    const ctx = this.getContext();
    const ordinaryPatterns = getPatterns(ctx, huPlayerId, huCard, {
      handIncludesHuCard: isSelfDraw,
      scoringRules: this.scoringRules,
      ...(!isSelfDraw && dianPaoPlayer !== undefined ? { dianPaoPlayer } : {}),
    });
    const openingPattern = isSelfDraw
      ? this.drawCounts[huPlayerId] === 1 ? 'tian_hu' as const : undefined
      : !this.events.isQiangGang && dianPaoPlayer !== undefined && this.table.discardRecords.at(-1)?.playerId === dianPaoPlayer && this.drawCounts[huPlayerId] === 0 ? 'di_hu' as const : undefined;
    const patterns = openingPattern
      ? [...ordinaryPatterns.filter(pattern => pattern !== 'normal'), openingPattern]
      : ordinaryPatterns;
    return { playerId: huPlayerId, patterns, specialHu: getSpecialHu(huPlayerId, ctx, {
      isQiangGang: this.events.isQiangGang,
      isGangShangHua: this.gangReplacementPlayer === huPlayerId && isSelfDraw,
      isGangShangPao: this.table.lastDiscardIsGangShangPao === true && !isSelfDraw,
    }) };
  }

  private doSettlement(
    huPlayerIds: PlayerId | PlayerId[],
    dianPaoPlayer: PlayerId | undefined,
    isSelfDraw: boolean,
  ): void {
    if (!isSelfDraw && dianPaoPlayer !== undefined && !this.events.isQiangGang) {
      const claimed = this.findLastDiscardRecord(dianPaoPlayer);
      if (claimed) {
        const claimants = Array.isArray(huPlayerIds) ? huPlayerIds : [huPlayerIds];
        claimed.claimedBy = claimants[0];
        claimed.huClaimedBy = [...claimants];
        claimed.claimType = 'hu';
        for (const claimant of claimants) this.emitResponsibilityJiIfNeeded(claimed, claimant);
      }
    }
    const ctx = this.getContext();
    const huCard = isSelfDraw ? this.table.lastDrawn! : this.table.lastDiscard!;
    const settledHuPlayerIds = Array.isArray(huPlayerIds) ? huPlayerIds : [huPlayerIds];
    const primaryHuPlayerId = settledHuPlayerIds[0]!;

    const winners = settledHuPlayerIds.map(huPlayerId => {
      return this.winnerDetails(huPlayerId, huCard, isSelfDraw, dianPaoPlayer);
    });
    const burnedDianPaoPlayer = !isSelfDraw
      && dianPaoPlayer !== undefined
      && winners.some(winner => (
        winner.specialHu.includes('qiang_gang') || winner.specialHu.includes('gang_shang_pao')
      ))
      ? dianPaoPlayer
      : undefined;

    // 听牌判定
    const tingStatus = getSettlementTingStatus(
      this.players,
      settledHuPlayerIds,
      this.scoringRules,
    );

    // 翻牌鸡
    const seaBottomMultiplier = seaBottomActive(this.gameRules, this.table.wall.length)
      ? this.gameRules.seaBottom!.multiplier : undefined;
    const flipResult = flipForJi(this.table.wall);
    const fanPaiJiCards = flipResult
      ? getFanPaiJiCards(flipResult.card, this.chickenRules)
      : [];
    const fanPaiJi = fanPaiJiCards[0];
    this.table.wall = flipResult?.remaining ?? this.table.wall;

    // 鸡分计算
    const jiScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const id of this.activePlayerIds) {
      const result = calcJiScoreFull(
        id,
        this.events.isQiangGang && settledHuPlayerIds.includes(id)
          ? { ...ctx, players: ctx.players.map(p => p.id === id ? {...p, hand: [...p.hand, huCard]} : p) } : ctx,
        fanPaiJiCards,
        primaryHuPlayerId,
        winners[0]!.specialHu,
        tingStatus[id],
        burnedDianPaoPlayer,
        this.scoringRules,
        this.chickenRules,
      );
      jiScores[id] = result.score;
    }

    // 被抢杠视为杠未成功；杠上炮则烧杠。两种情况均清空点炮者杠分。
    const gangScores: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const id of this.activePlayerIds) {
      const p = this.players[id];
      if (id === burnedDianPaoPlayer) {
        gangScores[id] = 0;
        continue;
      }
      gangScores[id] = calcGangScore(p, this.scoringRules);
    }

    const metadata = {
        seaBottomMultiplier,
        winningCard: huCard,
        flippedCard: flipResult?.card,
        fanPaiJi,
        fanPaiJiCards,
        changJiCards: this.chickenRules.enabled.changJi ? this.chickenRules.changJiCards : [],
        jinJiEnabled: this.chickenRules.enabled.jinJi,
        chongFengJiEnabled: this.chickenRules.enabled.chongFengJi,
        isSelfDraw,
        discardRecords: this.table.discardRecords,
      };
    const result = settledHuPlayerIds.length > 1
      ? multiHuSettlement(
          this.players,
          winners,
          dianPaoPlayer!,
          jiScores,
          gangScores,
          tingStatus,
          metadata,
          this.scoringRules,
          this.chickenRules,
        )
      : fullSettlement(
          this.players,
          primaryHuPlayerId,
          isSelfDraw ? 'zimo' : 'dianpao',
          dianPaoPlayer,
          winners[0]!.patterns,
          winners[0]!.specialHu,
          jiScores,
          gangScores,
          tingStatus,
          metadata,
          this.scoringRules,
          this.chickenRules,
        );

    result.dealer = this.table.dealer;
    this.table.currentPhase = 'settlement';

    this.emit('settlement' as GameEvent['type'], {
      type: 'settlement',
      result,
    });

    this.emit('game:over' as GameEvent['type'], {
      type: 'game:over',
      result,
    });

    this.gameOver = true;
  }

  private doLiuju(): void {
    const tingStatus = getSettlementTingStatus(this.players, null, this.scoringRules);

    const result = liujuSettlement(
      this.players,
      tingStatus,
      this.table.discardRecords,
      this.scoringRules,
      this.chickenRules,
    );
    result.dealer = this.table.dealer;
    this.table.currentPhase = 'settlement';

    this.emit('settlement' as GameEvent['type'], {
      type: 'settlement',
      result,
    });

    this.emit('game:over' as GameEvent['type'], {
      type: 'game:over',
      result,
    });

    this.gameOver = true;
  }

  /** 手动触发流局（用于测试） */
  forceLiuju(): void {
    this.doLiuju();
  }

  private claimLastDiscard(
    fromPlayer: PlayerId,
    claimedBy: PlayerId,
    claimType: 'peng' | 'ming_gang',
  ): DiscardRecord | undefined {
    for (let index = this.table.discardRecords.length - 1; index >= 0; index -= 1) {
      const record = this.table.discardRecords[index];
      if (record.playerId === fromPlayer && !record.claimType) {
        record.claimedBy = claimedBy;
        record.claimType = claimType;
        return record;
      }
    }
    return undefined;
  }

  private findLastDiscardRecord(fromPlayer: PlayerId): DiscardRecord | undefined {
    for (let index = this.table.discardRecords.length - 1; index >= 0; index -= 1) {
      const record = this.table.discardRecords[index];
      if (record.playerId === fromPlayer && !record.claimType) return record;
    }
    return undefined;
  }

  private isFirstChangJiDiscard(record: DiscardRecord): boolean {
    if (!this.chickenRules.enabled.changJi || !this.chickenRules.enabled.chongFengJi) return false;
    if (!isChangJi(record.card, this.chickenRules.changJiCards)) return false;
    return this.table.discardRecords.find(candidate => cardEq(candidate.card, record.card)) === record;
  }

  private emitResponsibilityJiIfNeeded(record: DiscardRecord | undefined, claimedBy = record?.claimedBy): void {
    if (claimedBy === undefined || !record?.claimType || !this.isFirstChangJiDiscard(record)) return;
    this.emit('responsibility_ji' as GameEvent['type'], {
      type: 'responsibility_ji',
      player: claimedBy,
      fromPlayer: record.playerId,
      card: record.card,
      claimType: record.claimType,
    });
  }
}
