import { clampFloatPosition, DRAG_RETURN_MS, isDropAccepted, nextDragPhase, TOUCH_LIFT_OFFSET_PX } from './dragDiscard';
import styles from './PlayerHand.module.css';

export function startHandDrag(down: PointerEvent, tile: HTMLSpanElement, zone: HTMLElement,
  onEnd: (dragged: boolean, committed: boolean) => void) {
  const start = { x: down.clientX, y: down.clientY };
  const source = tile.getBoundingClientRect();
  const offset = down.pointerType === 'mouse'
    ? { x: start.x - source.left, y: start.y - source.top }
    : { x: source.width / 2, y: source.height / 2 + TOUCH_LIFT_OFFSET_PX };
  let zoneBottom: number;
  let accepted = false;
  let layer: HTMLSpanElement | undefined;
  const events = new AbortController();
  const options = { signal: events.signal };
  const translate = (x: number, y: number) => `translate3d(${x}px, ${y}px, 0)`;
  function move(event: PointerEvent) {
    if (event.pointerId !== down.pointerId) return;
    const current = { x: event.clientX, y: event.clientY };
    if (!layer) {
      if (nextDragPhase('armed', { type: 'pointermove', start, current }) !== 'dragging') return;
      tile.setPointerCapture?.(down.pointerId);
      zoneBottom = zone.getBoundingClientRect().bottom;
      layer = document.createElement('span');
      layer.dataset.tileSrc = tile.dataset.tileSrc;
      layer.style.setProperty('--tile-art', tile.style.getPropertyValue('--tile-art'));
      layer.setAttribute('aria-hidden', 'true');
      layer.className = styles.dragLayer;
      layer.dataset.dragLayer = 'true';
      layer.dataset.dragPhase = 'dragging';
      layer.style.width = source.width + 'px';
      layer.style.height = source.height + 'px';
      tile.dataset.dragging = 'true';
      document.body.append(layer);
    }
    if (event.cancelable) event.preventDefault();
    const pos = clampFloatPosition({ x: current.x - offset.x, y: current.y - offset.y }, source,
      { width: innerWidth, height: innerHeight });
    layer.style.transform = translate(pos.x, pos.y);
    accepted = isDropAccepted(pos.y, source.height, zoneBottom);
    zone.dataset.dropActive = String(accepted);
  }
  function finish(commit = false, reset = false) {
    if (events.signal.aborted) return;
    events.abort();
    if (tile.hasPointerCapture?.(down.pointerId)) tile.releasePointerCapture(down.pointerId);
    delete zone.dataset.dropActive;
    delete tile.dataset.dragging;
    if (layer && !commit && !reset && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const returning = layer;
      returning.dataset.dragPhase = 'cancelled';
      returning.style.transition = `transform ${DRAG_RETURN_MS}ms ease-out`;
      returning.style.transform = translate(source.left, source.top);
      window.setTimeout(() => returning.remove(), DRAG_RETURN_MS);
    } else layer?.remove();
    onEnd(Boolean(layer), commit);
  }
  window.addEventListener('pointermove', move, { ...options, passive: false });
  window.addEventListener('pointerup', e => {
    if (e.pointerId === down.pointerId) finish(accepted);
  }, options);
  window.addEventListener('pointercancel', e => { if (e.pointerId === down.pointerId) finish(); }, options);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); }, options);
  window.addEventListener('blur', () => finish(), options);
  window.addEventListener('resize', () => finish(), options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, options);
  return () => finish(false, true);
}
