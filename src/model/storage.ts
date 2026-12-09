import { CELL_COUNT, COLS, emptyGrid } from './grid';
import type { Grid } from './grid';
import { cleanLanterns } from './lanterns';
import type { Lanterns } from './lanterns';
import { cleanNotes } from './plan';
import type { Notes } from './plan';
import { DEFAULT_VIEW, isView } from './view';
import type { View } from './view';
import { cleanWalls, wallKeys } from './walls';
import type { Walls } from './walls';

const KEYS = {
  grid: 'bp-planner-grid',
  lanterns: 'bp-planner-lanterns',
  walls: 'bp-planner-walls',
  notes: 'bp-planner-notes',
  zoom: 'bp-planner-zoom-level',
  menu: 'bp-planner-menu',
  view: 'bp-planner-view',
} as const;

const LEGACY_KEYS = {
  lanterns: 'bp-planner-marks',
  walls: 'bp-planner-lines',
} as const;

function readJson(...keys: string[]): unknown {
  try {
    const saved = keys.map((key) => localStorage.getItem(key)).find((raw) => raw !== null);
    return JSON.parse(saved ?? 'null');
  } catch {
    return null;
  }
}

const writeJson = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));

export function loadGrid(): Grid {
  const saved = readJson(KEYS.grid);
  if (Array.isArray(saved) && saved.length === CELL_COUNT) return saved;
  if (Array.isArray(saved) && saved.length === CELL_COUNT - COLS)
    return [...Array(COLS).fill(null), ...saved];
  return emptyGrid();
}

export const saveGrid = (grid: Grid) => writeJson(KEYS.grid, grid);

export const loadLanterns = (): Lanterns =>
  cleanLanterns(readJson(KEYS.lanterns, LEGACY_KEYS.lanterns));

export const saveLanterns = (lanterns: Lanterns) => writeJson(KEYS.lanterns, lanterns);

export const loadWalls = (): Walls => cleanWalls(readJson(KEYS.walls, LEGACY_KEYS.walls));

export const saveWalls = (walls: Walls) => writeJson(KEYS.walls, wallKeys(walls));

export const loadNotes = (): Notes => cleanNotes(readJson(KEYS.notes));

export const saveNotes = (notes: Notes) => writeJson(KEYS.notes, notes);

export function loadZoom(): number | null {
  const saved = localStorage.getItem(KEYS.zoom);
  return saved === null ? null : Number(saved);
}

export const saveZoom = (zoom: number) => localStorage.setItem(KEYS.zoom, String(zoom));

export const forgetZoom = () => localStorage.removeItem(KEYS.zoom);

const WIDE_SCREEN = 960;

export function loadMenuOpen(): boolean {
  const saved = localStorage.getItem(KEYS.menu);
  return saved ? saved === 'open' : window.innerWidth > WIDE_SCREEN;
}

export const saveMenuOpen = (open: boolean) =>
  localStorage.setItem(KEYS.menu, open ? 'open' : 'collapsed');

export function loadView(): View {
  const saved = localStorage.getItem(KEYS.view);
  return isView(saved) ? saved : DEFAULT_VIEW;
}

export const saveView = (view: View) => localStorage.setItem(KEYS.view, view);
