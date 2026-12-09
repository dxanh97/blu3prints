import { COLS, cellIndex, isDraftable, rankOf } from '../model/grid';
import type { Grid } from '../model/grid';
import type { Notes } from '../model/plan';
import type { View } from '../model/view';
import { PlanCell } from './PlanCell';
import type { CellHandlers } from './PlanCell';

interface PlanRowProps extends CellHandlers {
  row: number;
  grid: Grid;
  notes: Notes;
  view: View;
  active: boolean;
}

export function PlanRow({ row, grid, notes, view, active, ...handlers }: PlanRowProps) {
  return (
    <>
      <div
        className={`axis axis-row${active ? ' active' : ''}`}
        style={{ gridRow: row + 1, gridColumn: 1 }}
        aria-hidden="true"
      >
        {rankOf(row) ?? ''}
      </div>
      {Array.from({ length: COLS }, (_, col) => {
        const pos = { row, col };
        if (!isDraftable(pos)) return null;
        const index = cellIndex(pos);
        return (
          <PlanCell
            key={index}
            pos={pos}
            cardId={grid[index]}
            note={notes[index]}
            view={view}
            {...handlers}
          />
        );
      })}
    </>
  );
}
