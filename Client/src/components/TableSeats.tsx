import { createContext, useContext } from 'react';
import type { PlayerId } from '@engine/types/game';
export const TableSeats = createContext<readonly PlayerId[]>([0, 1, 2, 3]);
/** 实际轮转座位映射到屏幕方位：二人对坐，三人左右坐。 */
export function tableSeatIndex(ids: readonly PlayerId[], self: PlayerId, player: PlayerId): number {
  const offset = (ids.indexOf(player) - ids.indexOf(self) + ids.length) % ids.length;
  return ids.length === 2 ? offset * 2 : ids.length === 3 && offset === 2 ? 3 : offset;
}
export function useSeatIndex() {
  const ids = useContext(TableSeats);
  return (self: PlayerId, player: PlayerId) => tableSeatIndex(ids, self, player);
}
