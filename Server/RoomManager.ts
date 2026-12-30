import { randomInt } from 'node:crypto';
import { GameRoom, type GameRoomOptions, type RoomConnection } from './GameRoom';

export class RoomManager {
  private readonly roomsByCode = new Map<string, GameRoom>();
  private readonly roomsById = new Map<string, GameRoom>();

  constructor(private readonly roomOptions: GameRoomOptions = {}) {}

  createRoom(connection: RoomConnection, nickname: string,
    rules?: Pick<GameRoomOptions, 'gameRules' | 'scoringRules' | 'chickenRules'>): GameRoom {
    if (this.roomsByCode.size >= 900000) throw new Error('房间号已满，请稍后再试');
    let roomCode = createRoomCode();
    while (this.roomsByCode.has(roomCode)) roomCode = createRoomCode();
    const room = new GameRoom(roomCode, connection, nickname, { ...this.roomOptions, ...rules });
    this.roomsByCode.set(roomCode, room);
    this.roomsById.set(room.roomId, room);
    return room;
  }

  getByCode(roomCode: string): GameRoom | undefined {
    return this.roomsByCode.get(normalizeRoomCode(roomCode));
  }

  getById(roomId: string): GameRoom | undefined {
    return this.roomsById.get(roomId);
  }

  disconnect(connectionId: string): void {
    for (const room of this.roomsById.values()) room.disconnect(connectionId);
  }

  deleteClosedRooms(): number {
    let deleted = 0;
    for (const [roomId, room] of this.roomsById) {
      if (room.getStatus() !== 'closed') continue;
      this.roomsById.delete(roomId);
      this.roomsByCode.delete(room.roomCode);
      deleted += 1;
    }
    return deleted;
  }
}



function createRoomCode(): string {
  return String(randomInt(100000, 1000000));
}

function normalizeRoomCode(roomCode: string): string {
  return /^\d{6}$/.test(roomCode.trim()) ? roomCode.trim() : '';
}
