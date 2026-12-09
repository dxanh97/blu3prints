import { cardLabel, cardOf } from '../cards';
import type { Card } from '../cards';
import { cellCode, cellIndex } from '../model/grid';
import type { CardId, CellPos } from '../model/grid';
import type { View } from '../model/view';
import { NoteText } from '../notes/NoteText';
import { noteIsBlank } from '../notes/noteFormat';
import { RoomWalls } from '../ui/RoomWalls';

export interface CellHandlers {
  onHover: (pos: CellPos) => void;
  onDraft: (index: number) => void;
  onInspect: (index: number) => void;
  onErase: (index: number) => void;
}

interface PlanCellProps extends CellHandlers {
  pos: CellPos;
  cardId: CardId | null;
  note: string | undefined;
  view: View;
}

const readableNote = (note: string | undefined) => (noteIsBlank(note) ? null : (note ?? null));

function NotesFace({ card, note }: { card: Card; note: string | null }) {
  return (
    <span className="cell-note" aria-hidden="true">
      <span className="cell-note-room">{card.name}</span>
      {note === null ? (
        <span className="cell-note-empty">No notes</span>
      ) : (
        <span className="cell-note-text">
          <NoteText note={note} />
        </span>
      )}
    </span>
  );
}

function RoomFace({ card, peek }: { card: Card; peek: string | null }) {
  return (
    <>
      <img src={card.url} alt="" />
      {peek !== null && (
        <span className="cell-note cell-note-peek" aria-hidden="true">
          <span className="cell-note-text">
            <NoteText note={peek} />
          </span>
        </span>
      )}
    </>
  );
}

function EmptyFace({ code }: { code: string }) {
  return (
    <>
      <span className="cell-code">{code}</span>
      <span className="cell-plus" aria-hidden="true">
        +
      </span>
    </>
  );
}

const cellClass = (card: Card | undefined, noted: boolean, top: boolean) =>
  `cell${card ? ' filled' : ''}${noted ? ' noted' : ''}${top ? ' top' : ''}`;

function cellTitle(code: string, card: Card | undefined, peekable: boolean) {
  if (peekable) return undefined;
  return card ? `${code} · ${cardLabel(card)} (right-click to clear)` : `${code} · empty`;
}

const cellAriaLabel = (code: string, card: Card | undefined) =>
  card
    ? `${code}: ${cardLabel(card)}. Click for notes and actions, right-click to clear.`
    : `${code}: empty. Click to draft a room.`;

export function PlanCell({
  pos,
  cardId,
  note,
  view,
  onHover,
  onDraft,
  onInspect,
  onErase,
}: PlanCellProps) {
  const { row, col } = pos;
  const index = cellIndex(pos);
  const card = cardOf(cardId);
  const code = cellCode(row, col);
  const noted = !!card && view === 'notes';
  const text = readableNote(note);
  const peekable = !!card && !noted && text !== null;

  return (
    <button
      className={cellClass(card, noted, row === 0)}
      style={{ gridRow: row + 1, gridColumn: col + 2 }}
      onClick={() => (card ? onInspect(index) : onDraft(index))}
      onMouseEnter={() => onHover(pos)}
      onFocus={() => onHover(pos)}
      onContextMenu={(e) => {
        e.preventDefault();
        if (cardId) onErase(index);
      }}
      aria-label={cellAriaLabel(code, card)}
      title={cellTitle(code, card, peekable)}
    >
      {card && noted && <NotesFace card={card} note={text} />}
      {card && !noted && <RoomFace card={card} peek={text} />}
      {!card && <EmptyFace code={code} />}
      {card && <RoomWalls doors={card.doors} />}
    </button>
  );
}
