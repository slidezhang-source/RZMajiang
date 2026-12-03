export type DragPhase = 'idle' | 'armed' | 'dragging' | 'cancelled' | 'committed';
export interface Point { x: number; y: number }
export interface Rect { left: number; top: number; right: number; bottom: number }
interface Size { width: number; height: number }
export const DRAG_START_THRESHOLD_PX = 8;
export const CLICK_SUPPRESS_AFTER_DRAG_MS = 400;
export const TOUCH_LIFT_OFFSET_PX = 48;
export const DRAG_RETURN_MS = 120;
export const FLOAT_MARGIN_PX = 8;

export function exceedsDragThreshold(start: Point, current: Point) {
  return Math.hypot(current.x - start.x, current.y - start.y) >= DRAG_START_THRESHOLD_PX;
}

export function isDropAccepted(floatTop: number, tileHeight: number, zoneBottom: number) {
  return floatTop + tileHeight < zoneBottom;
}

export function isPointInsideRect({ x, y }: Point, r: Rect) {
  return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
}

export function clampFloatPosition(pointer: Point, tile: Size, viewport: Size): Point {
  const clamp = (value: number, available: number) =>
    Math.max(FLOAT_MARGIN_PX, Math.min(value, available - FLOAT_MARGIN_PX));
  return { x: clamp(pointer.x, viewport.width - tile.width), y: clamp(pointer.y, viewport.height - tile.height) };
}

type DragEvent = { type: 'pointerdown' } | { type: 'pointermove'; start: Point; current: Point }
  | { type: 'pointerup'; insideZone: boolean }
  | { type: 'pointercancel' | 'escape' | 'blur' | 'hidden' | 'resize' | 'reset' };

export function nextDragPhase(phase: DragPhase, event: DragEvent): DragPhase {
  if (event.type === 'reset') return 'idle';
  switch (event.type) {
    case 'pointerdown': return phase === 'idle' ? 'armed' : phase;
    case 'pointermove': return phase === 'armed' && exceedsDragThreshold(event.start, event.current) ? 'dragging' : phase;
    case 'pointerup': return phase === 'dragging' ? (event.insideZone ? 'committed' : 'cancelled') : 'idle';
    default: return phase === 'dragging' ? 'cancelled' : 'idle';
  }
}
