import {describe,it,expect} from 'vitest';
import {GameSession} from './GameSession';
import {GameRoom,type RoomConnection} from './GameRoom';
import type {DecisionSnapshot} from '../Engine/types/snapshot';
import type {PlayerId} from '../Engine/types/game';
import type {ProjectedGameEvent,PlayerGameView,ServerMessageEnvelope} from './protocol';

describe('联机换牌',()=>{
  it('各家私有牌面、重连等待状态、重复提交和最终庄家决定',()=>{
    const decisions=new Map<PlayerId,DecisionSnapshot>();
    const events=new Map<PlayerId,ProjectedGameEvent[]>();
    const views=new Map<PlayerId,PlayerGameView>();
    const session=new GameSession({playerIds:()=>[0,1,2,3],
      sendGameEvent:(id,e)=>events.set(id,[...(events.get(id)??[]),e]),
      sendState:(id,v)=>views.set(id,v),decisionRequired:s=>{decisions.set(s.playerId,s);}},
      {openingExchange:{mode:'equal',count:3,sameSuit:true,source:'players'}});
    session.start(24);
    const dealer=views.get(0)!.dealer;
    const order=([0,1,2,3] as PlayerId[]).filter(id=>id!==dealer).concat(dealer);
    for(const [i,id] of order.entries()){
      const d=decisions.get(id)!;
      expect(d.phase).toBe('exchange');
      expect(session.submitAction(id,d.decisionId,{type:'pass'}).accepted).toBe(false);
      expect(session.getPendingDecision(id)?.decisionId).toBe(d.decisionId);
      expect(session.submitAction(id,d.decisionId,d.availableActions[0]).accepted).toBe(true);
      expect(session.submitAction(id,d.decisionId,d.availableActions[0]).accepted).toBe(false);
      if(i<3){
        expect(session.getPlayerView(id).openingExchange?.submitted).toContain(id);
        expect(session.getPlayerView(id).pendingDecision).toBeNull();
      }
    }
    expect(session.getPendingDecision(dealer)?.phase).toBe('discard');
    for(const id of order){
      const view=session.getPlayerView(id);
      expect(view.openingExchange).toBeUndefined();expect(view.phase).toBe('discard');
      expect(JSON.stringify(view.opponents)).not.toContain('"hand":');
      const result=events.get(id)!.find(e=>e.type==='exchange_resolved')!;
      expect(result).toMatchObject({type:'exchange_resolved',counts:{0:3,1:3,2:3,3:3}});
      if(result.type==='exchange_resolved'){
        expect(result.incoming).toHaveLength(3);expect(result.outgoing).toHaveLength(3);
        expect(Object.keys(result).sort()).toEqual(['counts','direction','incoming','outgoing','source','type']);
      }
    }
  });
  it('只允许房主在开局前配置并清除准备状态',()=>{
    const messages:ServerMessageEnvelope[]=[];
    const connection=(id:string):RoomConnection=>({id,send:m=>messages.push(m)});
    const room=new GameRoom('EX1234',connection('a'),'房主',{decisionTimeoutMs:60000,disconnectGraceMs:0});
    room.join(connection('b'),'B');room.addBot(0,'conservative');room.addBot(0,'high_variance');
    room.setReady(0,true);room.setReady(1,true);
    expect(()=>room.setExchangeRules(1,null)).toThrow();
    expect(()=>room.setExchangeRules(0,{mode:'equal',count:6,sameSuit:true,source:'wall'})).toThrow();
    room.setExchangeRules(0,{mode:'free',maxCount:3,sameSuit:false,source:'wall'});
    expect(()=>room.startGame(0)).toThrow();
    room.setReady(0,true);room.setReady(1,true);room.startGame(0);
    expect(()=>room.setExchangeRules(0,null)).toThrow();
  });
});
