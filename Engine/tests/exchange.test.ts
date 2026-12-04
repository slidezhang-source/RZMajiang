import { describe,it,expect } from 'vitest';
import { GameEngine } from '../engine';
import { allCards,cardKey } from '../types/card';
import { defaultExchangeCards,validateOpeningExchange, type OpeningExchangeRules } from '../config/exchange';
import type { PlayerId } from '../types/game';
import type { GameEvent } from '../types/event';
import { chooseExchange } from '../agent/exchange';
import type { DecisionSnapshot } from '../types/snapshot';

describe('开局换牌',()=>{
  it('校验同色上限、自由数量与来源',()=>{
    expect(validateOpeningExchange(undefined)).toBeNull();
    expect(()=>validateOpeningExchange({mode:'equal',count:6,sameSuit:true,source:'wall'})).toThrow();
    expect(()=>validateOpeningExchange({mode:'free',maxCount:3,sameSuit:false,source:'players'})).toThrow();
    for(const count of [0,14,1.5,NaN])expect(()=>validateOpeningExchange({mode:'equal',count,sameSuit:false,source:'wall'})).toThrow();
  });
  for(const rules of [
    {mode:'equal',count:5,sameSuit:true,source:'players'},
    {mode:'equal',count:13,sameSuit:false,source:'wall'},
    {mode:'free',maxCount:14,sameSuit:false,source:'wall'},
  ] satisfies OpeningExchangeRules[])it(`原子换牌与守恒 ${JSON.stringify(rules)}`,()=>{
    const run=(order:PlayerId[])=>{
      const e=new GameEngine({openingExchange:rules});let resolved:Extract<GameEvent,{type:'exchange:resolved'}>|undefined;
      e.on('exchange:resolved',(event)=>{resolved=event;});e.start({seed:17,humanSeat:1,dealer:0});
      const before=structuredClone(e.getContext());
      expect(before.table.currentPhase).toBe('exchange');
      expect(e.play(0,{type:'pass'}).accepted).toBe(false);
      expect(e.play(0,{type:'exchange',cards:[{suit:'wan',rank:0}]}).accepted).toBe(false);
      expect(e.getContext()).toEqual(before);
      order.forEach((id,i)=>{
        const cards=rules.mode==='free'?before.players[id].hand:defaultExchangeCards(before.players[id].hand,rules);
        expect(e.play(id,{type:'exchange',cards}).accepted).toBe(true);
        if(i<3){expect(e.getPlayer(id).hand).toEqual(before.players[id].hand);expect(e.play(id,{type:'exchange',cards}).reason).toBe('already_responded');}
      });
      expect(e.getContext().table.currentPhase).toBe('discard');
      expect(e.getContext().table.turnCount).toBe(1);
      expect(e.getContext().table.wall).toHaveLength(55);
      expect(e.getContext().players.map(p=>p.hand.length)).toEqual([14,13,13,13]);
      expect([...e.getContext().table.wall,...e.getContext().players.flatMap(p=>p.hand)].map(cardKey).sort()).toEqual(allCards().map(cardKey).sort());
      expect(resolved).toBeDefined();
      if(rules.source==='wall'){
        const count=Object.values(resolved!.incoming).flat().length;
        expect(Object.values(resolved!.incoming).flat().map(cardKey).sort()).toEqual(before.table.wall.slice(-count).map(cardKey).sort());
      }
      return e.getContext();
    };
    expect(run([0,1,2,3])).toEqual(run([3,1,0,2]));
  });
  it('三种方向都将每家换出牌完整交给对应座位',()=>{
    const directions=new Set<number>();
    for(let seed=0;seed<24;seed++) {
      const rules:OpeningExchangeRules={mode:'equal',count:3,sameSuit:false,source:'players'};
      const engine=new GameEngine({openingExchange:rules});
      let result:Extract<GameEvent,{type:'exchange:resolved'}>|undefined;
      engine.on('exchange:resolved',event=>{result=event;});
      // @ts-expect-error Preserve the original out-of-range seat in this runtime fixture.
      engine.start({seed,humanSeat:0});
      for(const id of [0,1,2,3] as PlayerId[]) engine.play(id,{type:'exchange',cards:defaultExchangeCards(engine.getPlayer(id).hand,rules)});
      directions.add(result!.direction!);
      for(const id of [0,1,2,3] as PlayerId[]) {
        const target=((id+result!.direction!+4)%4) as PlayerId;
        expect(result!.incoming[target]).toEqual(result!.outgoing[id]);
      }
    }
    expect([...directions].sort()).toEqual([-1,1,2]);
  });
  it('自由零上限与未配置完全相同',()=>{
    const a=new GameEngine(),b=new GameEngine({openingExchange:{mode:'free',maxCount:0,sameSuit:true,source:'wall'}});
    a.start({seed:1,humanSeat:1});b.start({seed:1,humanSeat:1});expect(b.getContext()).toEqual(a.getContext());
  });
  it('两种策略返回确定的合法换牌且只依赖本人快照',()=>{
    const rules:OpeningExchangeRules={mode:'equal',count:3,sameSuit:true,source:'wall'};
    const e=new GameEngine({openingExchange:rules});let snapshot:DecisionSnapshot;
    e.on('action:request',(event)=>{if(event.player===0)snapshot=event.snapshot;});
    e.start({seed:14,humanSeat:1,dealer:0});
    for(const profile of ['conservative','high_variance'] as const){
      const result=chooseExchange(snapshot!,profile);expect(result).toEqual(chooseExchange(snapshot!,profile));
      expect(result.action.cards).toHaveLength(3);
    }
    expect(e.play(0,chooseExchange(snapshot!,'conservative').action).accepted).toBe(true);
  });
});
