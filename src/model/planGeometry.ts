export const HALF_GAP = 'calc(var(--gap) / 2)';

export const cellLeft = (col: number) =>
  `calc(var(--label) + var(--gap) + ${col} * (var(--cell) + var(--gap)))`;

export const cellRight = (col: number) =>
  `calc(var(--label) + var(--gap) + ${col} * (var(--cell) + var(--gap)) + var(--cell))`;

export const cellCenterX = (col: number) =>
  `calc(var(--label) + var(--gap) + ${col} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;

export const cellTop = (row: number) => `calc(${row} * (var(--cell) + var(--gap)))`;

export const cellCenterY = (row: number) =>
  `calc(${row} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;
