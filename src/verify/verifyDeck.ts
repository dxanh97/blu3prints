import { cards, otherCards } from '../cards';
import type { Card } from '../cards';
import rooms from '../rooms.json';
import { ROOM_SIDES } from '../ui/RoomWalls';
import type { RoomSide } from '../ui/RoomWalls';

const EDITS_KEY = 'bp-verify-edits';
const INDEX_KEY = 'bp-verify-index';

export const ROOM_COLORS = ['yellow', 'orange', 'green', 'purple', 'blue', 'red', 'black'] as const;

type Room = (typeof rooms)[number];
type DeckList = 'main' | 'other';

export interface DeckEntry {
  card: Card;
  list: DeckList;
}

export interface Edits {
  doors: Record<string, string>;
  colors: Record<string, string[]>;
}

export const NO_EDITS: Edits = { doors: {}, colors: {} };

export const DECK: DeckEntry[] = [
  ...cards.map((card) => ({ card, list: 'main' as const })),
  ...otherCards.map((card) => ({ card, list: 'other' as const })),
];

const ALL_INDICES = DECK.map((_, i) => i);

const roomById: Partial<Record<string, Room>> = Object.fromEntries(
  rooms.map((room) => [room.id, room]),
);

const cardIdOf = (path: string) =>
  path
    .split('/')
    .pop()!
    .replace(/\.webp$/, '');

const sortedDoors = (doors: string) => ROOM_SIDES.filter((side) => doors.includes(side)).join('');

const sortedColors = (colors: string[]) => ROOM_COLORS.filter((c) => colors.includes(c));

const sameList = (a: string[], b: string[]) => a.join() === b.join();

export const originalColors = (card: Card) => roomById[card.room]?.colors ?? [];

export const doorsOf = (edits: Edits, card: Card) => edits.doors[card.id] ?? card.doors;

export const colorsOf = (edits: Edits, card: Card) =>
  edits.colors[card.room] ?? originalColors(card);

export const editCount = (edits: Edits) =>
  Object.keys(edits.doors).length + Object.keys(edits.colors).length;

export function loadEdits(): Edits {
  try {
    const saved = JSON.parse(localStorage.getItem(EDITS_KEY) ?? 'null');
    return { doors: saved?.doors ?? {}, colors: saved?.colors ?? {} };
  } catch {
    return NO_EDITS;
  }
}

export const saveEdits = (edits: Edits) => localStorage.setItem(EDITS_KEY, JSON.stringify(edits));

export const loadIndex = () =>
  Math.min(DECK.length - 1, Math.max(0, Number(localStorage.getItem(INDEX_KEY)) || 0));

export const saveIndex = (index: number) => localStorage.setItem(INDEX_KEY, String(index));

export function toggleDoor(edits: Edits, card: Card, side: RoomSide): Edits {
  const current = doorsOf(edits, card);
  const next = sortedDoors(current.includes(side) ? current.replace(side, '') : current + side);
  const { [card.id]: _, ...rest } = edits.doors;
  return { ...edits, doors: next === card.doors ? rest : { ...rest, [card.id]: next } };
}

export function toggleColor(edits: Edits, card: Card, color: string): Edits {
  const current = colorsOf(edits, card);
  const next = sortedColors(
    current.includes(color) ? current.filter((c) => c !== color) : [...current, color],
  );
  const { [card.room]: _, ...rest } = edits.colors;
  return {
    ...edits,
    colors: sameList(next, originalColors(card)) ? rest : { ...rest, [card.room]: next },
  };
}

export function matchingIndices(query: string): number[] {
  const terms = query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (!terms.length) return ALL_INDICES;
  return ALL_INDICES.filter((i) => {
    const { card, list } = DECK[i];
    const haystack = `${card.search} ${originalColors(card).join(' ')} ${list}`;
    return terms.every((t) => haystack.includes(t));
  });
}

const withEdits = (edits: Edits): Room[] =>
  rooms.map((room) => ({
    ...room,
    doors: room.filePaths.map((path, i) => edits.doors[cardIdOf(path)] ?? room.doors[i]),
    colors: edits.colors[room.id] ?? room.colors,
  }));

const jsonValue = (value: unknown) =>
  Array.isArray(value)
    ? `[${value.map((v) => JSON.stringify(v)).join(', ')}]`
    : JSON.stringify(value);

const roomJson = (room: Room) =>
  `  {\n${Object.entries(room)
    .map(([key, value]) => `    ${JSON.stringify(key)}: ${jsonValue(value)}`)
    .join(',\n')}\n  }`;

export const roomsJson = (edits: Edits) => `[\n${withEdits(edits).map(roomJson).join(',\n')}\n]\n`;
