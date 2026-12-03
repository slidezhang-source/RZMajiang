import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CHICKEN_RULES } from '@engine/config/chicken';
import { DEFAULT_SCORING_RULES } from '@engine/config/scoring';
import type { RoomStateView } from '../../../Server/protocol';
import OnlineLobbyPanel from './OnlineLobbyPanel';

const room: RoomStateView = {
  roomId: 'room-1',
  roomCode: 'ABC234',
  status: 'waiting',
  selfPlayerId: 0,
  roomRevision: 3,
  scoringRules: DEFAULT_SCORING_RULES,
  chickenRules: DEFAULT_CHICKEN_RULES,
  seats: [
    { playerId: 0, nickname: '房主', ready: false, connected: true, control: 'human', strategy: 'conservative', isHost: true },
    { playerId: 1, nickname: '人机B', ready: true, connected: false, control: 'bot', strategy: 'balanced', isHost: false },
    null,
    null,
  ],
};

const callbacks = {
  onCreateRoom: async () => {},
  onJoinRoom: async () => {},
  onReady: () => {},
  onAddBot: () => {},
  onRemoveBot: () => {},
  onSetSeatStrategy: () => {},
  onStart: () => {},
  onLeave: () => {},
  onBack: () => {},
};

describe('OnlineLobbyPanel', () => {
  it('房主可以添加、配置和移除人机玩家', () => {
    const html = renderToStaticMarkup(
      <OnlineLobbyPanel lobby={{ connected: true, reconnecting: false, room, error: null }} {...callbacks} />,
    );

    expect(html).toContain('添加人机');
    expect(html).toContain('人机B策略');
    expect(html).toContain('均衡');
    expect(html).toContain('>移除</button>');
  });

  it('非房主看不到人机管理控件', () => {
    const guestRoom: RoomStateView = { ...room, selfPlayerId: 1 };
    const html = renderToStaticMarkup(
      <OnlineLobbyPanel lobby={{ connected: true, reconnecting: false, room: guestRoom, error: null }} {...callbacks} />,
    );

    expect(html).not.toContain('添加人机');
    expect(html).not.toContain('人机B策略');
    expect(html).not.toContain('>移除</button>');
  });
});
