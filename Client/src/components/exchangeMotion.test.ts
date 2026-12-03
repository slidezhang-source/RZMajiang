import {describe,it,expect} from 'vitest';
import {exchangeHandLayout} from './exchangeMotion';
import type {Card} from '@engine/types/card';

describe('换入牌插入位置',()=>{
  it('重复牌保留各自身份，新牌按牌序插入且不丢牌',()=>{
    const kept:Card[]=[{suit:'wan',rank:1},{suit:'wan',rank:3},{suit:'tong',rank:8}];
    const incoming:Card[]=[{suit:'wan',rank:1},{suit:'wan',rank:2}];
    const layout=exchangeHandLayout(kept,incoming);
    expect(layout.map(e=>e.card.rank)).toEqual([1,1,2,3,8]);
    expect(layout.filter(e=>e.incoming).map(e=>e.to)).toEqual([1,2]);
    expect(new Set(layout.map(e=>e.id)).size).toBe(5);
    expect(kept).toHaveLength(3);
    expect(incoming).toHaveLength(2);
  });
});
