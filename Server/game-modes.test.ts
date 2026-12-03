import {describe,it,expect,vi,afterEach} from 'vitest';
import {GameRoom, type RoomConnection} from './GameRoom';
import {RoomManager} from './RoomManager';
import type {ServerMessageEnvelope, PlayerGameView, RoomStateView} from './protocol';
import {validateGameRules} from '../Engine/config/game';
class Connection implements RoomConnection {
 messages:ServerMessageEnvelope[]=[];constructor(readonly id:string){}send(m:ServerMessageEnvelope){this.messages.push(m);}
 latest(type:string){return this.messages.findLast(m=>m.type===type)?.payload;}
}
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();});
describe('联机人数与六位房间号',()=>{
 it('生成六位纯数字，保留字符串身份和加入查询',()=>{
  const manager=new RoomManager();const seen=new Set();
  for(let i=0;i<120;i++){const room=manager.createRoom(new Connection(`${i}`),'host');expect(room.roomCode).toMatch(/^[1-9]\d{5}$/);expect(seen.has(room.roomCode)).toBe(false);seen.add(room.roomCode);expect(manager.getByCode(` ${room.roomCode} `)).toBe(room);}
  expect(manager.getByCode('ABC123')).toBeUndefined();
 });
 for(const mode of ['two','three'] as const) it(`${mode} 准备、开局、公平视图与重连`,()=>{
  vi.useFakeTimers();const n=mode==='two'?2:3;const cs=Array.from({length:n},(_,i)=>new Connection(`c${i}`));
  const room=new GameRoom('123456',cs[0],'host');room.setReady(0,true);
  room.setGameRules(0,{...validateGameRules(),mode,missingSuit:true,allowedSuits:['wan','tong']});
  expect((cs[0].latest('room_state') as RoomStateView).seats).toHaveLength(n);
  expect((cs[0].latest('room_state') as RoomStateView).seats[0]?.ready).toBe(false);
  const bindings=cs.slice(1).map((c,i)=>room.join(c,`p${i}`));
  expect(()=>room.join(new Connection('extra'),'extra')).toThrow('房间已满');
  expect(()=>room.setGameRules(1,validateGameRules())).toThrow();
  for(let i=0;i<n;i++) room.setReady(i as 0|1|2,true);
  room.startGame(0);
  for(const c of cs){const view=c.latest('state_sync') as PlayerGameView;expect(view.opponents).toHaveLength(n-1);expect(view.gameRules?.mode).toBe(mode);expect(view.self.hand.every(c=>c.suit!=='tiao')).toBe(true);expect(JSON.stringify(view.opponents)).not.toContain('"hand":');}
  room.disconnect(cs[1].id);const resumed=new Connection('resumed');room.resume(resumed,bindings[0].resumeToken);
  expect((resumed.latest('state_sync') as PlayerGameView).gameRules?.mode).toBe(mode);
  expect(()=>room.setGameRules(0,validateGameRules())).toThrow();
 });
 it('不能缩容挤掉已入座玩家，扩容补充空位',()=>{
  const c=new Connection('host');const room=new GameRoom('123456',c,'host');
  room.addBot(0,'conservative');room.addBot(0,'conservative');room.addBot(0,'conservative');
  expect(()=>room.setGameRules(0,{...validateGameRules(),mode:'two'})).toThrow();
  room.removeBot(0,3);room.removeBot(0,2);room.setGameRules(0,{...validateGameRules(),mode:'two'});
  room.setGameRules(0,validateGameRules());expect((c.latest('room_state') as RoomStateView).seats).toHaveLength(4);
 });
});
