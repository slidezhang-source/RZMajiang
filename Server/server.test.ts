import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createChickenRules } from '../Engine/config/chicken';
import { DEFAULT_GAME_RULES } from '../Engine/config/game';
import { createScoringRules } from '../Engine/config/scoring';
import { createOnlineServer, type OnlineServerHandle } from './server';
import {
  ONLINE_PROTOCOL_VERSION,
  SUPPORTED_CLIENT_COMMANDS,
  type ServerMessageEnvelope,
} from './protocol';

let activeServer: OnlineServerHandle | null = null;

afterEach(async () => {
  await activeServer?.close();
  activeServer = null;
});

describe('online WebSocket gateway', () => {
  it('建房与整套修改使用同一份规则，校验失败不改变房间', async () => {
    activeServer = createOnlineServer({ host: '127.0.0.1', port: 0, allowedOrigins: [] });
    const address = await activeServer.listen();
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}${address.path}`);
    const messages: ServerMessageEnvelope[] = [];
    socket.on('message', raw => messages.push(JSON.parse(raw.toString())));
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });
    const send = (type: string, payload: unknown) => socket.send(JSON.stringify({
      protocolVersion: ONLINE_PROTOCOL_VERSION, commandId: String(messages.length), type, payload,
    }));
    const rules = { ...DEFAULT_GAME_RULES, mode: 'three', baoTing: false };
    const scoringRules = createScoringRules({ fixedScores: { qing_long_qi: 88 } });
    const chickenRules = createChickenRules({ enabled: { followChong: true } });
    send('create_room', { nickname: '房主', rules, scoringRules, chickenRules });
    await waitUntil(() => messages.some(message => message.type === 'room_state'));
    expect(messages.at(-1)?.payload).toMatchObject({ gameRules: rules, scoringRules, chickenRules });
    send('set_game_rules', { rules: DEFAULT_GAME_RULES, scoringRules: createScoringRules(), chickenRules: {} });
    await waitUntil(() => messages.some(message => message.type === 'error'));
    send('request_sync', {});
    await waitUntil(() => messages.filter(message => message.type === 'room_state').length === 2);
    expect(messages.at(-1)?.payload).toMatchObject({ gameRules: rules, scoringRules, chickenRules });
    send('set_game_rules', { rules: DEFAULT_GAME_RULES, scoringRules: createScoringRules(), chickenRules: createChickenRules() });
    await waitUntil(() => messages.filter(message => message.type === 'room_state').length === 3);
    expect(messages.at(-1)?.payload).toMatchObject({
      gameRules: DEFAULT_GAME_RULES, scoringRules: createScoringRules(), chickenRules: createChickenRules(),
    });
    socket.close();
  });

  it('通过健康检查暴露运行版本与支持的命令', async () => {
    activeServer = createOnlineServer({ host: '127.0.0.1', port: 0, allowedOrigins: [] });
    const address = await activeServer.listen();

    const response = await fetch(`http://127.0.0.1:${address.port}${address.path}`);
    const health = await response.json() as {
      ok: boolean;
      service: string;
      protocolVersion: number;
      supportedCommands: string[];
    };

    expect(response.status).toBe(200);
    expect(health).toMatchObject({
      ok: true,
      service: 'rzmajiang-online',
      protocolVersion: ONLINE_PROTOCOL_VERSION,
    });
    expect(health.supportedCommands).toEqual(SUPPORTED_CLIENT_COMMANDS);
    expect(health.supportedCommands).toContain('add_bot');
  });

  it('通过真实 WebSocket 创建房间并返回绑定信息', async () => {
    const scoringRules = createScoringRules({ patternScores: { da_dui_zi: 37 } });
    const chickenRules = createChickenRules({ enabled: { changJi: false, fanPaiJi: false } });
    activeServer = createOnlineServer({ host: '127.0.0.1', port: 0, allowedOrigins: [] }, { scoringRules, chickenRules });
    const address = await activeServer.listen();
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}${address.path}`);
    const messages: ServerMessageEnvelope[] = [];
    socket.on('message', raw => messages.push(JSON.parse(raw.toString()) as ServerMessageEnvelope));
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });

    socket.send(JSON.stringify({
      protocolVersion: ONLINE_PROTOCOL_VERSION,
      type: 'create_room',
      commandId: 'create-1',
      payload: { nickname: '测试玩家' },
    }));
    await waitUntil(() => messages.some(message => message.type === 'room_state'));

    const binding = messages.find(message => message.type === 'room_created')!;
    const roomState = messages.find(message => message.type === 'room_state')!;
    expect(binding.payload).toMatchObject({ selfPlayerId: 0 });
    expect((binding.payload as { resumeToken: string }).resumeToken.length).toBeGreaterThan(20);
    expect(roomState.payload).toMatchObject({ status: 'waiting', selfPlayerId: 0, scoringRules, chickenRules });
    expect(roomState.protocolVersion).toBe(2);
    socket.close();
  });
});

async function waitUntil(predicate: () => boolean): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error('等待 WebSocket 消息超时');
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}
