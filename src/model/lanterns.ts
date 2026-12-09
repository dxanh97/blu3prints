import { COLS, ROWS, TOP_COL, cellCode } from './grid';
import { HALF_GAP, cellCenterX, cellCenterY, cellLeft, cellRight } from './planGeometry';

export const LANTERN_COLORS = ['yellow', 'orange', 'green', 'purple', 'blue', 'red'] as const;

export type LanternColor = (typeof LANTERN_COLORS)[number];
export type LanternKey = string;
export type Lanterns = Record<LanternKey, LanternColor>;

export interface Lantern {
  key: LanternKey;
  label: string;
  left: string;
  top: string;
  start: boolean;
  end: boolean;
}

function buildLanterns(): Lantern[] {
  const list: Lantern[] = [];
  const add = (key: string, label: string, x: number, left: string, top: string) =>
    list.push({ key, label, left, top, start: x < 1, end: x >= 3.5 });

  for (let r = 1; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      add(
        `h:${r}:${c}`,
        `${cellCode(r, c)} and ${cellCode(r, c + 1)}`,
        c + 1,
        `calc(var(--label) + ${c + 1} * var(--cell) + ${c + 1.5} * var(--gap))`,
        cellCenterY(r),
      );
    }
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 && c !== TOP_COL) continue;
      add(
        `v:${r}:${c}`,
        `${cellCode(r, c)} and ${cellCode(r + 1, c)}`,
        c + 0.5,
        cellCenterX(c),
        `calc(${r + 1} * var(--cell) + ${r + 0.5} * var(--gap))`,
      );
    }
  }
  for (let c = 0; c < COLS; c++) {
    const topRow = c === TOP_COL ? 0 : 1;
    add(
      `ot:${c}`,
      `above ${cellCode(topRow, c)}`,
      c + 0.5,
      cellCenterX(c),
      `calc(${topRow} * (var(--cell) + var(--gap)) - ${HALF_GAP})`,
    );
  }
  for (let r = 1; r < ROWS; r++) {
    add(
      `ol:${r}`,
      `left of ${cellCode(r, 0)}`,
      0,
      `calc(${cellLeft(0)} - ${HALF_GAP})`,
      cellCenterY(r),
    );
    add(
      `or:${r}`,
      `right of ${cellCode(r, COLS - 1)}`,
      COLS,
      `calc(${cellRight(COLS - 1)} + ${HALF_GAP})`,
      cellCenterY(r),
    );
  }
  add(
    'tl',
    `left of ${cellCode(0, TOP_COL)}`,
    TOP_COL,
    `calc(${cellLeft(TOP_COL)} - ${HALF_GAP})`,
    cellCenterY(0),
  );
  add(
    'tr',
    `right of ${cellCode(0, TOP_COL)}`,
    TOP_COL + 1,
    `calc(${cellRight(TOP_COL)} + ${HALF_GAP})`,
    cellCenterY(0),
  );
  return list;
}

export const LANTERNS = buildLanterns();

export const LANTERN_BY_KEY: Partial<Record<LanternKey, Lantern>> = Object.fromEntries(
  LANTERNS.map((lantern) => [lantern.key, lantern]),
);

const isLanternColor = (value: unknown): value is LanternColor =>
  LANTERN_COLORS.some((color) => color === value);

export const cleanLanterns = (raw: unknown): Lanterns =>
  Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(
      ([key, color]) => LANTERN_BY_KEY[key] && isLanternColor(color),
    ),
  );
