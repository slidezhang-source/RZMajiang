import { describe, expect, it } from 'vitest';
import type { Action } from '@engine/types/action';
import { getActionRequestRoute, shouldPresentHumanActionRequest } from './actionRequestRouting';

const configuredAgents = new Set([1, 2, 3] as const);

describe('玩家动作请求路由', () => {
  it('托管开启后把玩家出牌和响应决策都交给 Agent', () => {
    const discard: Action[] = [{ type: 'discard', card: { suit: 'wan', rank: 3 } }];
    const response: Action[] = [
      { type: 'peng', discard: { suit: 'wan', rank: 3 } },
      { type: 'pass' },
    ];

    expect(getActionRequestRoute(0, 0, discard, configuredAgents, true)).toBe('agent');
    expect(getActionRequestRoute(0, 0, response, configuredAgents, true)).toBe('agent');
  });

  it('托管关闭时保留玩家人工决策', () => {
    expect(getActionRequestRoute(
      0,
      0,
      [{ type: 'hu' }, { type: 'pass' }],
      configuredAgents,
      false,
    )).toBe('human');
  });

  it('只有过牌时仍由客户端自动响应，不请求 Agent', () => {
    expect(getActionRequestRoute(0, 0, [{ type: 'pass' }], configuredAgents, true)).toBe('auto-pass');
  });

  it('其他座位继续按 Agent 配置路由', () => {
    const discard: Action[] = [{ type: 'discard', card: { suit: 'tong', rank: 8 } }];
    expect(getActionRequestRoute(1, 0, discard, configuredAgents, false)).toBe('agent');
    expect(getActionRequestRoute(1, 0, discard, new Set(), false)).toBe('ignore');
  });

  it('按 selfPlayerId 识别当前客户端玩家', () => {
    const discard: Action[] = [{ type: 'discard', card: { suit: 'tong', rank: 8 } }];
    expect(getActionRequestRoute(2, 2, discard, configuredAgents, false)).toBe('human');
    expect(getActionRequestRoute(2, 2, discard, configuredAgents, true)).toBe('agent');
    expect(getActionRequestRoute(0, 2, discard, new Set([0]), false)).toBe('agent');
  });

  it('不会让旧决策或已开启托管的人工提示从事件队列重新出现', () => {
    expect(shouldPresentHumanActionRequest(8, 8, false)).toBe(true);
    expect(shouldPresentHumanActionRequest(7, 8, false)).toBe(false);
    expect(shouldPresentHumanActionRequest(8, 8, true)).toBe(false);
  });
});
