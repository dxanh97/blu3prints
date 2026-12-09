import { COLS, COL_LETTERS, ROWS, TOP_COL, cellCode } from './grid';
import { cellLeft, cellTop } from './planGeometry';
import { titleCase } from './text';

export type WallKey = string;
export type Walls = Record<WallKey, true>;

export interface Wall {
  key: WallKey;
  dir: 'h' | 'v';
  label: string;
  left: string;
  top: string;
}

const roomCode = (row: number, col: number) =>
  row === 0 && col !== TOP_COL ? `${COL_LETTERS[col]}10` : cellCode(row, col);

const wallEnd = (row: number, col: number) =>
  row < 0 || row >= ROWS || col < 0 || col >= COLS ? 'the house frame' : roomCode(row, col);

function buildWalls(): Wall[] {
  const list: Wall[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = -1; c < COLS; c++) {
      if (r === 0 && (c < 0 || c === COLS - 1)) continue;
      for (const [edge, dy] of [
        ['top', '0px'],
        ['bottom', 'var(--cell)'],
      ]) {
        list.push({
          key: `lh:${r}:${c}:${edge}`,
          dir: 'h',
          label: `${titleCase(edge)} wall between ${wallEnd(r, c)} and ${wallEnd(r, c + 1)}`,
          left: `calc(${cellLeft(c)} + var(--cell) - var(--wall) / 2)`,
          top: `calc(${cellTop(r)} + ${dy})`,
        });
      }
    }
  }
  for (let r = -1; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r < 0 && c !== TOP_COL) continue;
      for (const [edge, dx] of [
        ['left', '0px'],
        ['right', 'var(--cell)'],
      ]) {
        list.push({
          key: `lv:${r}:${c}:${edge}`,
          dir: 'v',
          label: `${titleCase(edge)} wall between ${wallEnd(r, c)} and ${wallEnd(r + 1, c)}`,
          left: `calc(${cellLeft(c)} + ${dx})`,
          top: `calc(${cellTop(r)} + var(--cell) - var(--wall) / 2)`,
        });
      }
    }
  }
  return list;
}

export const WALLS = buildWalls();

const WALL_KEYS = new Set(WALLS.map((wall) => wall.key));

export const cleanWalls = (raw: unknown): Walls =>
  Array.isArray(raw)
    ? Object.fromEntries(raw.filter((key) => WALL_KEYS.has(key)).map((key) => [key, true]))
    : {};

export const wallKeys = (walls: Walls): WallKey[] => Object.keys(walls);
