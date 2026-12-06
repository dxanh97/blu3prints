import { useEffect, useMemo, useRef, useState } from 'react';
import { cards, otherCards, cardById } from './cards.js';

const ROWS = 10; // 9 house rows + 1 extra top row (only the middle column is usable)
const COLS = 5;
const TOP_COL = 2; // zero-based index of the third column, the only active cell in the top row
const STORAGE_KEY = 'bp-planner-grid';
const COL_LETTERS = 'ABCDE';
const TOTAL_CELLS = (ROWS - 1) * COLS + 1;
const LANTERNS_KEY = 'bp-planner-lanterns';
const WALLS_KEY = 'bp-planner-walls';
const LANTERN_COLORS = ['yellow', 'orange', 'green', 'purple', 'blue', 'red'];

function loadGrid() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length === ROWS * COLS) return saved;
    // Older saves had 9 rows: shift them down under the new top row
    if (Array.isArray(saved) && saved.length === (ROWS - 1) * COLS)
      return [...Array(COLS).fill(null), ...saved];
  } catch {}
  return Array(ROWS * COLS).fill(null);
}

// Ranks are counted from the bottom of the house (rank 1) up to rank 9; the extra top row has no rank.
const rankOf = (row) => (row === 0 ? null : ROWS - row);
const cellCode = (row, col) =>
  row === 0 ? 'TOP' : `${COL_LETTERS[col]}${rankOf(row)}`;

const titleCase = (w) => w[0].toUpperCase() + w.slice(1);

// Lanterns sit in the gaps between cells, and in the gap between the outer cells and the house frame.
// Inner keys: "h:r:c" is between (r, c) and (r, c + 1); "v:r:c" is between (r, c) and (r + 1, c).
// Outer keys: "ot:c" / "ob:c" above / below column c, "ol:r" / "or:r" left / right of row r,
// "tl" / "tr" left / right of the top cell.
const LANTERNS = (() => {
  const list = [];
  // x is the lantern's horizontal position in cell units, used to keep its menu inside the page
  const add = (key, label, x, left, top) =>
    list.push({ key, label, left, top, end: x >= 3.5 });

  const midGap = 'calc(var(--gap) / 2)'; // outer circles sit mid-way between the cell edge and the house frame
  const colX = (c) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;
  const rowY = (r) =>
    `calc(${r} * (var(--cell) + var(--gap)) + var(--cell) / 2)`;
  const leftEdge = (c) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)))`;
  const rightEdge = (c) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)) + var(--cell))`;

  // Between neighbouring cells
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

  // Outside the house: top, bottom, left and right sides of the frame
  for (let c = 0; c < COLS; c++) {
    const topRow = c === TOP_COL ? 0 : 1;
    add(
      `ot:${c}`,
      `above ${cellCode(topRow, c)}`,
      c + 0.5,
      colX(c),
      `calc(${topRow} * (var(--cell) + var(--gap)) - ${midGap})`,
    );
    add(
      `ob:${c}`,
      `below ${cellCode(ROWS - 1, c)}`,
      c + 0.5,
      colX(c),
      `calc(${ROWS} * var(--cell) + ${ROWS - 1} * var(--gap) + ${midGap})`,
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
// Walls run between the closest corners of neighbouring rooms, along both edges of each gap.
// "lh:r:c:top|bottom" crosses the gap between (r, c) and (r, c + 1);
// "lv:r:c:left|right" crosses the gap between (r, c) and (r + 1, c).
// The top row has four more rooms beside the top room. They can't be drafted, but walls can run between them.
const roomCode = (row, col) =>
  row === 0 && col !== TOP_COL ? `${COL_LETTERS[col]}10` : cellCode(row, col);

const WALLS = (() => {
  const list = [];
  const cellX = (c) =>
    `calc(var(--label) + var(--gap) + ${c} * (var(--cell) + var(--gap)))`;
  const cellY = (r) => `calc(${r} * (var(--cell) + var(--gap)))`;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      for (const [edge, dy] of [
        ['top', '0px'],
        ['bottom', 'var(--cell)'],
      ]) {
        list.push({
          key: `lh:${r}:${c}:${edge}`,
          dir: 'h',
          label: `${titleCase(edge)} wall between ${roomCode(r, c)} and ${roomCode(r, c + 1)}`,
          left: `calc(${cellX(c)} + var(--cell) - 1px)`,
          top: `calc(${cellY(r)} + ${dy})`,
        });
      }
    }
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [edge, dx] of [
        ['left', '0px'],
        ['right', 'var(--cell)'],
      ]) {
        list.push({
          key: `lv:${r}:${c}:${edge}`,
          dir: 'v',
          label: `${titleCase(edge)} wall between ${roomCode(r, c)} and ${roomCode(r + 1, c)}`,
          left: `calc(${cellX(c)} + ${dx})`,
          top: `calc(${cellY(r)} + var(--cell) - 1px)`,
        });
      }
    }
  }
  return list;
})();
const WALL_KEYS = new Set(WALLS.map((l) => l.key));

// Walls are stored as a list of the keys that are solid
const cleanWalls = (raw) =>
  Array.isArray(raw)
    ? Object.fromEntries(
        raw.filter((k) => WALL_KEYS.has(k)).map((k) => [k, true]),
      )
    : {};

function loadWalls() {
  try {
    return cleanWalls(
      JSON.parse(
        localStorage.getItem(WALLS_KEY) ??
          localStorage.getItem('bp-planner-lines'),
      ),
    );
  } catch {
    return {};
  }
}

const LANTERN_BY_KEY = Object.fromEntries(LANTERNS.map((m) => [m.key, m]));

// Keep only known lanterns with a known colour
const cleanLanterns = (raw) =>
  Object.fromEntries(
    Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(
      ([k, v]) => LANTERN_BY_KEY[k] && LANTERN_COLORS.includes(v),
    ),
  );

function loadLanterns() {
  try {
    return cleanLanterns(
      JSON.parse(
        localStorage.getItem(LANTERNS_KEY) ??
          localStorage.getItem('bp-planner-marks'),
      ),
    );
  } catch {
    return {};
  }
}

// "billiardroom-ne" → { room: "billiardroom", dir: "NE" }
const splitId = (id) => {
  const i = id.lastIndexOf('-');
  return i < 0
    ? { room: id, dir: '' }
    : { room: id.slice(0, i), dir: id.slice(i + 1).toUpperCase() };
};

// Keyboard navigation works on the real DOM focus. Every plan object carries data-kind ("room" | "wall" |
// "lantern") and data-key, and only one of them is a tab stop (roving tabindex), so Tab doesn't walk 300 buttons.
const objEl = (kind, key) => document.querySelector(`.plan [data-kind="${kind}"][data-key="${key}"]`);
const centreOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DEFAULT_TAB_STOP = { kind: 'room', key: String(5 * COLS + TOP_COL) }; // C5, mid-plan

export default function App() {
  const [grid, setGrid] = useState(loadGrid);
  const [picking, setPicking] = useState(null); // cell index being edited
  const [hover, setHover] = useState(null); // { row, col } under the pointer, for the drafting crosshair
  const [lanterns, setLanterns] = useState(loadLanterns); // { lanternKey: colour }
  const [walls, setWalls] = useState(loadWalls); // { wallKey: true } for the solid walls
  const [dialog, setDialog] = useState(null); // confirm / info modal: { eyebrow, title, message, ... }
  const [openLantern, setOpenLantern] = useState(null); // lantern key whose colour menu is open
  const [tabStop, setTabStop] = useState(DEFAULT_TAB_STOP); // the one plan object that Tab lands on
  const goalRef = useRef(null); // { x, y } the arrow keys steer towards, like a text cursor's goal column
  const arrowMoveRef = useRef(false); // true while an arrow key is moving focus, so the goal isn't reset
  const focusPopRef = useRef(false); // true when the colour menu was opened from the keyboard
  const prevPickingRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(grid));
  }, [grid]);

  useEffect(() => {
    localStorage.setItem(LANTERNS_KEY, JSON.stringify(lanterns));
  }, [lanterns]);

  useEffect(() => {
    localStorage.setItem(WALLS_KEY, JSON.stringify(Object.keys(walls)));
  }, [walls]);

  const toggleWall = (key) =>
    setWalls((l) => {
      const { [key]: on, ...rest } = l;
      return on ? rest : { ...rest, [key]: true };
    });

  useEffect(() => {
    if (!openLantern) return;
    const onDown = (e) =>
      !e.target.closest('.lantern, .lantern-pop') && setOpenLantern(null);
    const onKey = (e) => e.key === 'Escape' && setOpenLantern(null);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openLantern]);

  const setLantern = (key, color) => {
    setLanterns((m) => {
      const { [key]: _, ...rest } = m;
      return color ? { ...rest, [key]: color } : rest;
    });
    // Picking from the keyboard: hand focus back to the lantern before its menu unmounts
    if (document.activeElement?.closest('.lantern-pop')) objEl('lantern', key)?.focus();
    setOpenLantern(null);
  };

  // Keyboard-opened colour menu: focus the current colour (or the first one)
  useEffect(() => {
    if (openLantern && focusPopRef.current) {
      const pop = document.querySelector('.lantern-pop');
      (pop?.querySelector('.swatch[aria-pressed="true"]:not(.none)') ?? pop?.querySelector('.swatch'))?.focus();
    }
    focusPopRef.current = false;
  }, [openLantern]);

  // Closing the directory returns focus to the room that was being edited
  useEffect(() => {
    const edited = prevPickingRef.current;
    prevPickingRef.current = picking;
    if (picking !== null || edited === null) return;
    // Deferred: if Enter picked the room, its keypress must finish before a button takes focus,
    // or that same keypress would click the cell and reopen the directory
    const id = setTimeout(() => objEl('room', edited)?.focus(), 0);
    return () => clearTimeout(id);
  }, [picking]);

  const setCell = (index, id) =>
    setGrid((g) => g.map((v, i) => (i === index ? id : v)));

  const placed = grid.filter((id) => id && cardById[id]).length;
  const complete = placed >= TOTAL_CELLS;

  // ---- Keyboard: arrows move, R / W / L switch object type, Delete erases (Enter is the buttons' own click) ----
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (picking !== null || dialog) return;
    const t = e.target;
    const idle = t === document.body || t === document.documentElement;
    if (!idle && !t.closest?.('.plan')) return; // typing in a field, or focus on another control
    if (t.closest?.('.lantern-pop')) return; // the colour menu handles its own keys

    const plan = document.querySelector('.plan');
    const cur = idle ? null : t.closest('[data-kind]');
    const key = e.key;
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[key];
    const kindKey = { r: 'room', w: 'wall', l: 'lantern' }[key.toLowerCase()];
    if (!dir && !kindKey && key !== 'Delete' && key !== 'Backspace') return;

    // Nothing focused yet: the first key just lands on the last tab stop
    if (!cur) {
      if (!dir && !kindKey) return;
      e.preventDefault();
      const target = kindKey && kindKey !== tabStop.kind ? null : objEl(tabStop.kind, tabStop.key);
      const rect = plan.getBoundingClientRect();
      const mid = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      const nearest = (kind) =>
        [...plan.querySelectorAll(`[data-kind="${kind}"]`)].sort((a, b) => dist(centreOf(a), mid) - dist(centreOf(b), mid))[0];
      (target ?? nearest(kindKey))?.focus();
      return;
    }

    e.preventDefault();
    const { kind, key: objKey } = cur.dataset;
    if (openLantern) setOpenLantern(null);

    if (key === 'Delete' || key === 'Backspace') {
      if (kind === 'room') setCell(Number(objKey), null);
      else if (kind === 'wall') setWalls(({ [objKey]: _, ...rest }) => rest);
      else setLanterns(({ [objKey]: _, ...rest }) => rest);
      return;
    }

    const c = centreOf(cur);
    if (kindKey) {
      // Jump to the object of that type nearest to where the focus is now
      if (kindKey === kind) return;
      const next = [...plan.querySelectorAll(`[data-kind="${kindKey}"]`)].sort(
        (a, b) => dist(centreOf(a), c) - dist(centreOf(b), c),
      )[0];
      next?.focus();
      return;
    }

    // Arrow: the nearest object of the same type in that direction, inside a 45° cone (a narrower one for rooms).
    // Candidates are scored by distance, nudged towards the goal row/column so the focus doesn't drift.
    const horizontal = dir === 'left' || dir === 'right';
    const goal = goalRef.current ?? c;
    const slope = kind === 'room' ? 0.5 : 1.05;
    let best = null;
    for (const el of plan.querySelectorAll(`[data-kind="${kind}"]`)) {
      if (el === cur) continue;
      const p = centreOf(el);
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const along = horizontal ? (dir === 'right' ? dx : -dx) : dir === 'down' ? dy : -dy;
      const across = horizontal ? dy : dx;
      if (along < 2 || Math.abs(across) > slope * along + 2) continue;
      const drift = horizontal ? Math.abs(p.y - goal.y) : Math.abs(p.x - goal.x);
      const score = along + 0.5 * drift;
      if (!best || score < best.score - 0.5) best = { el, score, p };
    }
    if (!best) return;
    goalRef.current = horizontal ? { x: best.p.x, y: goal.y } : { x: goal.x, y: best.p.y };
    arrowMoveRef.current = true;
    best.el.focus();
  };
  useEffect(() => {
    const onKey = (e) => keyRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const fileRef = useRef(null);

  const importJson = async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // allow re-importing the same file
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const incoming = Array.isArray(data) ? data : data?.grid;
      if (!Array.isArray(incoming) || incoming.length !== ROWS * COLS) {
        throw new Error(
          `Expected a grid of ${ROWS * COLS} cells (${ROWS} rows × ${COLS} columns).`,
        );
      }
      // Unknown room IDs and the unusable top-row spacers become empty
      let dropped = 0;
      const next = incoming.map((id, i) => {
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
      setDialog({
        eyebrow: 'Import plan',
        title: 'Replace the current grid?',
        message:
          'The imported plan replaces every room, lantern and wall on the sheet.' +
          (dropped
            ? ` ${dropped} ${dropped === 1 ? 'cell has' : 'cells have'} an unknown room or invalid position and will be left empty.`
            : ''),
        confirmLabel: 'Replace',
        onConfirm: () => {
          setGrid(next);
          setLanterns(nextLanterns);
          setWalls(nextWalls);
        },
      });
    } catch (err) {
      setDialog({
        eyebrow: 'Import failed',
        title: 'Could not import',
        message: err.message,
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
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blue-prince-plan.json';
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
        'This removes every room, lantern and wall from the plan and can’t be undone.',
      confirmLabel: 'Clear grid',
      danger: true,
      onConfirm: () => {
        setGrid(Array(ROWS * COLS).fill(null));
        setLanterns({});
        setWalls({});
      },
    });

  return (
    <div className="app">
      <aside className="titleblock" aria-label="Drawing details">
        <div className="tb-row tb-brand">
          <h1>blu3prints</h1>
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
            <li>Right-click a cell to erase it.</li>
            <li>Click a circle to change its lantern colour.</li>
            <li>Click the edge of a gap to toggle a wall.</li>
            <li>
              <kbd>Arrow keys</kbd> move the focus. <kbd>R</kbd> <kbd>W</kbd>{' '}
              <kbd>L</kbd> jump to rooms, walls or lanterns.
            </li>
            <li>
              <kbd>Delete</kbd> or <kbd>Backspace</kbd> erases the focused item.
            </li>
            <li>
              <kbd>Enter</kbd> opens the directory, the colour menu, or toggles
              the wall.
            </li>
            <li>
              In the directory, type to filter. <kbd>Enter</kbd> picks the first
              match, <kbd>Esc</kbd> closes.
            </li>
            <li>Plans save in this browser automatically.</li>
          </ol>
        </div>
      </aside>

      <main className="sheet">
        <div
          className="plan"
          onMouseLeave={() => setHover(null)}
          onFocus={(e) => {
            const obj = e.target.closest?.('[data-kind]');
            if (!obj) return;
            setTabStop({ kind: obj.dataset.kind, key: obj.dataset.key });
            if (obj.dataset.kind !== 'room') setHover(null); // the axis crosshair only follows rooms
            // Focus that didn't come from an arrow key starts a fresh goal
            if (!arrowMoveRef.current) goalRef.current = centreOf(obj);
            arrowMoveRef.current = false;
          }}
        >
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
              hover={hover}
              tabStop={tabStop}
              onHover={setHover}
              onPick={setPicking}
              onClear={(i) => setCell(i, null)}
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
                data-kind="wall"
                data-key={l.key}
                tabIndex={tabStop.kind === 'wall' && tabStop.key === l.key ? 0 : -1}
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
                data-kind="lantern"
                data-key={m.key}
                tabIndex={tabStop.kind === 'lantern' && tabStop.key === m.key ? 0 : -1}
                onClick={(e) => {
                  focusPopRef.current = e.detail === 0; // Enter / Space, not a mouse click
                  setOpenLantern(openLantern === m.key ? null : m.key);
                }}
                aria-label={`Lantern between ${m.label}: ${color ?? 'none'}. Click to choose a colour.`}
                aria-expanded={openLantern === m.key}
                title={`${m.label} · ${color ?? 'no lantern'}`}
              />
            );
          })}

          {openLantern && (
            <div
              className={`lantern-pop${LANTERN_BY_KEY[openLantern].end ? ' end' : ''}`}
              role="group"
              aria-label={`Lantern colour between ${LANTERN_BY_KEY[openLantern].label}`}
              onKeyDown={(e) => {
                const swatches = [...e.currentTarget.querySelectorAll('.swatch')];
                const i = swatches.indexOf(document.activeElement);
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  swatches[(i + 1) % swatches.length].focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  swatches[(i - 1 + swatches.length) % swatches.length].focus();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  objEl('lantern', openLantern)?.focus();
                  setOpenLantern(null);
                }
              }}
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

      {dialog && <ConfirmDialog {...dialog} onClose={() => setDialog(null)} />}

      {picking !== null && (
        <Picker
          code={cellCode(Math.floor(picking / COLS), picking % COLS)}
          current={grid[picking]}
          onPick={(id) => {
            setCell(picking, id);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}

function Row({ row, grid, hover, tabStop, onHover, onPick, onClear }) {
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
        // Top row: only the third column gets a cell; the rest are empty spacers
        if (row === 0 && col !== TOP_COL) return null;
        const id = grid[i];
        const card = id && cardById[id];
        const code = cellCode(row, col);
        return (
          <button
            key={i}
            className={`cell${card ? ' filled' : ''}${row === 0 ? ' top' : ''}`}
            style={{ gridRow: row + 1, gridColumn: col + 2 }}
            data-kind="room"
            data-key={i}
            tabIndex={tabStop.kind === 'room' && tabStop.key === String(i) ? 0 : -1}
            onClick={() => onPick(i)}
            onMouseEnter={() => onHover({ row, col })}
            onFocus={() => onHover({ row, col })}
            onContextMenu={(e) => {
              e.preventDefault();
              onClear(i);
            }}
            aria-label={
              card
                ? `${code}: ${id}. Click to change, right-click to clear.`
                : `${code}: empty. Click to draft a room.`
            }
            title={
              card
                ? `${code} · ${id} (right-click to clear)`
                : `${code} · empty`
            }
          >
            {card ? (
              <img src={card.url} alt="" />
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

// Replaces the browser's confirm()/alert(). `info` shows a single OK button instead of Cancel + action.
function ConfirmDialog({
  eyebrow,
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  info,
  onConfirm,
  onClose,
}) {
  const focusRef = useRef(null);

  useEffect(() => {
    focusRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // A destructive action starts on Cancel, so a stray Enter can't trigger it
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
                  onConfirm();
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

function Picker({ code, current, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const [searchOther, setSearchOther] = useState(false); // opt-in search of the other-rooms folder

  // Card search text uses spaces for dashes ("aquarium eel e"), so dashes in the query count as spaces too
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
  // Other rooms are only searched after the main directory came up empty and the user asked for them
  const showingOther = searchOther && mainResults.length === 0;
  const results = useMemo(() => {
    const found = showingOther
      ? otherCards.filter((c) => terms.every((t) => c.search.includes(t)))
      : mainResults;
    if (!current) return found;
    // Editing a drafted room: its card comes first, then its other orientations, then everything else
    const room = splitId(current).room;
    const rank = (c) =>
      c.id === current ? 0 : splitId(c.id).room === room ? 1 : 2;
    return found
      .map((c, i) => [c, i])
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
      .map(([c]) => c);
  }, [showingOther, mainResults, terms, current]);

  // Group orientations of the same room under one heading
  const groups = useMemo(() => {
    const map = new Map();
    for (const c of results) {
      const { room, dir } = splitId(c.id);
      if (!map.has(room)) map.set(room, []);
      map.get(room).push({ ...c, dir });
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
                {room}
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
                    title={c.id}
                  >
                    <img src={c.url} alt={c.id} loading="lazy" />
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
      </div>
    </div>
  );
}

const ICONS = {
  download: 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14',
  upload: 'M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 19h14',
  erase: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2l-4-4',
};

function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
