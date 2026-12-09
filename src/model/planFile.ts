import { cardById } from '../cards';
import { CELL_COUNT, COLS, ROWS, cellPos, isDraftable } from './grid';
import type { Grid } from './grid';
import { cleanLanterns } from './lanterns';
import { cleanNotes } from './plan';
import type { Plan } from './plan';
import { cleanWalls, wallKeys } from './walls';

export const PLAN_FILE_NAME = 'blu3prints.json';

export interface ImportedPlan {
  plan: Plan;
  dropped: number;
}

const property = (data: unknown, name: string): unknown =>
  data && typeof data === 'object' ? (data as Record<string, unknown>)[name] : undefined;

const isPlaceable = (id: unknown, index: number): id is string =>
  typeof id === 'string' && !!cardById[id] && isDraftable(cellPos(index));

export function parsePlanFile(text: string): ImportedPlan {
  const data: unknown = JSON.parse(text);
  const incoming = Array.isArray(data) ? data : property(data, 'grid');
  if (!Array.isArray(incoming) || incoming.length !== CELL_COUNT) {
    throw new Error(`Expected a plan of ${CELL_COUNT} cells (${ROWS} rows × ${COLS} columns).`);
  }

  let dropped = 0;
  const grid: Grid = incoming.map((id: unknown, index) => {
    if (id == null) return null;
    if (isPlaceable(id, index)) return id;
    dropped++;
    return null;
  });
  const notes = Object.fromEntries(
    Object.entries(cleanNotes(property(data, 'notes'))).filter(([index]) => grid[Number(index)]),
  );

  return {
    plan: {
      grid,
      lanterns: cleanLanterns(property(data, 'lanterns') ?? property(data, 'marks')),
      walls: cleanWalls(property(data, 'walls') ?? property(data, 'lines')),
      notes,
    },
    dropped,
  };
}

export const planFileJson = ({ grid, lanterns, walls, notes }: Plan) =>
  JSON.stringify(
    { version: 1, rows: ROWS, cols: COLS, grid, lanterns, walls: wallKeys(walls), notes },
    null,
    2,
  );
