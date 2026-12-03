import { discardExitDuration } from './discardHandoff';

interface TileRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function readTileRect(element: HTMLElement): TileRect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2, width, height };
}

function sameRect(a: TileRect | undefined, b: TileRect): boolean {
  return Boolean(a && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);
}

export function animateDiscardHandoff(
  motion: HTMLDivElement,
  image: HTMLImageElement,
  target: () => HTMLImageElement | null,
  sideways: boolean,
  finish: () => void,
): () => void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = discardExitDuration(reducedMotion);
  if (reducedMotion) {
    const timer = window.setTimeout(finish, duration);
    return () => window.clearTimeout(timer);
  }

  const anchor = motion.parentElement!;
  let current = readTileRect(image);
  let from = current;
  let destination: TileRect | undefined;
  const startedAt = performance.now();
  const endsAt = startedAt + duration;
  let segmentStart = startedAt;
  let landed = false;

  // 先取等待动画当下的实际位置，再接管同一个节点的 transform。
  motion.style.animation = 'none';
  const place = (rect: TileRect) => {
    const base = readTileRect(anchor);
    const width = sideways ? base.height : base.width;
    const height = sideways ? base.width : base.height;
    motion.style.transform = `translate(${rect.x - base.x}px, ${rect.y - base.y}px) scale(${rect.width / width}, ${rect.height / height})`;
  };
  place(current);

  let frame: number;
  const update = (timestamp: number) => {
    const slot = target();
    if (slot) {
      const rect = readTileRect(slot);
      if (!sameRect(destination, rect)) {
        from = current;
        segmentStart = Math.min(timestamp, endsAt);
        destination = rect;
        landed = false;
      }
      if (landed) {
        finish();
        return;
      }

      const progress = timestamp >= endsAt ? 1 : Math.max(0, (timestamp - segmentStart) / (endsAt - segmentStart));
      const amount = 1 - (1 - progress) ** 3;
      current = {
        x: from.x + (rect.x - from.x) * amount,
        y: from.y + (rect.y - from.y) * amount,
        width: from.width + (rect.width - from.width) * amount,
        height: from.height + (rect.height - from.height) * amount,
      };
      place(current);
      // 先让浏览器绘制准确落点，下一帧再由同一次 React 提交互换可见性。
      landed = progress === 1;
    } else if (timestamp >= endsAt) {
      finish();
      return;
    }

    frame = window.requestAnimationFrame(update);
  };
  const slot = target();
  if (slot) destination = readTileRect(slot);
  frame = window.requestAnimationFrame(update);
  return () => {
    window.cancelAnimationFrame(frame);
    motion.style.removeProperty('animation');
    motion.style.removeProperty('transform');
  };
}
