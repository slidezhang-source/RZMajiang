import type { Action } from '@engine/types/action';
import { createClientId } from '../utils/createClientId';
import {
  ONLINE_PROTOCOL_VERSION,
  type ClientCommandType,
  type ServerMessageEnvelope,
  type SubmitActionPayload,
} from '../../../Server/protocol';

export interface OnlineGameClientHandlers {
  onMessage(message: ServerMessageEnvelope): void;
  onConnectionChange(connected: boolean): void;
}

export class OnlineGameClient {
  private socket: WebSocket | null = null;
  private openPromise: Promise<void> | null = null;

  constructor(private readonly handlers: OnlineGameClientHandlers) {}

  connect(): Promise<void> {
    if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve();
    if (this.openPromise) return this.openPromise;
    this.openPromise = new Promise((resolve, reject) => {
      const socket = new WebSocket(onlineWebSocketUrl());
      this.socket = socket;
      socket.addEventListener('open', () => {
        this.openPromise = null;
        this.handlers.onConnectionChange(true);
        resolve();
      }, { once: true });
      socket.addEventListener('message', event => {
        try {
          const message=JSON.parse(String(event.data)) as ServerMessageEnvelope;
          if(message.protocolVersion!==ONLINE_PROTOCOL_VERSION){
            this.handlers.onMessage({...message,type:'error',payload:{code:'PROTOCOL_MISMATCH',message:'联机服务版本不匹配，请同步部署客户端和服务器'}});
            return;
          }
          this.handlers.onMessage(message);
        } catch {
          // 无法解析的服务端消息不进入状态层，等待后续 state_sync 修复。
        }
      });
      socket.addEventListener('close', () => {
        this.openPromise = null;
        if (this.socket === socket) this.socket = null;
        this.handlers.onConnectionChange(false);
      });
      socket.addEventListener('error', () => {
        if (socket.readyState !== WebSocket.OPEN) reject(new Error('无法连接联机服务'));
      }, { once: true });
    });
    return this.openPromise;
  }

  send<T>(type: ClientCommandType, payload: T, roomId?: string): string {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw new Error('联机服务尚未连接');
    }
    const commandId = createClientId();
    this.socket.send(JSON.stringify({
      protocolVersion: ONLINE_PROTOCOL_VERSION,
      type,
      commandId,
      ...(roomId ? { roomId } : {}),
      payload,
    }));
    return commandId;
  }

  submitAction(roomId: string, decisionId: number, gameRevision: number, action: Action): string {
    const payload: SubmitActionPayload = {
      decisionId,
      observedGameRevision: gameRevision,
      action,
    };
    return this.send('submit_action', payload, roomId);
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
    this.openPromise = null;
  }
}

function onlineWebSocketUrl(): string {
  const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${window.location.host}/game-ws`;
}
