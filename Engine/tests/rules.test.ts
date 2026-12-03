/**
 * 规则引擎测试
 */
import { describe, it, expect } from 'vitest';
import { type Card, cardSort } from '../types/card';
import { canHu, canPlayerDianPaoHu, canPlayerHu, canPlayerSelfDraw, getAvailableActions, getBaoTingDiscards, getPatterns, getPlayerBigHandTingCards, getPlayerTingCards, getSpecialHu, hasBigHandPattern, hasTongXingZheng, isDiLong, isValidHu14, isQiDui, isLongQiDui, isTing, getTingCards, canPeng, canMingGang, canAnGang, canBuGang } from '../core/rules';
import { createScoringRules } from '../config/scoring';
import { createPlayer } from '../core/table';
import type { GameContext, PlayerId, TableState } from '../types/game';

// 牌构造工具函数
function w(rank: number): Card { return { suit: 'wan', rank }; }
function t(rank: number): Card { return { suit: 'tiao', rank }; }
function T(rank: number): Card { return { suit: 'tong', rank }; }

describe('起手报听', () => {
  const readyHand = [
    w(1), w(2), w(3), w(4), w(5), w(6), w(7), w(8), w(9),
    t(1), t(2), t(3), T(5), T(5),
  ];

  it('返回所有能让首次弃牌后进入听牌的牌', () => {
    const player = createPlayer(0);
    player.hand = readyHand;

    expect(getBaoTingDiscards(player)).toContainEqual(T(5));
  });

  it('已经出过牌或有副露时不能再报听', () => {
    const player = createPlayer(0);
    player.hand = readyHand;
    player.discardHistory = [w(9)];
    expect(getBaoTingDiscards(player)).toEqual([]);

    player.discardHistory = [];
    player.pengArea = [w(1), w(1), w(1)];
    expect(getBaoTingDiscards(player)).toEqual([]);
  });
});

describe('报听后的动作锁定', () => {
  function contextFor(playerHand: Card[], phase: 'discard' | 'response'): GameContext {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].hand = cardSort(playerHand);
    players[0].isBaoTing = true;
    players[0].hasBaoTing = true;
    const table: TableState = {
      wall: [],
      discardZone: [],
      discardRecords: [],
      currentPhase: phase,
      currentPlayer: phase === 'discard' ? 0 : 1,
      dealer: 0,
      turnCount: 2,
      tongXingZheng: new Set(),
    };
    return { players, table };
  }

  it('摸牌后只能打出刚摸的牌，不能换打、暗杠或补杠', () => {
    const drawn = T(9);
    const context = contextFor([
      w(1), w(1), w(1), w(1),
      w(2), w(4), w(6), w(8),
      t(1), t(3), t(5), t(7), T(2), drawn,
    ], 'discard');
    context.table.lastDrawn = drawn;
    context.players[0].pengArea = [T(9), T(9), T(9)];

    expect(getAvailableActions(context.players[0], context.table, context)).toEqual([
      { type: 'discard', card: drawn },
    ]);
  });

  it('摸牌可以胡时只提供摸切与胡牌', () => {
    const drawn = T(5);
    const context = contextFor([
      w(1), w(2), w(3), w(4), w(5), w(6), w(7), w(8), w(9),
      t(1), t(2), t(3), T(5), drawn,
    ], 'discard');
    context.table.lastDrawn = drawn;

    expect(getAvailableActions(context.players[0], context.table, context)).toEqual([
      { type: 'discard', card: drawn },
      { type: 'hu' },
    ]);
  });

  it('响应弃牌时禁止碰和明杠，只允许胡或过', () => {
    const discard = w(1);
    const context = contextFor([
      discard, discard, discard,
      w(4), w(7), t(2), t(5), t(8), T(3), T(6), T(9), w(2), t(3),
    ], 'response');
    context.table.lastDiscard = discard;

    expect(getAvailableActions(context.players[0], context.table, context)).toEqual([
      { type: 'pass' },
    ]);
  });

  it('响应弃牌能够胡时只提供胡和过', () => {
    const discard = T(5);
    const context = contextFor([
      w(1), w(2), w(3), w(4), w(5), w(6), w(7), w(8), w(9),
      t(1), t(2), t(3), T(5),
    ], 'response');
    context.table.lastDiscard = discard;

    expect(getAvailableActions(context.players[0], context.table, context)).toEqual([
      { type: 'hu' },
      { type: 'pass' },
    ]);
  });
});

describe('canHu - 胡牌判定', () => {
  it('标准平胡：4面子+1将', () => {
    // 一万二万三万 + 四万五万六万 + 七万八万九万 + 一条二条三条 + 东东（无字牌但用条代替）
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(8),w(9), t(1),t(2),t(3), t(1)];
    // 加一张 t(1) 凑将对
    expect(canHu(hand, t(1))).toBe(true);
  });

  it('十三不搭不能胡', () => {
    // 全是散的
    const hand = [w(1),w(4),w(7),t(2),t(5),t(8),T(3),T(6),T(9),w(2),t(3),T(4),w(5)];
    expect(canHu(hand, w(6))).toBe(false);
  });

  it('刻子胡：三组刻子+将+顺子', () => {
    // 111万 222万 333条 44筒 567条
    const hand = [w(1),w(1),w(1), w(2),w(2),w(2), T(4),T(4), t(5),t(6),t(7), t(3),t(3)];
    expect(canHu(hand, t(3))).toBe(true);
  });

  it('七对胡', () => {
    const hand = [w(1),w(1),w(2),w(2),w(3),w(3),w(4),w(4),w(5),w(5),w(6),w(6),w(7)];
    expect(canHu(hand, w(7))).toBe(true);
  });

  it('龙七对：四个一样的+其他对子', () => {
    // 1111万 + 22筒 + 33筒 + 44条 + 55条 + 66条 + 77条
    const hand = [w(1),w(1),w(1),w(1), T(2),T(2),T(3),T(3), t(4),t(4),t(5),t(5), t(6)];
    expect(canHu(hand, t(6))).toBe(true);
    expect(isLongQiDui(cardSort([...hand, t(6)]))).toBe(true);
  });

  it('对倒胡', () => {
    // 三组面子 + 两个对子，上任意一个对子都能胡
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(8),w(9), T(1),T(1), t(2), t(2)];
    expect(canHu(hand, T(1))).toBe(true);
  });

  it('卡张胡', () => {
    // 一万二万三万的顺子缺二万，刻子等
    const hand = [w(1),w(3), w(1),w(1),w(1), T(2),T(2),T(2), t(3),t(3),t(3), t(5),t(5)];
    expect(canHu(hand, w(2))).toBe(true);
  });

  it('偏张胡（边三万）', () => {
    const hand = [w(1),w(2), w(1),w(1),w(1), T(2),T(2),T(2), t(3),t(3),t(3), t(5),t(5)];
    expect(canHu(hand, w(3))).toBe(true);
  });

  it('已碰两组后摸到排序在开头的牌，仍能识别自摸并生成胡动作', () => {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    const player = players[0];
    // 对应决策快照 #46：摸四万后为 44万 + 345条 + 567筒，另有两组碰牌。
    player.hand = cardSort([w(4), w(4), t(3), t(4), t(5), T(5), T(6), T(7)]);
    player.pengArea = [T(1), T(1), T(1), t(1), t(1), t(1)];
    const table: TableState = {
      wall: [],
      discardZone: [],
      discardRecords: [],
      currentPhase: 'discard',
      currentPlayer: 0,
      dealer: 1,
      turnCount: 43,
      lastDrawn: w(4),
      tongXingZheng: new Set<PlayerId>([0]),
    };
    const context: GameContext = { players, table };

    expect(canPlayerSelfDraw(player, w(4))).toBe(true);
    expect(getAvailableActions(player, table, context)).toContainEqual({ type: 'hu' });
    expect(getPatterns(context, 0, w(4), { handIncludesHuCard: true })).toEqual(['normal']);
  });
});

describe('isQiDui - 七对判定', () => {
  it('标准七对', () => {
    const cards = cardSort([w(1),w(1),w(2),w(2),w(3),w(3),w(4),w(4),w(5),w(5),w(6),w(6),w(7),w(7)]);
    expect(isQiDui(cards)).toBe(true);
  });

  it('龙七对也是七对', () => {
    const cards = cardSort([w(1),w(1),w(1),w(1),w(2),w(2),w(3),w(3),w(4),w(4),w(5),w(5),w(6),w(6)]);
    expect(isQiDui(cards)).toBe(true);
    expect(isLongQiDui(cards)).toBe(true);
  });

  it('只有13张不是七对', () => {
    const cards = cardSort([w(1),w(1),w(2),w(2),w(3),w(3),w(4),w(4),w(5),w(5),w(6),w(6),w(7)]);
    expect(isQiDui(cards)).toBe(false);
  });
});

describe('isTing - 听牌判定', () => {
  it('标准听牌：差一张胡牌', () => {
    // 四组面子+一个单张
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(8),w(9), t(1),t(2),t(3), T(1)];
    expect(isTing(hand)).toBe(true);
  });

  it('未听牌：还差两张', () => {
    // 只有两组面子
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(9), t(1),t(3), T(1),T(4),T(7)];
    expect(isTing(hand)).toBe(false);
  });

  it('龙七对听牌', () => {
    // 六个对子+一个单张
    const hand = [w(1),w(1),w(2),w(2),w(3),w(3),w(4),w(4),w(5),w(5),w(6),w(6),w(7)];
    expect(isTing(hand)).toBe(true);
    const tingCards = getTingCards(hand);
    // 六对+单张可能同时满足七对和标准胡的听牌，不限定数量
    expect(tingCards.length).toBeGreaterThanOrEqual(1);
    expect(tingCards.some(c => c.suit === 'wan' && c.rank === 7)).toBe(true);
  });
});

describe('碰/杠判定', () => {
  it('canPeng: 手中有两张可以碰', () => {
    const hand = [w(1),w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),t(1),t(2),t(3)];
    expect(canPeng(hand, w(1))).toBe(true);
  });

  it('canMingGang: 手中有三张可以明杠', () => {
    const hand = [w(1),w(1),w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),t(1),t(2)];
    expect(canMingGang(hand, w(1))).toBe(true);
  });

  it('canAnGang: 手中有四张可以暗杠', () => {
    const hand = [w(1),w(1),w(1),w(1),w(2),w(3),w(4),w(5),w(6),w(7),w(8),w(9),t(1)];
    const results = canAnGang(hand);
    expect(results.length).toBe(1);
  });

  it('canBuGang: 碰过的牌刚摸上来可以补杠', () => {
    const player = createPlayer(0);
    player.pengArea = [w(1), w(1), w(1)];
    player.hand = [w(1), w(2), w(3)];
    const result = canBuGang(player, w(1));
    expect(result).not.toBeNull();
  });
});

describe('getTingCards - 听牌列表', () => {
  it('对倒听：听两张', () => {
    // 三个面子+两个对子
    const hand = [w(1),w(2),w(3), w(4),w(5),w(6), w(7),w(9), T(1),T(1), t(2), t(2), w(8)];
    // 听 w(8)（完成顺子）+ T(1)（凑将对）
    const tingCards = getTingCards(hand);
    expect(tingCards.length).toBeGreaterThanOrEqual(1);
  });
});

describe('大牌上听判定', () => {
  it('清一色听牌返回对应听张', () => {
    const player = createPlayer(0);
    player.hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      w(2), w(3), w(4),
      w(5),
    ];

    expect(getPlayerBigHandTingCards(player)).toContainEqual(w(5));
  });

  it('普通小牌听牌不计作大牌上听', () => {
    const player = createPlayer(0);
    player.hand = [
      w(1), w(2), w(3),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      t(1), t(2), t(3),
      T(5),
    ];

    expect(getTingCards(player.hand)).toContainEqual(T(5));
    expect(getPlayerBigHandTingCards(player)).toEqual([]);
  });

  it('报听牌型属于大牌', () => {
    expect(hasBigHandPattern(['bao_ting_hu'])).toBe(true);
    expect(hasBigHandPattern(['normal'])).toBe(false);
  });
});

describe('地龙', () => {
  const enabledRules = createScoringRules({ enabledPatterns: { diLong: true } });

  function diLongPlayer() {
    const player = createPlayer(0);
    player.pengArea = [T(9), T(9), T(9)];
    player.hand = [
      w(1), w(1), w(4), w(4), w(7), w(7),
      t(2), t(2), T(5), T(5),
    ];
    return player;
  }

  it('恰好碰一次、未杠且暗手五对时，只以所碰牌成立地龙大牌', () => {
    const player = diLongPlayer();

    expect(isDiLong(player, T(9), false, enabledRules)).toBe(true);
    expect(canPlayerHu(player, T(9), enabledRules)).toBe(true);
    expect(canPlayerHu(player, T(8), enabledRules)).toBe(false);
    expect(getPlayerTingCards(player, enabledRules)).toEqual([T(9)]);
    expect(getPlayerBigHandTingCards(player, enabledRules)).toEqual([T(9)]);
    expect(getPatterns({ players: [player, createPlayer(1), createPlayer(2), createPlayer(3)], table: {
      wall: [], discardZone: [], discardRecords: [], currentPhase: 'response', currentPlayer: 1,
      dealer: 0, turnCount: 1, lastDiscard: T(9), tongXingZheng: new Set(),
    } }, 0, T(9), { scoringRules: enabledRules })).toEqual(['di_long']);
    expect(hasBigHandPattern(['di_long'])).toBe(true);
  });

  it('支持地龙自摸，胡牌张已在手中时仍能正确判型', () => {
    const player = diLongPlayer();
    player.hand.push(T(9));

    expect(canPlayerSelfDraw(player, T(9), enabledRules)).toBe(true);
    expect(isDiLong(player, T(9), true, enabledRules)).toBe(true);
  });

  it('规则关闭、碰零次或超过一次、以及任意杠牌都会排除地龙', () => {
    const disabled = diLongPlayer();
    const rulesOff = createScoringRules({ enabledPatterns: { diLong: false } });
    expect(canPlayerHu(disabled, T(9), rulesOff)).toBe(false);
    expect(getPlayerTingCards(disabled, rulesOff)).toEqual([]);

    const noPeng = diLongPlayer();
    noPeng.pengArea = [];
    expect(isDiLong(noPeng, T(9), false, enabledRules)).toBe(false);

    const twoPeng = diLongPlayer();
    twoPeng.pengArea.push(t(8), t(8), t(8));
    expect(isDiLong(twoPeng, T(9), false, enabledRules)).toBe(false);

    const gang = diLongPlayer();
    gang.gangArea = [{ type: 'an', cards: [t(9), t(9), t(9), t(9)] }];
    expect(isDiLong(gang, T(9), false, enabledRules)).toBe(false);
  });

  it('开启后地龙无需通行证即可点炮胡', () => {
    const player = diLongPlayer();
    const players = [player, createPlayer(1), createPlayer(2), createPlayer(3)];
    const context: GameContext = {
      players,
      table: {
        wall: [], discardZone: [T(9)], discardRecords: [{ playerId: 1, card: T(9) }],
        currentPhase: 'response', currentPlayer: 1, dealer: 0, turnCount: 1,
        lastDiscard: T(9), tongXingZheng: new Set(),
      },
    };

    expect(getAvailableActions(player, context.table, context, enabledRules))
      .toContainEqual({ type: 'hu' });
  });
});

describe('通行证与小牌点炮资格', () => {
  const normalHand = [
    w(1), w(2), w(3),
    w(4), w(5), w(6),
    w(7), w(8), w(9),
    t(1), t(1),
    t(4), t(4),
  ];
  const fixedMeldHand = [
    w(1), w(2), w(3),
    w(4), w(5), w(6),
    w(7), w(8), w(9),
    t(1),
  ];
  const normalDiscard = t(1);

  function responseContext(): GameContext {
    const players = [createPlayer(0), createPlayer(1), createPlayer(2), createPlayer(3)];
    players[0].hand = normalHand;
    const table: TableState = {
      wall: [],
      discardZone: [normalDiscard],
      discardRecords: [{ playerId: 1, card: normalDiscard }],
      currentPhase: 'response',
      currentPlayer: 1,
      dealer: 0,
      turnCount: 1,
      lastDiscard: normalDiscard,
      lastDrawn: undefined,
      tongXingZheng: new Set(),
    };
    return { players, table };
  }

  it('碰牌不算通行证，小牌不能响应普通点炮胡', () => {
    const context = responseContext();
    context.players[0].hand = fixedMeldHand;
    context.players[0].pengArea = [T(2), T(2), T(2)];

    expect(hasTongXingZheng(context.players[0])).toBe(false);
    expect(getSpecialHu(0, context, {})).not.toContain('tong_xing_zheng');
    expect(getAvailableActions(context.players[0], context.table, context))
      .not.toContainEqual({ type: 'hu' });
  });

  it.each([
    ['暗杠', { type: 'an' as const, cards: [T(2), T(2), T(2), T(2)] }],
    ['放杠', { type: 'ming' as const, cards: [T(2), T(2), T(2), T(2)], fromPlayer: 2 as PlayerId }],
    ['补杠', { type: 'bu' as const, cards: [T(2), T(2), T(2), T(2)] }],
  ])('%s形成通行证，小牌可以响应普通点炮胡', (_, gangEntry) => {
    const context = responseContext();
    context.players[0].hand = fixedMeldHand;
    context.players[0].gangArea = [gangEntry];

    expect(hasTongXingZheng(context.players[0])).toBe(true);
    expect(getSpecialHu(0, context, {})).toContain('tong_xing_zheng');
    expect(getAvailableActions(context.players[0], context.table, context))
      .toContainEqual({ type: 'hu' });
  });

  it('没有碰杠区的小牌不能响应普通点炮胡', () => {
    const context = responseContext();

    expect(getAvailableActions(context.players[0], context.table, context))
      .not.toContainEqual({ type: 'hu' });
  });

  it('四组副露后的单张将牌判为单吊大牌，并排除大对子', () => {
    const context = responseContext();
    context.players[0].hand = [T(5)];
    context.players[0].pengArea = [
      w(1), w(1), w(1),
      w(2), w(2), w(2),
      t(3), t(3), t(3),
      T(4), T(4), T(4),
    ];
    context.table.lastDiscard = T(5);

    expect(getPatterns(context, 0, T(5))).toEqual(['dan_diao']);
    expect(getAvailableActions(context.players[0], context.table, context))
      .toContainEqual({ type: 'hu' });
  });

  it('单吊可与清一色同时成立，但仍不计大对子', () => {
    const context = responseContext();
    context.players[0].hand = [w(5)];
    context.players[0].pengArea = [
      w(1), w(1), w(1),
      w(2), w(2), w(2),
      w(3), w(3), w(3),
      w(4), w(4), w(4),
    ];

    expect(getPatterns(context, 0, w(5))).toEqual(['dan_diao', 'qing_yi_se']);
  });

  it('大牌无需通行证也可以点炮胡', () => {
    const context = responseContext();
    context.players[0].hand = [
      w(1), w(1), w(1),
      w(2), w(3), w(4),
      w(4), w(5), w(6),
      w(7), w(8), w(9),
      w(5),
    ];
    context.table.lastDiscard = w(5);

    expect(getAvailableActions(context.players[0], context.table, context))
      .toContainEqual({ type: 'hu' });
  });

  it('杠上炮和杀报胡的小牌无需通行证', () => {
    const gangShangPao = responseContext();
    gangShangPao.table.lastDiscardIsGangShangPao = true;
    expect(getAvailableActions(gangShangPao.players[0], gangShangPao.table, gangShangPao))
      .toContainEqual({ type: 'hu' });

    const shaBaoHu = responseContext();
    shaBaoHu.players[1].isBaoTing = true;
    expect(getAvailableActions(shaBaoHu.players[0], shaBaoHu.table, shaBaoHu))
      .toContainEqual({ type: 'hu' });
    expect(getPatterns(shaBaoHu, 0, normalDiscard, { dianPaoPlayer: 1 }))
      .toContain('sha_bao_hu');
  });

  it('抢杠胡属于豁免，无通行证的小牌也能胡', () => {
    const context = responseContext();

    expect(canPlayerDianPaoHu(context.players[0], normalDiscard, context, {
      isQiangGang: true,
      isGangShangPao: false,
      isShaBaoHu: false,
    })).toBe(true);
  });
});
