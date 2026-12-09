export const ROWS = 10;
export const COLS = 5;
export const TOP_COL = 2;
export const COL_LETTERS = 'ABCDE';
export const CELL_COUNT = ROWS * COLS;
export const DRAFTABLE_CELLS = (ROWS - 1) * COLS + 1;

export type CardId = string;
export type Grid = (CardId | null)[];

export interface CellPos {
  row: number;
  col: number;
}

export const emptyGrid = (): Grid => Array(CELL_COUNT).fill(null);

export const cellIndex = ({ row, col }: CellPos) => row * COLS + col;

export const cellPos = (index: number): CellPos => ({
  row: Math.floor(index / COLS),
  col: index % COLS,
});

export const isDraftable = ({ row, col }: CellPos) => row !== 0 || col === TOP_COL;

export const rankOf = (row: number) => (row === 0 ? null : ROWS - row);

export const cellCode = (row: number, col: number) =>
  row === 0 ? 'TOP' : `${COL_LETTERS[col]}${rankOf(row)}`;

export const codeAt = (index: number) => {
  const { row, col } = cellPos(index);
  return cellCode(row, col);
};
