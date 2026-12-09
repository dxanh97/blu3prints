import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, KeyboardEvent } from 'react';
import { Icon } from '../ui/Icon';
import { htmlToNote, noteToHtml } from './noteFormat';

const FORMATS = [
  { command: 'bold', label: 'Bold', icon: 'bold' },
  { command: 'italic', label: 'Italic', icon: 'italic' },
] as const;

type Format = (typeof FORMATS)[number]['command'];
type FormatState = Record<Format, boolean>;

const NO_FORMATS: FormatState = { bold: false, italic: false };

const readFormats = (): FormatState => ({
  bold: document.queryCommandState('bold'),
  italic: document.queryCommandState('italic'),
});

function placeCaretAtEnd(field: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(field);
  range.collapse(false);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

const isBlankField = (field: HTMLElement) =>
  !field.textContent && !field.querySelector('br + br, div');

interface NoteEditorProps {
  note: string;
  onNote: (text: string) => void;
}

export function NoteEditor({ note, onNote }: NoteEditorProps) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const initialNoteRef = useRef(note);
  const [active, setActive] = useState(NO_FORMATS);
  const [empty, setEmpty] = useState(!note);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.innerHTML = noteToHtml(initialNoteRef.current);
    field.focus();
    placeCaretAtEnd(field);
  }, []);

  useEffect(() => {
    const sync = () => {
      const selection = window.getSelection();
      if (!selection?.rangeCount || !fieldRef.current?.contains(selection.anchorNode)) return;
      setActive(readFormats());
    };
    document.addEventListener('selectionchange', sync);
    return () => document.removeEventListener('selectionchange', sync);
  }, []);

  const save = () => {
    const field = fieldRef.current;
    if (!field) return;
    setEmpty(isBlankField(field));
    onNote(htmlToNote(field));
  };

  const format = (command: Format) => {
    fieldRef.current?.focus();
    document.execCommand(command);
    setActive((current) => ({ ...current, [command]: document.queryCommandState(command) }));
    save();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    document.execCommand('insertLineBreak');
    save();
  };

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  };

  return (
    <div className="notes">
      <div className="notes-head">
        <span className="eyebrow" id="notes-label">
          Notes
        </span>
        <div className="notes-tools" role="group" aria-label="Formatting">
          {FORMATS.map(({ command, label, icon }) => (
            <button
              key={command}
              className="btn btn-icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => format(command)}
              aria-label={label}
              aria-pressed={active[command]}
              title={label}
            >
              <Icon name={icon} />
            </button>
          ))}
        </div>
      </div>
      <div
        ref={fieldRef}
        className={`notes-field${empty ? ' is-blank' : ''}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby="notes-label"
        data-placeholder="Clues, codes, things to come back to…"
        onInput={save}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
      />
    </div>
  );
}
