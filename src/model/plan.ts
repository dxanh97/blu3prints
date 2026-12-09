import { CELL_COUNT, emptyGrid } from './grid';
import type { Grid } from './grid';
import type { Lanterns } from './lanterns';
import type { Walls } from './walls';

export type Notes = Record<number, string>;

export interface Plan {
  grid: Grid;
  lanterns: Lanterns;
  walls: Walls;
  notes: Notes;
}

export const emptyPlan = (): Plan => ({
  grid: emptyGrid(),
  lanterns: {},
  walls: {},
  notes: {},
});

const isCellIndex = (key: string) => {
  const index = Number(key);
  return Number.isInteger(index) && index >= 0 && index < CELL_COUNT;
};

export const cleanNotes = (raw: unknown): Notes =>
  Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(
      ([key, text]) => isCellIndex(key) && typeof text === 'string' && text !== '',
    ),
  );
