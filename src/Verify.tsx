import { useEffect, useMemo, useState } from 'react';
import rooms from './rooms.json';
import { cards, otherCards } from './cards';
import type { Card } from './cards';
import { ROOM_SIDES, RoomWalls } from './RoomWalls';
import { Icon } from './Icon';
import type { RoomSide } from './RoomWalls';

const EDITS_KEY = 'bp-verify-edits';
const INDEX_KEY = 'bp-verify-index';
const ROOM_COLORS = ['yellow', 'orange', 'green', 'purple', 'blue', 'red', 'black'] as const;

type Room = (typeof rooms)[number];

interface Edits {
  doors: Record<string, string>;
  colors: Record<string, string[]>;
}

const DECK = [
  ...cards.map((card) => ({ card, list: 'main' })),
  ...otherCards.map((card) => ({ card, list: 'other' })),
];

const roomById: Record<string, Room | undefined> = Object.fromEntries(
  rooms.map((room) => [room.id, room]),
);

const cardIdOf = (path: string) => path.split('/').pop()!.replace(/\.webp$/, '');

const sortedDoors = (doors: Iterable<string>) =>
  ROOM_SIDES.filter((side) => [...doors].includes(side)).join('');

const sortedColors = (colors: string[]) => ROOM_COLORS.filter((c) => colors.includes(c));

const sameList = (a: string[], b: string[]) => a.join() === b.join();

function loadEdits(): Edits {
  try {
    const saved = JSON.parse(localStorage.getItem(EDITS_KEY) ?? 'null');
    return { doors: saved?.doors ?? {}, colors: saved?.colors ?? {} };
  } catch {
    return { doors: {}, colors: {} };
  }
}

const loadIndex = () =>
  Math.min(DECK.length - 1, Math.max(0, Number(localStorage.getItem(INDEX_KEY)) || 0));

function withEdits(edits: Edits): Room[] {
  return rooms.map((room) => ({
    ...room,
    doors: room.filePaths.map((path, i) => edits.doors[cardIdOf(path)] ?? room.doors[i]),
    colors: edits.colors[room.id] ?? room.colors,
  }));
}

const jsonValue = (value: unknown) =>
  Array.isArray(value) ? `[${value.map((v) => JSON.stringify(v)).join(', ')}]` : JSON.stringify(value);

const roomsJson = (list: Room[]) =>
  `[\n${list
    .map(
      (room) =>
        `  {\n${Object.entries(room)
          .map(([key, value]) => `    ${JSON.stringify(key)}: ${jsonValue(value)}`)
          .join(',\n')}\n  }`,
    )
    .join(',\n')}\n]\n`;

const originalColors = (card: Card) => roomById[card.room]?.colors ?? [];

const ALL_INDICES = DECK.map((_, i) => i);

function matchingIndices(query: string): number[] {
  const terms = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  if (!terms.length) return ALL_INDICES;
  return ALL_INDICES.filter((i) => {
    const { card, list } = DECK[i];
    const haystack = `${card.search} ${originalColors(card).join(' ')} ${list}`;
    return terms.every((t) => haystack.includes(t));
  });
}

export default function Verify() {
  const [index, setIndex] = useState(loadIndex);
  const [edits, setEdits] = useState(loadEdits);
  const [copied, setCopied] = useState(false);
  const [overlay, setOverlay] = useState(true);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => matchingIndices(query), [query]);
  const position = matches.indexOf(index);
  const { card, list } = DECK[index];

  const step = (dir: 1 | -1) => {
    if (!matches.length) return;
    if (position < 0) return setIndex(matches[0]);
    setIndex(matches[Math.min(matches.length - 1, Math.max(0, position + dir))]);
  };

  const search = (next: string) => {
    setQuery(next);
    const found = matchingIndices(next);
    if (found.length && !found.includes(index)) setIndex(found[0]);
  };

  useEffect(() => {
    localStorage.setItem(INDEX_KEY, String(index));
  }, [index]);

  useEffect(() => {
    localStorage.setItem(EDITS_KEY, JSON.stringify(edits));
  }, [edits]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const next = DECK[matches[position + 1]];
    if (next) new Image().src = next.card.url;
  }, [matches, position]);

  const doors = edits.doors[card.id] ?? card.doors;
  const colors = edits.colors[card.room] ?? originalColors(card);
  const doorsEdited = card.id in edits.doors;
  const colorsEdited = card.room in edits.colors;
  const editCount = Object.keys(edits.doors).length + Object.keys(edits.colors).length;

  const toggleDoor = (side: RoomSide) =>
    setEdits((e) => {
      const current = e.doors[card.id] ?? card.doors;
      const next = sortedDoors(
        current.includes(side) ? current.replace(side, '') : current + side,
      );
      const { [card.id]: _, ...rest } = e.doors;
      return { ...e, doors: next === card.doors ? rest : { ...rest, [card.id]: next } };
    });

  const toggleColor = (color: string) =>
    setEdits((e) => {
      const current = e.colors[card.room] ?? originalColors(card);
      const next = sortedColors(
        current.includes(color) ? current.filter((c) => c !== color) : [...current, color],
      );
      const { [card.room]: _, ...rest } = e.colors;
      return {
        ...e,
        colors: sameList(next, originalColors(card)) ? rest : { ...rest, [card.room]: next },
      };
    });

  const exported = useMemo(() => roomsJson(withEdits(edits)), [edits]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exported], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rooms.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(exported);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const clearEdits = () => setEdits({ doors: {}, colors: {} });

  return (
    <div className="verify">
      <header className="verify-head">
        <div className="picker-title">
          <span className="eyebrow">
            Verify skeletons · {list === 'main' ? 'Main directory' : 'Other rooms'}
          </span>
          <h2>
            {card.name} <span className="code-chip">{card.dir || '—'}</span>
          </h2>
          <span className="verify-meta">
            {card.id} · {index + 1} / {DECK.length}
            {query && position >= 0 && ` · match ${position + 1} / ${matches.length}`}
          </span>
        </div>
        <div className="verify-nav">
          <button
            className="btn"
            onClick={() => step(-1)}
            disabled={!matches.length || position === 0}
          >
            ← Prev
          </button>
          <button
            className="btn"
            onClick={() => step(1)}
            disabled={!matches.length || position === matches.length - 1}
          >
            Next →
          </button>
        </div>
      </header>

      <label className="search">
        <Icon name="search" />
        <input
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              if (query) search('');
              else e.currentTarget.blur();
            }
          }}
          placeholder="Search cards… e.g. hallway, black, other"
          aria-label="Search cards"
        />
        <span className="count">
          {matches.length} {matches.length === 1 ? 'card' : 'cards'}
        </span>
      </label>

      <div className="verify-body">
        <figure className="verify-panel">
          <figcaption className="verify-caption">
            <span className="eyebrow">Card art · skeleton on top</span>
            <button className="btn" onClick={() => setOverlay((o) => !o)} aria-pressed={overlay}>
              Skeleton
            </button>
          </figcaption>
          <div className="verify-stage">
            <img className="verify-art" src={card.url} alt={card.name} />
            {overlay && <RoomWalls doors={doors} />}
          </div>
        </figure>

        <div className="verify-controls">
          <div className="verify-row">
            <span className="eyebrow" id="verify-doors">
              Doors · this card{doorsEdited ? ' · edited' : ''}
            </span>
            <div className="seg" role="group" aria-labelledby="verify-doors">
              {ROOM_SIDES.map((side) => (
                <button
                  key={side}
                  className="btn"
                  onClick={() => toggleDoor(side)}
                  aria-pressed={doors.includes(side)}
                >
                  {side.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="verify-row">
            <span className="eyebrow" id="verify-colors">
              Colours · every {card.name} card{colorsEdited ? ' · edited' : ''}
            </span>
            <div className="verify-colors" role="group" aria-labelledby="verify-colors">
              {ROOM_COLORS.map((color) => (
                <button
                  key={color}
                  className="btn verify-color"
                  onClick={() => toggleColor(color)}
                  aria-pressed={colors.includes(color)}
                >
                  <span
                    className="verify-swatch"
                    style={{ '--room-color': `var(--room-${color})` }}
                  />
                  {color}
                </button>
              ))}
            </div>
          </div>
          <div className="verify-row">
            <span className="eyebrow">
              Export · {editCount} {editCount === 1 ? 'edit' : 'edits'}
            </span>
            <div className="verify-export">
              <button className="btn" onClick={copy}>
                {copied ? 'Copied' : 'Copy rooms.json'}
              </button>
              <button className="btn" onClick={download}>
                Download rooms.json
              </button>
              <button className="btn btn-redline" onClick={clearEdits} disabled={!editCount}>
                Clear edits
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
