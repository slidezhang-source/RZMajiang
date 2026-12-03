import { describe, expect, it } from 'vitest';
import { clampFloatPosition, exceedsDragThreshold, isDropAccepted, isPointInsideRect, nextDragPhase } from './dragDiscard';

describe('drag to discard', () => {
  const start = { x: 0, y: 0 };
  it.each([7.9, 8, 8.1])('applies the inclusive movement threshold at %s', x => {
    expect(exceedsDragThreshold(start, { x, y: 0 })).toBe(x >= 8);
  });
  it.each([[0,0,true],[10,0,false],[0,10,false],[10,10,false],[0,5,true],[5,0,true],[10,5,false],[5,10,false]] as const)(
    'checks edge (%s,%s)', (x,y,expected) => {
      expect(isPointInsideRect({x,y}, {left:0,top:0,right:10,bottom:10})).toBe(expected);
    });
  it.each([[-10,-10,8,8],[100,-10,72,8],[-10,100,8,62],[100,100,72,62]])('clamps (%s,%s)', (x,y,left,top) => {
    expect(clampFloatPosition({x,y},{width:20,height:30},{width:100,height:100})).toEqual({x:left,y:top});
  });
  it('arms, tracks, drops, cancels and invalidates a gesture', () => {
    expect(nextDragPhase('idle',{type:'pointerdown'})).toBe('armed');
    expect(nextDragPhase('armed',{type:'pointerup',insideZone:false})).toBe('idle');
    for (const x of [7,8]) {
      const move = {type:'pointermove' as const,start,current:{x,y:0}};
      expect(nextDragPhase('armed',move)).toBe(x < 8 ? 'armed' : 'dragging');
      expect(nextDragPhase('dragging',move)).toBe('dragging');
    }
    for (const insideZone of [true,false]) {
      expect(nextDragPhase('dragging',{type:'pointerup',insideZone})).toBe(insideZone ? 'committed' : 'cancelled');
    }
    for (const type of ['pointercancel','escape','blur','hidden','resize'] as const) {
      expect(nextDragPhase('dragging',{type})).toBe('cancelled');
    }
    expect(nextDragPhase('dragging',{type:'reset'})).toBe('idle');
  });
});

describe('isDropAccepted（任意横向位置使用相同基准线）', () => {
  it.each([
    [79, true], [80, false], [81, false],
  ] as const)('浮层顶部 %i、牌高 20、基准线 100 → %s', (top, accepted) => {
    expect(isDropAccepted(top, 20, 100)).toBe(accepted);
  });
});
