import { useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { plural } from '../model/text';
import { ROOM_SIDES, RoomWalls } from '../ui/RoomWalls';
import { SearchField } from '../ui/SearchField';
import { downloadFile } from '../ui/downloadFile';
import {
  DECK,
  NO_EDITS,
  ROOM_COLORS,
  colorsOf,
  doorsOf,
  editCount,
  loadEdits,
  loadIndex,
  matchingIndices,
  roomsJson,
  saveEdits,
  saveIndex,
  toggleColor,
  toggleDoor,
} from './verifyDeck';

const COPIED_MS = 1500;

function useArrowKeys(onStep: (dir: 1 | -1) => void) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft') onStep(-1);
      if (e.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}

export function Verify() {
  const [index, setIndex] = usePersistentState(loadIndex, saveIndex);
  const [edits, setEdits] = usePersistentState(loadEdits, saveEdits);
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

  useArrowKeys(step);

  useEffect(() => {
    const next = DECK[matches[position + 1]];
    if (next) new Image().src = next.card.url;
  }, [matches, position]);

  const doors = doorsOf(edits, card);
  const colors = colorsOf(edits, card);
  const doorsEdited = card.id in edits.doors;
  const colorsEdited = card.room in edits.colors;
  const edited = editCount(edits);
  const exported = useMemo(() => roomsJson(edits), [edits]);

  const copy = async () => {
    await navigator.clipboard.writeText(exported);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur();
    if (e.key === 'Escape') {
      if (query) search('');
      else e.currentTarget.blur();
    }
  };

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

      <SearchField
        value={query}
        onChange={search}
        onKeyDown={onSearchKey}
        placeholder="Search cards… e.g. hallway, black, other"
        label="Search cards"
        count={matches.length}
      />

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
                  onClick={() => setEdits((e) => toggleDoor(e, card, side))}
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
                  onClick={() => setEdits((e) => toggleColor(e, card, color))}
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
            <span className="eyebrow">Export · {plural(edited, 'edit')}</span>
            <div className="verify-export">
              <button className="btn" onClick={copy}>
                {copied ? 'Copied' : 'Copy rooms.json'}
              </button>
              <button className="btn" onClick={() => downloadFile('rooms.json', exported)}>
                Download rooms.json
              </button>
              <button
                className="btn btn-redline"
                onClick={() => setEdits(NO_EDITS)}
                disabled={!edited}
              >
                Clear edits
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
