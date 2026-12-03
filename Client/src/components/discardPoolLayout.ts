export const MAX_LANDSCAPE_DISCARD_WIDTH = 36;

// Size normal rows before any tiles arrive, so appending a tile preserves existing slots.
const RESERVED_DISCARDS = 21;
export const DEFAULT_DISCARD_LAYOUT = { perLine: 9, reservedLines: 3 };

// Landscape pools use a 3px inset, 1px gaps, and the same 32:43 tile aspect as the rack.
export function landscapeDiscardLayout(width: number, height: number, horizontal: boolean) {
  const along = (horizontal ? width : height) - 6;
  const across = (horizontal ? height : width) - 6;
  if (along <= 0 || across <= 0) return DEFAULT_DISCARD_LAYOUT;

  let bestWidth = 0;
  for (let perLine = 1; perLine <= RESERVED_DISCARDS; perLine++) {
    const lines = Math.ceil(RESERVED_DISCARDS / perLine);
    const tileWidth = Math.min(MAX_LANDSCAPE_DISCARD_WIDTH, along / perLine - 1, (across / lines - 1) * 32 / 43);
    bestWidth = Math.max(bestWidth, tileWidth);
  }
  // Prefer fewer lines when they can retain at least 90% of the best size.
  const capacity = Math.max(1, Math.floor(along / (bestWidth * 0.9 + 1)));
  const reservedLines = Math.ceil(RESERVED_DISCARDS / capacity);
  const minimumPerLine = Math.ceil(RESERVED_DISCARDS / reservedLines);

  // Fill spare space in each row while keeping the tile size for this row count.
  const rowTileWidth = Math.min(MAX_LANDSCAPE_DISCARD_WIDTH, along / minimumPerLine - 1, (across / reservedLines - 1) * 32 / 43);
  const fullRow = Math.floor(along / (rowTileWidth + 1));
  return { perLine: Math.max(minimumPerLine, fullRow), reservedLines };
}
