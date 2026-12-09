import { useEffect, useRef, useState } from 'react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import type { CardId } from '../model/grid';
import { Icon } from '../ui/Icon';
import { SearchField } from '../ui/SearchField';
import { CompassRose } from './CompassRose';
import { RoomGroupSection } from './RoomGroupSection';
import { useDirectorySearch } from './useDirectorySearch';

interface RoomDirectoryProps {
  code: string;
  current: CardId | null;
  onPick: (id: CardId) => void;
  onClear: () => void;
  onClose: () => void;
}

export function RoomDirectory({ code, current, onPick, onClear, onClose }: RoomDirectoryProps) {
  const [query, setQuery] = useState('');
  const [searchOther, setSearchOther] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { results, groups, showingOther } = useDirectorySearch(query, searchOther, current);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEscapeKey(onClose);

  const search = (next: string) => {
    setQuery(next);
    setSearchOther(false);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="picker"
        role="dialog"
        aria-modal="true"
        aria-label={`Room directory for cell ${code}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="picker-head">
          <div className="picker-title">
            <span className="eyebrow">Room directory</span>
            <h2>
              {current ? 'Redrafting cell' : 'Drafting cell'}{' '}
              <span className="code-chip">{code}</span>
            </h2>
          </div>
          <div className="picker-tools">
            {current && (
              <button className="btn btn-redline" onClick={onClear}>
                <Icon name="erase" /> Clear cell
              </button>
            )}
            <button className="btn btn-icon" onClick={onClose} aria-label="Close directory">
              <Icon name="close" />
            </button>
          </div>
        </div>

        <SearchField
          ref={inputRef}
          value={query}
          onChange={search}
          onKeyDown={(e) => e.key === 'Enter' && results[0] && onPick(results[0].id)}
          placeholder="Search rooms… e.g. aquarium n, hallway"
          label="Search rooms"
          count={results.length}
        />

        <div className="results">
          {showingOther && groups.length > 0 && (
            <span className="eyebrow results-note">
              Other rooms · no match in the main directory
            </span>
          )}
          {groups.length === 0 && (
            <div className="empty">
              <p>
                No rooms match “{query}”{showingOther ? ' in other rooms either' : ''}. Try a
                shorter name or a direction like “n”.
              </p>
              {!showingOther && (
                <button className="btn" onClick={() => setSearchOther(true)}>
                  <Icon name="search" /> Search other rooms
                </button>
              )}
            </div>
          )}
          {groups.map(([room, cards]) => (
            <RoomGroupSection key={room} cards={cards} current={current} onPick={onPick} />
          ))}
        </div>
        <CompassRose />
      </div>
    </div>
  );
}
