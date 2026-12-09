import { useLayoutEffect, useRef } from 'react';
import { cardLabel } from '../cards';
import type { Card } from '../cards';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { NoteEditor } from '../notes/NoteEditor';
import { Icon } from '../ui/Icon';

interface RoomDialogProps {
  code: string;
  card: Card;
  note: string;
  onNote: (text: string) => void;
  onClear: () => void;
  onReselect: () => void;
  onClose: () => void;
}

function useArtMatchesBodyHeight() {
  const layoutRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const fit = () =>
      layoutRef.current?.style.setProperty('--art', `${Math.round(body.offsetHeight)}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  return { layoutRef, bodyRef };
}

export function RoomDialog({
  code,
  card,
  note,
  onNote,
  onClear,
  onReselect,
  onClose,
}: RoomDialogProps) {
  const { layoutRef, bodyRef } = useArtMatchesBodyHeight();
  useEscapeKey(onClose);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="dialog room-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Room in cell ${code}`}
      >
        <button className="btn btn-icon room-close" onClick={onClose} aria-label="Close room">
          <Icon name="close" />
        </button>
        <div className="room-layout" ref={layoutRef}>
          <img className="room-art" src={card.url} alt={cardLabel(card)} />
          <div className="room-body" ref={bodyRef}>
            <div className="picker-title">
              <span className="eyebrow">Drafted room{card.dir && ` · ${card.dir}`}</span>
              <h2>
                {card.name} <span className="code-chip">{code}</span>
              </h2>
            </div>
            <NoteEditor note={note} onNote={onNote} />
            <div className="room-actions">
              <button className="btn" onClick={onReselect}>
                <Icon name="swap" /> Reselect room
              </button>
              <button className="btn btn-redline" onClick={onClear}>
                <Icon name="erase" /> Clear cell
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
