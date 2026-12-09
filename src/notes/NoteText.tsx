import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { parseNote } from './noteFormat';
import type { Run } from './noteFormat';

function styledRun({ text, bold, italic }: Run): ReactNode {
  let node: ReactNode = text;
  if (italic) node = <em>{node}</em>;
  if (bold) node = <strong>{node}</strong>;
  return node;
}

export function NoteText({ note }: { note: string }) {
  return parseNote(note).map((run, i) => <Fragment key={i}>{styledRun(run)}</Fragment>);
}
