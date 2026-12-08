import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { cards, otherCards, cardById } from './cards';
import type { Card } from './cards';
import { parseNote, noteToHtml, htmlToNote, noteIsBlank } from './notes';
import { RoomWalls } from './RoomWalls';

const ROWS = 10;
const COLS = 5;
const TOP_COL = 2;
const STORAGE_KEY = 'bp-planner-grid';
const COL_LETTERS = 'ABCDE';
const TOTAL_CELLS = (ROWS - 1) * COLS + 1;
const LANTERNS_KEY = 'bp-planner-lanterns';
const WALLS_KEY = 'bp-planner-walls';
const NOTES_KEY = 'bp-planner-notes';
const LANTERN_COLORS = ['yellow', 'orange', 'green', 'purple', 'blue', 'red'] as const;
const ZOOM_KEY = 'bp-planner-zoom-level';
const MENU_KEY = 'bp-planner-menu';
const VIEW_KEY = 'bp-planner-view';
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;

type LanternColor = (typeof LANTERN_COLORS)[number];
const VIEWS = ['rooms', 'notes', 'layout'] as const;
type View = (typeof VIEWS)[number];
type Grid = (string | null)[];
type Lanterns = Record<string, LanternColor>;
type Walls = Record<string, true>;
type Notes = Record<number, string>;
type CellPos = { row: number; col: number };
type Point = { x: number; y: number };

interface Lantern {
  key: string;
  label: string;
  left: string;
  top: string;
  start: boolean;
  end: boolean;
}

interface Wall {
  key: string;
  dir: 'h' | 'v';
  label: string;
  left: string;
  top: string;
}

interface DialogOptions {
  eyebrow: string;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  info?: boolean;
  onConfirm?: () => void;
}

const clampZoom = (z: number) =>
  Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
const stepZoom = (dir: 1 | -1) => (z: number) =>
  (dir > 0
    ? Math.floor(z / ZOOM_STEP + 0.001) + 1
    : Math.ceil(z / ZOOM_STEP - 0.001) - 1) * ZOOM_STEP;
const loadZoom = () => clampZoom(Number(localStorage.getItem(ZOOM_KEY)) || 1);

function defaultZoom(sheet: HTMLElement): number {
  if (window.matchMedia('(max-width: 600px)').matches) return 1;
  const px = (value: string) => parseFloat(value) || 0;
  const style = getComputedStyle(sheet);
  const label = px(style.getPropertyValue('--label'));
  const drawn = Number(sheet.style.getPropertyValue('--zoom')) || 1;
  const scaled =
    (px(style.paddingTop) +
      sheet.querySelector<HTMLElement>('.plan')!.offsetHeight -
      label) /
    drawn;
  const fixed =
    sheet.getBoundingClientRect().top +
    window.scrollY +
    label +
    px(style.getPropertyValue('--foot')) +
    px(getComputedStyle(sheet.parentElement!).paddingBottom);
  const fit = Math.floor(((window.innerHeight - fixed) / scaled) * 100) / 100;
  return clampZoom(Math.min(1, fit));
}

function loadGrid(): Grid {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (Array.isArray(saved) && saved.length === ROWS * COLS) return saved;
    if (Array.isArray(saved) && saved.length === (ROWS - 1) * COLS)
      return [...Array(COLS).fill(null), ...saved];
  } catch {}
  return Array(ROWS * COLS).fill(null);
}

const rankOf = (row: number) => (row === 0 ? null : ROWS - row);
const cellCode = (row: number, col: number) =>
  row === 0 ? 'TOP' : `${COL_LETTERS[col]}${rankOf(row)}`;

const titleCase = (w: string) => w[0].toUpperCase() + w.slice(1);

const LANTERNS = ((): Lantern[] => {
  const list: Lantern[] = [];
  const add = (key: string, label: string, x: number, left: string, top: string) =>
    list.push({ key, label, left, top, start: x < 1, end: x >= 3.5 });

  const midGap = 'calc(var(--gap) / 2)';
  const colX = (c: number) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;
  const rowY = (r: number) =>
    `calc(${r} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;
  const leftEdge = (c: number) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)))`;
  const rightEdge = (c: number) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)) + var(--cell))`;

  for (let r = 1; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      add(
        `h:${r}:${c}`,
        `${cellCode(r, c)} and ${cellCode(r, c + 1)}`,
        c + 1,
        `calc(var(--label) + ${c + 1} * var(--cell) + ${c + 1.5} * var(--gap))`,
        rowY(r),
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
        colX(c),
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
      colX(c),
      `calc(${topRow} * (var(--cell) + var(--gap)) - ${midGap})`,
    );
  }
  for (let r = 1; r < ROWS; r++) {
    add(
      `ol:${r}`,
      `left of ${cellCode(r, 0)}`,
      0,
      `calc(${leftEdge(0)} - ${midGap})`,
      rowY(r),
    );
    add(
      `or:${r}`,
      `right of ${cellCode(r, COLS - 1)}`,
      COLS,
      `calc(${rightEdge(COLS - 1)} + ${midGap})`,
      rowY(r),
    );
  }
  add(
    'tl',
    `left of ${cellCode(0, TOP_COL)}`,
    TOP_COL,
    `calc(${leftEdge(TOP_COL)} - ${midGap})`,
    rowY(0),
  );
  add(
    'tr',
    `right of ${cellCode(0, TOP_COL)}`,
    TOP_COL + 1,
    `calc(${rightEdge(TOP_COL)} + ${midGap})`,
    rowY(0),
  );
  return list;
})();
const roomCode = (row: number, col: number) =>
  row === 0 && col !== TOP_COL ? `${COL_LETTERS[col]}10` : cellCode(row, col);
const wallEnd = (row: number, col: number) =>
  row < 0 || row >= ROWS || col < 0 || col >= COLS ? 'the house frame' : roomCode(row, col);

const WALLS = ((): Wall[] => {
  const list: Wall[] = [];
  const cellX = (c: number) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)))`;
  const cellY = (r: number) => `calc(${r} * (var(--cell) + var(--gap)))`;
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
          left: `calc(${cellX(c)} + var(--cell) - var(--wall) / 2)`,
          top: `calc(${cellY(r)} + ${dy})`,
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
          left: `calc(${cellX(c)} + ${dx})`,
          top: `calc(${cellY(r)} + var(--cell) - var(--wall) / 2)`,
        });
      }
    }
  }
  return list;
})();
const WALL_KEYS = new Set(WALLS.map((l) => l.key));

const cleanWalls = (raw: unknown): Walls =>
  Array.isArray(raw)
    ? Object.fromEntries(
        raw.filter((k) => WALL_KEYS.has(k)).map((k) => [k, true]),
      )
    : {};

function loadWalls(): Walls {
  try {
    return cleanWalls(
      JSON.parse(
        localStorage.getItem(WALLS_KEY) ??
          localStorage.getItem('bp-planner-lines') ??
          'null',
      ),
    );
  } catch {
    return {};
  }
}

const LANTERN_BY_KEY: Record<string, Lantern> = Object.fromEntries(LANTERNS.map((m) => [m.key, m]));

const cleanLanterns = (raw: unknown): Lanterns =>
  Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(
      ([k, v]) => LANTERN_BY_KEY[k] && LANTERN_COLORS.includes(v),
    ),
  );

function loadLanterns(): Lanterns {
  try {
    return cleanLanterns(
      JSON.parse(
        localStorage.getItem(LANTERNS_KEY) ??
          localStorage.getItem('bp-planner-marks') ??
          'null',
      ),
    );
  } catch {
    return {};
  }
}

const cleanNotes = (raw: unknown): Notes =>
  Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(
      ([k, v]) =>
        Number.isInteger(Number(k)) &&
        Number(k) >= 0 &&
        Number(k) < ROWS * COLS &&
        typeof v === 'string' &&
        v !== '',
    ),
  );

function loadNotes(): Notes {
  try {
    return cleanNotes(JSON.parse(localStorage.getItem(NOTES_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

const cardLabel = (card: Card) => (card.dir ? `${card.name} · ${card.dir}` : card.name);

const cardOf = (id: string | null | undefined) => (id ? cardById[id] : undefined);

export default function App() {
  const [grid, setGrid] = useState(loadGrid);
  const [picking, setPicking] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState<number | null>(null);
  const [notes, setNotes] = useState(loadNotes);
  const [hover, setHover] = useState<CellPos | null>(null);
  const [lanterns, setLanterns] = useState(loadLanterns);
  const [walls, setWalls] = useState(loadWalls);
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const [openLantern, setOpenLantern] = useState<string | null>(null);
  const [zoom, setZoom] = useState(loadZoom);
  const sheetRef = useRef<HTMLElement>(null);
  const anchorRef = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const zoomChosenRef = useRef(localStorage.getItem(ZOOM_KEY) !== null);
  const [menuOpen, setMenuOpen] = useState(() => {
    const saved = localStorage.getItem(MENU_KEY);
    return saved ? saved === 'open' : window.innerWidth > 960;
  });

  useEffect(() => {
    localStorage.setItem(MENU_KEY, menuOpen ? 'open' : 'collapsed');
  }, [menuOpen]);

  const [view, setView] = useState<View>(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    return VIEWS.find((v) => v === saved) ?? 'rooms';
  });
  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  const zoomTo = (next: (z: number) => number, point?: Point) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const s = sheet.getBoundingClientRect();
    const p = sheet.querySelector('.plan')!.getBoundingClientRect();
    const x =
      point?.x ??
      (Math.max(s.left, 0) + Math.min(s.right, window.innerWidth)) / 2;
    const y =
      point?.y ??
      (Math.max(s.top, 0) + Math.min(s.bottom, window.innerHeight)) / 2;
    anchorRef.current = {
      x,
      y,
      fx: (x - p.left) / p.width,
      fy: (y - p.top) / p.height,
    };
    zoomChosenRef.current = true;
    setZoom((z) => clampZoom(next(z)));
  };

  const fitPlan = () => {
    zoomChosenRef.current = false;
    anchorRef.current = null;
    localStorage.removeItem(ZOOM_KEY);
    if (sheetRef.current) setZoom(defaultZoom(sheetRef.current));
    window.scrollTo(0, 0);
  };

  useLayoutEffect(() => {
    const fit = () => {
      if (!zoomChosenRef.current && sheetRef.current)
        setZoom(defaultZoom(sheetRef.current));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    anchorRef.current = null;
    localStorage.setItem(ZOOM_KEY, String(zoom));
    const sheet = sheetRef.current;
    if (!sheet) return;
    const p = sheet.querySelector('.plan')!.getBoundingClientRect();
    sheet.scrollLeft += p.left + anchor.fx * p.width - anchor.x;
    const dy = p.top + anchor.fy * p.height - anchor.y;
    if (
      sheet.scrollHeight > sheet.clientHeight + 1 &&
      sheet.classList.contains('zoomed')
    )
      sheet.scrollTop += dy;
    else window.scrollBy(0, dy);
  }, [zoom]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = Math.max(-25, Math.min(25, e.deltaY));
      zoomTo((z) => z * Math.exp(-delta * 0.01), {
        x: e.clientX,
        y: e.clientY,
      });
    };
    sheet.addEventListener('wheel', onWheel, { passive: false });
    return () => sheet.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(grid));
  }, [grid]);

  useEffect(() => {
    localStorage.setItem(LANTERNS_KEY, JSON.stringify(lanterns));
  }, [lanterns]);

  useEffect(() => {
    localStorage.setItem(WALLS_KEY, JSON.stringify(Object.keys(walls)));
  }, [walls]);

  useEffect(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  }, [notes]);

  const toggleWall = (key: string) =>
    setWalls((l) => {
      const { [key]: on, ...rest } = l;
      return on ? rest : { ...rest, [key]: true };
    });

  useEffect(() => {
    if (!openLantern) return;
    const onDown = (e: MouseEvent) =>
      !(e.target as Element).closest('.lantern, .lantern-pop') && setOpenLantern(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenLantern(null);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openLantern]);

  const setLantern = (key: string, color: LanternColor | null) => {
    setLanterns((m) => {
      const { [key]: _, ...rest } = m;
      return color ? { ...rest, [key]: color } : rest;
    });
    setOpenLantern(null);
  };

  const setCell = (index: number, id: string | null) =>
    setGrid((g) => g.map((v, i) => (i === index ? id : v)));

  const setNote = (index: number, text: string) =>
    setNotes((n) => {
      const { [index]: _, ...rest } = n;
      return text ? { ...rest, [index]: text } : rest;
    });

  const clearCell = (index: number) => {
    const wipe = () => {
      setCell(index, null);
      setNote(index, '');
    };
    if (noteIsBlank(notes[index])) return wipe();
    const code = cellCode(Math.floor(index / COLS), index % COLS);
    setDialog({
      eyebrow: 'Clear cell',
      title: `Clear cell ${code}?`,
      message:
        'This removes the room and its notes from the plan and can’t be undone.',
      confirmLabel: 'Clear cell',
      danger: true,
      onConfirm: wipe,
    });
  };

  const placed = grid.filter(cardOf).length;
  const complete = placed >= TOTAL_CELLS;

  const fileRef = useRef<HTMLInputElement>(null);

  const importJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const incoming: unknown = Array.isArray(data) ? data : data?.grid;
      if (!Array.isArray(incoming) || incoming.length !== ROWS * COLS) {
        throw new Error(
          `Expected a grid of ${ROWS * COLS} cells (${ROWS} rows × ${COLS} columns).`,
        );
      }
      let dropped = 0;
      const next: Grid = incoming.map((id, i) => {
        if (id == null) return null;
        if (
          typeof id !== 'string' ||
          !cardById[id] ||
          (i < COLS && i !== TOP_COL)
        ) {
          dropped++;
          return null;
        }
        return id;
      });
      const nextLanterns = cleanLanterns(data?.lanterns ?? data?.marks);
      const nextWalls = cleanWalls(data?.walls ?? data?.lines);
      const nextNotes = Object.fromEntries(
        Object.entries(cleanNotes(data?.notes)).filter(([i]) => next[Number(i)]),
      );
      setDialog({
        eyebrow: 'Import plan',
        title: 'Replace the current grid?',
        message:
          'The imported plan replaces every room, note, lantern and wall on the sheet.' +
          (dropped
            ? ` ${dropped} ${dropped === 1 ? 'cell has' : 'cells have'} an unknown room or invalid position and will be left empty.`
            : ''),
        confirmLabel: 'Replace',
        onConfirm: () => {
          setGrid(next);
          setLanterns(nextLanterns);
          setWalls(nextWalls);
          setNotes(nextNotes);
        },
      });
    } catch (err) {
      setDialog({
        eyebrow: 'Import failed',
        title: 'Could not import',
        message: err instanceof Error ? err.message : String(err),
        info: true,
      });
    }
  };

  const exportJson = () => {
    const data = {
      version: 1,
      rows: ROWS,
      cols: COLS,
      grid,
      lanterns,
      walls: Object.keys(walls),
      notes,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blu3prints.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasExtras =
    Object.keys(lanterns).length > 0 || Object.keys(walls).length > 0;
  const clearAll = () =>
    setDialog({
      eyebrow: 'Clear sheet',
      title: 'Clear the whole grid?',
      message:
        'This removes every room, note, lantern and wall from the plan and can’t be undone.',
      confirmLabel: 'Clear grid',
      danger: true,
      onConfirm: () => {
        setGrid(Array(ROWS * COLS).fill(null));
        setLanterns({});
        setWalls({});
        setNotes({});
      },
    });

  const inspectedCard = inspecting === null ? undefined : cardOf(grid[inspecting]);

  return (
    <div className={`app${menuOpen ? '' : ' collapsed'}`}>
      {!menuOpen && (
        <button
          className="btn btn-icon menu-open"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded="false"
          title="Open menu"
        >
          <Icon name="menu" />
        </button>
      )}

      <div className="zoom" role="group" aria-label="Zoom">
        <button
          className="btn btn-icon"
          onClick={() => zoomTo(stepZoom(-1))}
          disabled={zoom <= ZOOM_MIN}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Icon name="minus" />
        </button>
        <button
          className="btn zoom-value"
          onClick={fitPlan}
          aria-label={`Zoom ${Math.round(zoom * 100)}%. Click to fit the whole plan.`}
          title="Fit the whole plan"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          className="btn btn-icon"
          onClick={() => zoomTo(stepZoom(1))}
          disabled={zoom >= ZOOM_MAX}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Icon name="plus" />
        </button>
      </div>

      <aside className="titleblock" aria-label="Drawing details">
        <div className="tb-row tb-brand">
          <h1>blu3prints</h1>
          <button
            className="btn btn-icon"
            onClick={() => setMenuOpen(false)}
            aria-label="Collapse menu"
            aria-expanded="true"
            title="Collapse menu"
          >
            <Icon name="collapse" />
          </button>
        </div>

        <div className="tb-row">
          <div className={`tb-progress-head${complete ? ' complete' : ''}`}>
            <span className="eyebrow">Rooms drafted</span>
            <span className="tb-count">
              <strong>{placed}</strong>/{TOTAL_CELLS}
            </span>
          </div>
          <div
            className={`ruler${complete ? ' complete' : ''}`}
            role="progressbar"
            aria-label="Rooms drafted"
            aria-valuemin={0}
            aria-valuemax={TOTAL_CELLS}
            aria-valuenow={placed}
          >
            <div
              className="ruler-fill"
              style={{ width: `${(placed / TOTAL_CELLS) * 100}%` }}
            />
          </div>
        </div>

        <div className="tb-row tb-view">
          <span className="eyebrow" id="view-label">Plan shows</span>
          <div className="seg" role="group" aria-labelledby="view-label">
            <button
              className="btn"
              onClick={() => setView('rooms')}
              aria-pressed={view === 'rooms'}
            >
              <Icon name="image" /> Rooms
            </button>
            <button
              className="btn"
              onClick={() => setView('notes')}
              aria-pressed={view === 'notes'}
            >
              <Icon name="note" /> Notes
            </button>
            <button
              className="btn"
              onClick={() => setView('layout')}
              aria-pressed={view === 'layout'}
            >
              <Icon name="layout" /> Layout
            </button>
          </div>
        </div>

        <div className="tb-row tb-actions">
          <button className="btn" onClick={exportJson}>
            <Icon name="download" /> Export
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" /> Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={importJson}
            hidden
          />
          <button
            className="btn btn-redline"
            onClick={clearAll}
            disabled={!placed && !hasExtras}
          >
            <Icon name="erase" /> Clear
          </button>
        </div>

        <div className="tb-row tb-notes">
          <span className="eyebrow">General notes</span>
          <ol>
            <li>Click a cell to draft a room.</li>
            <li>Click a drafted room to add notes or reselect it.</li>
            <li>Hover a drafted room to read its notes.</li>
            <li>Use B and I in the notes for bold and italic.</li>
            <li>Switch the plan to notes to read them in place.</li>
            <li>Switch it to layout to see only the walls and lanterns.</li>
            <li>Right-click a cell to erase it.</li>
            <li>Erasing a cell also removes its notes.</li>
            <li>Click a circle to change its lantern colour.</li>
            <li>Click the edge of a gap to toggle a wall.</li>
            <li>In the directory, type to filter.</li>
            <li>No match? Search other rooms.</li>
            <li>Pinch over the plan to zoom.</li>
            <li>Plans save in this browser automatically.</li>
            <li>Export a plan to back it up or move it.</li>
          </ol>
        </div>
      </aside>

      <main
        className={`sheet${zoom > 1 ? ' zoomed' : ''}`}
        ref={sheetRef}
        style={{ '--zoom': zoom }}
      >
        <div className="plan" onMouseLeave={() => setHover(null)}>
          {Array.from(COL_LETTERS).map((letter, col) => (
            <div
              key={letter}
              className={`axis axis-col${hover?.col === col ? ' active' : ''}`}
              style={{ gridRow: ROWS + 1, gridColumn: col + 2 }}
              aria-hidden="true"
            >
              {letter}
            </div>
          ))}

          {Array.from({ length: ROWS }, (_, row) => (
            <Row
              key={row}
              row={row}
              grid={grid}
              notes={notes}
              view={view}
              hover={hover}
              onHover={setHover}
              onPick={setPicking}
              onInspect={setInspecting}
              onClear={clearCell}
            />
          ))}

          <div className="house-frame" aria-hidden="true" />
          <div className="house-frame house-frame-top" aria-hidden="true" />

          {WALLS.map((l) => {
            const on = !!walls[l.key];
            return (
              <button
                key={l.key}
                className={`wall wall-${l.dir}${on ? ' on' : ''}`}
                style={{ left: l.left, top: l.top }}
                onClick={() => toggleWall(l.key)}
                aria-label={`${l.label}: ${on ? 'solid' : 'invisible'}. Click to toggle.`}
                aria-pressed={on}
                title={`${l.label} · ${on ? 'solid' : 'invisible'}`}
              />
            );
          })}

          {LANTERNS.map((m) => {
            const color = lanterns[m.key];
            return (
              <button
                key={m.key}
                className={`lantern${color ? ' set' : ''}`}
                style={{
                  left: m.left,
                  top: m.top,
                  '--lantern-color': color && `var(--lantern-${color})`,
                }}
                onClick={() =>
                  setOpenLantern(openLantern === m.key ? null : m.key)
                }
                aria-label={`Lantern between ${m.label}: ${color ?? 'none'}. Click to choose a colour.`}
                aria-expanded={openLantern === m.key}
                title={`${m.label} · ${color ?? 'no lantern'}`}
              />
            );
          })}

          {openLantern && (
            <div
              className={`lantern-pop${LANTERN_BY_KEY[openLantern].start ? ' start' : ''}${LANTERN_BY_KEY[openLantern].end ? ' end' : ''}`}
              role="group"
              aria-label={`Lantern colour between ${LANTERN_BY_KEY[openLantern].label}`}
              style={{
                left: LANTERN_BY_KEY[openLantern].left,
                top: LANTERN_BY_KEY[openLantern].top,
              }}
            >
              {LANTERN_COLORS.map((c) => (
                <button
                  key={c}
                  className="swatch"
                  style={{ '--lantern-color': `var(--lantern-${c})` }}
                  onClick={() => setLantern(openLantern, c)}
                  aria-label={titleCase(c)}
                  aria-pressed={lanterns[openLantern] === c}
                  title={titleCase(c)}
                />
              ))}
              <button
                className="swatch none"
                onClick={() => setLantern(openLantern, null)}
                aria-label="No lantern"
                aria-pressed={!lanterns[openLantern]}
                title="None"
              />
            </div>
          )}
        </div>
      </main>

      <div className="caption">
        <span className="caption-title">The Atelier</span>
        <span className="caption-sub">The Grounds</span>
      </div>

      {dialog && <ConfirmDialog {...dialog} onClose={() => setDialog(null)} />}

      {inspecting !== null && inspectedCard && (
        <RoomDialog
          code={cellCode(Math.floor(inspecting / COLS), inspecting % COLS)}
          card={inspectedCard}
          note={notes[inspecting] ?? ''}
          onNote={(text) => setNote(inspecting, text)}
          onClear={() => {
            setInspecting(null);
            clearCell(inspecting);
          }}
          onReselect={() => {
            setInspecting(null);
            setPicking(inspecting);
          }}
          onClose={() => setInspecting(null)}
        />
      )}

      {picking !== null && (
        <Picker
          code={cellCode(Math.floor(picking / COLS), picking % COLS)}
          current={grid[picking]}
          onPick={(id) => {
            if (id) setCell(picking, id);
            else clearCell(picking);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}

interface RowProps {
  row: number;
  grid: Grid;
  notes: Notes;
  view: View;
  hover: CellPos | null;
  onHover: (cell: CellPos) => void;
  onPick: (index: number) => void;
  onInspect: (index: number) => void;
  onClear: (index: number) => void;
}

function Row({
  row,
  grid,
  notes,
  view,
  hover,
  onHover,
  onPick,
  onInspect,
  onClear,
}: RowProps) {
  const rank = rankOf(row);
  return (
    <>
      <div
        className={`axis axis-row${hover?.row === row ? ' active' : ''}`}
        style={{ gridRow: row + 1, gridColumn: 1 }}
        aria-hidden="true"
      >
        {rank ?? ''}
      </div>
      {Array.from({ length: COLS }, (_, col) => {
        const i = row * COLS + col;
        if (row === 0 && col !== TOP_COL) return null;
        const id = grid[i];
        const card = cardOf(id);
        const code = cellCode(row, col);
        const noted = !!card && view === 'notes';
        const hasNote = !noteIsBlank(notes[i]);
        const outlined = view === 'layout';
        const peekable = !!card && !noted && hasNote;
        return (
          <button
            key={i}
            className={`cell${card ? ' filled' : ''}${noted ? ' noted' : ''}${outlined ? ' outlined' : ''}${row === 0 ? ' top' : ''}`}
            style={{ gridRow: row + 1, gridColumn: col + 2 }}
            onClick={() => (card ? onInspect(i) : onPick(i))}
            onMouseEnter={() => onHover({ row, col })}
            onFocus={() => onHover({ row, col })}
            onContextMenu={(e) => {
              e.preventDefault();
              if (id) onClear(i);
            }}
            aria-label={
              card
                ? `${code}: ${cardLabel(card)}. Click for notes and actions, right-click to clear.`
                : `${code}: empty. Click to draft a room.`
            }
            title={
              peekable
                ? undefined
                : card
                  ? `${code} · ${cardLabel(card)} (right-click to clear)`
                  : `${code} · empty`
            }
          >
            {card && noted ? (
              <span className="cell-note" aria-hidden="true">
                <span className="cell-note-room">{card.name}</span>
                {hasNote ? (
                  <span className="cell-note-text">
                    <NoteText note={notes[i]} />
                  </span>
                ) : (
                  <span className="cell-note-empty">No notes</span>
                )}
              </span>
            ) : card ? (
              <>
                {outlined ? (
                  <>
                    <RoomWalls doors={card.doors} />
                    <span className="cell-name" aria-hidden="true">
                      {card.name}
                    </span>
                  </>
                ) : (
                  <img src={card.url} alt="" />
                )}
                {peekable && (
                  <span className="cell-note cell-note-peek" aria-hidden="true">
                    <span className="cell-note-text">
                      <NoteText note={notes[i]} />
                    </span>
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="cell-code">{code}</span>
                <span className="cell-plus" aria-hidden="true">
                  +
                </span>
              </>
            )}
          </button>
        );
      })}
    </>
  );
}

function ConfirmDialog({
  eyebrow,
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  info,
  onConfirm,
  onClose,
}: DialogOptions & { onClose: () => void }) {
  const focusRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    focusRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const cancel = (
    <button className="btn" onClick={onClose} ref={danger ? focusRef : null}>
      Cancel
    </button>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="dialog"
        role={danger ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-body">
          <span className="eyebrow">{eyebrow}</span>
          <h2 id="dialog-title">{title}</h2>
          <p id="dialog-message">{message}</p>
        </div>
        <div className="dialog-actions">
          {info ? (
            <button className="btn" onClick={onClose} ref={focusRef}>
              OK
            </button>
          ) : (
            <>
              {cancel}
              <button
                className={`btn${danger ? ' btn-redline' : ''}`}
                onClick={() => {
                  onConfirm?.();
                  onClose();
                }}
                ref={danger ? null : focusRef}
              >
                {danger && <Icon name="erase" />} {confirmLabel}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface RoomDialogProps {
  code: string;
  card: Card;
  note: string;
  onNote: (text: string) => void;
  onClear: () => void;
  onReselect: () => void;
  onClose: () => void;
}

function RoomDialog({ code, card, note, onNote, onClear, onReselect, onClose }: RoomDialogProps) {
  const { name, dir } = card;
  const layoutRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const fit = () =>
      layoutRef.current?.style.setProperty('--art', `${Math.round(body.offsetHeight)}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="dialog room-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Room in cell ${code}`}
      >
        <button
          className="btn btn-icon room-close"
          onClick={onClose}
          aria-label="Close room"
        >
          <Icon name="close" />
        </button>
        <div className="room-layout" ref={layoutRef}>
          <img className="room-art" src={card.url} alt={cardLabel(card)} />
          <div className="room-body" ref={bodyRef}>
            <div className="picker-title">
              <span className="eyebrow">Drafted room{dir && ` · ${dir}`}</span>
              <h2>
                {name} <span className="code-chip">{code}</span>
              </h2>
            </div>
            <NoteEditor note={note} onNote={onNote} />
            <div className="room-actions">
              <button className="btn" onClick={onReselect}>
                <Icon name="swap" /> Reselect room
              </button>
              <button className="btn btn-redline" onClick={onClear}>
                <Icon name="erase" /> Clear cell
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NoteText({ note }: { note: string }) {
  return parseNote(note).map(({ text, bold, italic }, i) => {
    let el: ReactNode = text;
    if (italic) el = <em>{el}</em>;
    if (bold) el = <strong>{el}</strong>;
    return <Fragment key={i}>{el}</Fragment>;
  });
}

const FORMATS = [
  { command: 'bold', label: 'Bold', icon: 'bold' },
  { command: 'italic', label: 'Italic', icon: 'italic' },
] as const;

type Format = (typeof FORMATS)[number]['command'];

function NoteEditor({ note, onNote }: { note: string; onNote: (text: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Record<Format, boolean>>({ bold: false, italic: false });
  const [empty, setEmpty] = useState(!note);

  useEffect(() => {
    const field = ref.current;
    if (!field) return;
    field.innerHTML = noteToHtml(note);
    field.focus();
    const range = document.createRange();
    range.selectNodeContents(field);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, []);

  useEffect(() => {
    const sync = () => {
      const sel = window.getSelection();
      if (!sel?.rangeCount || !ref.current?.contains(sel.anchorNode)) return;
      setActive({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
      });
    };
    document.addEventListener('selectionchange', sync);
    return () => document.removeEventListener('selectionchange', sync);
  }, []);

  const save = () => {
    const field = ref.current;
    if (!field) return;
    const text = htmlToNote(field);
    setEmpty(!field.textContent && !field.querySelector('br + br, div'));
    onNote(text);
  };

  const format = (command: Format) => {
    ref.current?.focus();
    document.execCommand(command);
    setActive((a) => ({ ...a, [command]: document.queryCommandState(command) }));
    save();
  };

  return (
    <div className="notes">
      <div className="notes-head">
        <span className="eyebrow" id="notes-label">
          Notes
        </span>
        <div className="notes-tools" role="group" aria-label="Formatting">
          {FORMATS.map(({ command, label, icon }) => (
            <button
              key={command}
              className="btn btn-icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => format(command)}
              aria-label={label}
              aria-pressed={active[command]}
              title={label}
            >
              <Icon name={icon} />
            </button>
          ))}
        </div>
      </div>
      <div
        ref={ref}
        className={`notes-field${empty ? ' is-blank' : ''}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby="notes-label"
        data-placeholder="Clues, codes, things to come back to…"
        onInput={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            document.execCommand('insertLineBreak');
            save();
          }
        }}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
      />
    </div>
  );
}

interface PickerProps {
  code: string;
  current: string | null;
  onPick: (id: string | null) => void;
  onClose: () => void;
}

function Picker({ code, current, onPick, onClose }: PickerProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const [searchOther, setSearchOther] = useState(false);

  const terms = useMemo(
    () =>
      query
        .toLowerCase()
        .split(/[\s-]+/)
        .filter(Boolean),
    [query],
  );
  const mainResults = useMemo(
    () => cards.filter((c) => terms.every((t) => c.search.includes(t))),
    [terms],
  );
  const showingOther = searchOther && mainResults.length === 0;
  const results = useMemo(() => {
    const found = showingOther
      ? otherCards.filter((c) => terms.every((t) => c.search.includes(t)))
      : mainResults;
    if (!current) return found;
    const room = cardById[current]?.room;
    const rank = (c: Card) => (c.id === current ? 0 : c.room === room ? 1 : 2);
    return found
      .map((c, i) => [c, i] as const)
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
      .map(([c]) => c);
  }, [showingOther, mainResults, terms, current]);

  const groups = useMemo(() => {
    const map = new Map<string, Card[]>();
    for (const c of results) {
      const group = map.get(c.room);
      if (group) group.push(c);
      else map.set(c.room, [c]);
    }
    return [...map];
  }, [results]);

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="picker"
        role="dialog"
        aria-modal="true"
        aria-label={`Room directory for cell ${code}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="picker-head">
          <div className="picker-title">
            <span className="eyebrow">Room directory</span>
            <h2>
              Drafting cell <span className="code-chip">{code}</span>
            </h2>
          </div>
          <div className="picker-tools">
            {current && (
              <button className="btn btn-redline" onClick={() => onPick(null)}>
                <Icon name="erase" /> Clear cell
              </button>
            )}
            <button
              className="btn btn-icon"
              onClick={onClose}
              aria-label="Close directory"
            >
              <Icon name="close" />
            </button>
          </div>
        </div>

        <label className="search">
          <Icon name="search" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOther(false);
            }}
            onKeyDown={(e) =>
              e.key === 'Enter' && results[0] && onPick(results[0].id)
            }
            placeholder="Search rooms… e.g. aquarium n, hallway"
            aria-label="Search rooms"
          />
          <span className="count">
            {results.length} {results.length === 1 ? 'card' : 'cards'}
          </span>
        </label>

        <div className="results">
          {showingOther && groups.length > 0 && (
            <span className="eyebrow results-note">
              Other rooms · no match in the main directory
            </span>
          )}
          {groups.length === 0 && (
            <div className="empty">
              <p>
                No rooms match “{query}”
                {showingOther ? ' in other rooms either' : ''}. Try a shorter
                name or a direction like “n”.
              </p>
              {!showingOther && (
                <button className="btn" onClick={() => setSearchOther(true)}>
                  <Icon name="search" /> Search other rooms
                </button>
              )}
            </div>
          )}
          {groups.map(([room, items]) => (
            <section key={room} className="group">
              <h3>
                {items[0].name}
                <span>
                  {items.length === 1
                    ? '1 orientation'
                    : `${items.length} orientations`}
                </span>
              </h3>
              <div className="group-cards">
                {items.map((c) => (
                  <button
                    key={c.id}
                    className={`result${c.id === current ? ' selected' : ''}`}
                    onClick={() => onPick(c.id)}
                    title={cardLabel(c)}
                  >
                    <img src={c.url} alt={cardLabel(c)} loading="lazy" />
                    <span className="dir">{c.dir || '—'}</span>
                    {c.id === current && (
                      <span className="current-tag">Current</span>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <CompassRose />
      </div>
    </div>
  );
}

function CompassRose() {
  const point = (angle: number, length: number, half: number) => (
    <g key={angle} transform={`rotate(${angle})`}>
      <path
        className="compass-solid"
        d={`M0 0V${-length}L${-half} ${-half}Z`}
      />
      <path className="compass-open" d={`M0 0V${-length}L${half} ${-half}Z`} />
    </g>
  );
  return (
    <svg className="compass" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle className="compass-face" r="58" />
      <circle className="compass-ring" r="58" />
      <circle className="compass-ring" r="47" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path
          key={i}
          className="compass-ring"
          transform={`rotate(${22.5 + i * 45})`}
          d="M0 -47V-58"
        />
      ))}
      {[45, 135, 225, 315].map((angle) => point(angle, 55, 8))}
      {[0, 90, 180, 270].map((angle) => point(angle, 74, 11))}
      <text y="-87">N</text>
      <text x="87">E</text>
      <text y="87">S</text>
      <text x="-87">W</text>
    </svg>
  );
}

const ICONS = {
  download: 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14',
  upload: 'M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 19h14',
  erase: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2l-4-4',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  swap: 'M4 8h15m0 0l-4-4m4 4l-4 4M20 16H5m0 0l4-4m-4 4l4 4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  collapse: 'M4 5h16v14H4zM15 5v14M8 9l3 3-3 3',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5h.01',
  bold: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z',
  italic: 'M10 5h8M6 19h8M14 5l-4 14',
  note: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h3',
  layout: 'M4 4h16v16H4zM4 12h5M13 12h7M12 4v4M12 16v4',
};

type IconName = keyof typeof ICONS;

function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
