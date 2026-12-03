/**
 * 状态机 - 游戏阶段流转
 * 纯函数：输入当前状态+动作，输出下一阶段和副作用
 */

import type { Action } from '../types/action';
import type { Phase, PlayerId } from '../types/game';

/** 副作用描述 */
export type SideEffect =
  | { type: 'draw'; player: PlayerId }
  | { type: 'replace_draw'; player: PlayerId }
  | { type: 'next_turn'; player: PlayerId }
  | { type: 'settlement' }
  | { type: 'liuju_settlement' }
  | { type: 'game_over' }
  | { type: 'none' };

/** 状态转移结果 */
export interface TransitionResult {
  nextPhase: Phase;
  sideEffects: SideEffect[];
  /** 下一个当前玩家 */
  nextPlayer?: PlayerId;
}

/** 下一个玩家（逆时针） */
export function nextPlayer(current: PlayerId, ids: readonly PlayerId[] = [0, 1, 2, 3]): PlayerId {
  return ids[(ids.indexOf(current) + 1) % ids.length];
}

/**
 * 状态转移函数
 * @param phase 当前阶段
 * @param currentPlayer 当前回合玩家
 * @param action 当前玩家执行的动作
 * @param wallEmpty 牌墙是否已空
 * @param responseResolved 响应阶段：是否已裁决（胡>杠>碰优先级完成）
 */
export function transition(
  phase: Phase,
  currentPlayer: PlayerId,
  action: Action,
  wallEmpty: boolean,
  responseResolved?: {
    winner?: { player: PlayerId; action: Action };
  },
  ids: readonly PlayerId[] = [0, 1, 2, 3],
): TransitionResult {
  switch (phase) {
    case 'exchange':
      // Four-party atomic resolution is coordinated by GameEngine, never by one action.
      return {nextPhase:'exchange',sideEffects:[{type:'none'}]};
    case 'idle':
      return {
        nextPhase: 'deal',
        sideEffects: [{ type: 'none' }],
      };

    case 'deal':
      // 发牌完成后，庄家摸牌
      return {
        nextPhase: 'draw',
        sideEffects: [{ type: 'draw', player: currentPlayer }],
        nextPlayer: currentPlayer,
      };

    case 'draw': {
      if (wallEmpty) {
        // 牌墙空 → 流局
        return {
          nextPhase: 'settlement',
          sideEffects: [{ type: 'liuju_settlement' }],
        };
      }
      // 摸牌后 → 出牌阶段
      return {
        nextPhase: 'discard',
        sideEffects: [{ type: 'none' }],
        nextPlayer: currentPlayer,
      };
    }

    case 'discard': {
      switch (action.type) {
        case 'discard':
          // 正常出牌 → 响应阶段
          return {
            nextPhase: 'response',
            sideEffects: [{ type: 'none' }],
            nextPlayer: currentPlayer,
          };

        case 'an_gang': {
          // 暗杠 → 补摸
          if (wallEmpty) {
            return {
              nextPhase: 'settlement',
              sideEffects: [{ type: 'liuju_settlement' }],
            };
          }
          return {
            nextPhase: 'draw',
            sideEffects: [{ type: 'replace_draw', player: currentPlayer }],
            nextPlayer: currentPlayer,
          };
        }

        case 'bu_gang': {
          // 补杠 → 补摸
          if (wallEmpty) {
            return {
              nextPhase: 'settlement',
              sideEffects: [{ type: 'liuju_settlement' }],
            };
          }
          return {
            nextPhase: 'draw',
            sideEffects: [{ type: 'replace_draw', player: currentPlayer }],
            nextPlayer: currentPlayer,
          };
        }

        case 'hu': {
          // 自摸胡 → 结算
          return {
            nextPhase: 'settlement',
            sideEffects: [{ type: 'settlement' }],
          };
        }

        case 'bao_ting': {
          // 报听与首次弃牌是同一动作，之后进入响应阶段。
          return {
            nextPhase: 'response',
            sideEffects: [{ type: 'none' }],
            nextPlayer: currentPlayer,
          };
        }

        default:
          return {
            nextPhase: 'discard',
            sideEffects: [{ type: 'none' }],
            nextPlayer: currentPlayer,
          };
      }
    }

    case 'response': {
      // 响应裁决
      if (responseResolved?.winner) {
        const { player: winner, action: winningAction } = responseResolved.winner;

        switch (winningAction.type) {
          case 'hu': {
            // 胡 → 结算
            return {
              nextPhase: 'settlement',
              sideEffects: [{ type: 'settlement' }],
            };
          }

          case 'peng': {
            // 碰 → 轮到碰的玩家出牌
            return {
              nextPhase: 'discard',
              sideEffects: [{ type: 'none' }],
              nextPlayer: winner,
            };
          }

          case 'ming_gang': {
            // 明杠 → 补摸
            if (wallEmpty) {
              return {
                nextPhase: 'settlement',
                sideEffects: [{ type: 'liuju_settlement' }],
              };
            }
            return {
              nextPhase: 'draw',
              sideEffects: [{ type: 'replace_draw', player: winner }],
              nextPlayer: winner,
            };
          }

          default:
            break;
        }
      }

      // 无人响应 → 下家摸牌
      const next = nextPlayer(currentPlayer, ids);
      if (wallEmpty) {
        return {
          nextPhase: 'settlement',
          sideEffects: [{ type: 'liuju_settlement' }],
        };
      }
      return {
        nextPhase: 'draw',
        sideEffects: [{ type: 'draw', player: next }],
        nextPlayer: next,
      };
    }

    case 'settlement':
      return {
        nextPhase: 'idle',
        sideEffects: [{ type: 'game_over' }],
      };

    default:
      return {
        nextPhase: 'idle',
        sideEffects: [{ type: 'none' }],
      };
  }
}
