import rooms from './rooms.json';

type Room = (typeof rooms)[number];

export interface Card {
  id: string;
  url: string;
  name: string;
  room: string;
  dir: string;
  doors: string;
  colors: string[];
  search: string;
  order: number;
}

const roomByCardId: Record<
  string,
  { room: Room; orientation: string; doors: string; order: number } | undefined
> = {};
for (const room of rooms) {
  room.filePaths.forEach((path, i) => {
    const id = path
      .split('/')
      .pop()!
      .replace(/\.webp$/, '');
    roomByCardId[id] = { room, orientation: room.orientations[i], doors: room.doors[i], order: i };
  });
}

const toCards = (modules: Record<string, string>): Card[] =>
  Object.entries(modules)
    .map(([file, url]): Card => {
      const id = file
        .split('/')
        .pop()!
        .replace(/\.webp$/, '');
      const entry = roomByCardId[id];
      const name = entry?.room.name ?? id;
      const room = entry?.room.id ?? id;
      const dir = entry && entry.orientation !== 'any' ? entry.orientation.toUpperCase() : '';
      const search = `${name} ${id.replace(/-/g, ' ')}`.toLowerCase();
      const doors = entry?.doors ?? '';
      const colors = entry?.room.colors ?? [];
      const order = entry?.order ?? 0;
      return { id, url, name, room, dir, doors, colors, search, order };
    })
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        a.room.localeCompare(b.room) ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );

export const cards = toCards(
  import.meta.glob<string>('./assets/rooms/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
export const otherCards = toCards(
  import.meta.glob<string>('./assets/other-rooms/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);

export const cardById: Partial<Record<string, Card>> = Object.fromEntries(
  [...cards, ...otherCards].map((c) => [c.id, c]),
);

export const cardOf = (id: string | null | undefined) => (id ? cardById[id] : undefined);

export const cardLabel = (card: Card) => (card.dir ? `${card.name} · ${card.dir}` : card.name);
