import { cardSort, type Card } from '@engine/types/card';

export const EXCHANGE_DURATION_MS = 2800;
export function exchangeHandLayout(kept: Card[], incoming: Card[]) {
  const entries = [...kept.map((card,i)=>({card,id:`kept-${i}`,incoming:false,from:i})),
    ...incoming.map((card,i)=>({card,id:`incoming-${i}`,incoming:true,from:kept.length+i}))];
  // Stable sorting preserves the identity of equal tiles, including incoming duplicates.
  const sorted = cardSort(entries.map(entry=>entry.card));
  const remaining = [...entries];
  return sorted.map((card,to)=>{
    const index=remaining.findIndex(entry=>entry.card.suit===card.suit&&entry.card.rank===card.rank);
    return {...remaining.splice(index,1)[0],to};
  });
}
