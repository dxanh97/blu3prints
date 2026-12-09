const GENERAL_NOTES = [
  'Click a cell to draft a room.',
  'Click a drafted room to add notes or reselect it.',
  'Hover a drafted room to read its notes.',
  'Use B and I in the notes for bold and italic.',
  'Switch the plan to notes to read them in place.',
  'Right-click a cell to erase it.',
  'Erasing a cell also removes its notes.',
  'Click a circle to change its lantern colour.',
  'Click the edge of a gap to toggle a wall.',
  'In the directory, type to filter.',
  'No match? Search other rooms.',
  'Pinch over the plan to zoom.',
  'Plans save in this browser automatically.',
  'Export a plan to back it up or move it.',
];

export function GeneralNotes() {
  return (
    <div className="tb-row tb-notes">
      <span className="eyebrow">General notes</span>
      <ol>
        {GENERAL_NOTES.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ol>
    </div>
  );
}
