import { useMemo } from 'react';
import { cardById, cards, otherCards } from '../cards';
import type { Card } from '../cards';
import type { CardId } from '../model/grid';

export type RoomGroup = [room: string, cards: Card[]];

const searchTerms = (query: string) =>
  query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);

const matching = (list: Card[], terms: string[]) =>
  list.filter((card) => terms.every((term) => card.search.includes(term)));

function currentFirst(found: Card[], current: CardId | null): Card[] {
  if (!current) return found;
  const room = cardById[current]?.room;
  const rank = (card: Card) => (card.id === current ? 0 : card.room === room ? 1 : 2);
  return found
    .map((card, i) => [card, i] as const)
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
    .map(([card]) => card);
}

function groupByRoom(list: Card[]): RoomGroup[] {
  const groups = new Map<string, Card[]>();
  for (const card of list) {
    const group = groups.get(card.room);
    if (group) group.push(card);
    else groups.set(card.room, [card]);
  }
  return [...groups];
}

export function useDirectorySearch(query: string, searchOther: boolean, current: CardId | null) {
  const terms = useMemo(() => searchTerms(query), [query]);
  const mainResults = useMemo(() => matching(cards, terms), [terms]);
  const showingOther = searchOther && mainResults.length === 0;
  const results = useMemo(
    () => currentFirst(showingOther ? matching(otherCards, terms) : mainResults, current),
    [showingOther, mainResults, terms, current],
  );
  const groups = useMemo(() => groupByRoom(results), [results]);

  return { results, groups, showingOther };
}
