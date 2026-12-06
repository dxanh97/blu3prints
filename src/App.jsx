import { useEffect, useMemo, useRef, useState } from 'react'
import { cards, cardById } from './cards.js'

const ROWS = 10 // 9 house rows + 1 extra top row (only the middle column is usable)
const COLS = 5
const TOP_COL = 2 // zero-based index of the third column, the only active cell in the top row
const STORAGE_KEY = 'bp-planner-grid'

function loadGrid() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(saved) && saved.length === ROWS * COLS) return saved
    // Older saves had 9 rows: shift them down under the new top row
    if (Array.isArray(saved) && saved.length === (ROWS - 1) * COLS) return [...Array(COLS).fill(null), ...saved]
  } catch {}
  return Array(ROWS * COLS).fill(null)
}

export default function App() {
  const [grid, setGrid] = useState(loadGrid)
  const [picking, setPicking] = useState(null) // cell index being edited

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(grid))
  }, [grid])

  const setCell = (index, id) =>
    setGrid((g) => g.map((v, i) => (i === index ? id : v)))

  return (
    <div className="app">
      <header>
        <h1>Blue Prince Planner</h1>
        <button onClick={() => confirm('Clear the whole grid?') && setGrid(Array(ROWS * COLS).fill(null))}>
          Clear all
        </button>
      </header>

      <div className="grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {grid.map((id, i) => {
          const row = Math.floor(i / COLS)
          const col = i % COLS
          // Top row: only the third column gets a cell; the rest are empty spacers
          if (row === 0 && col !== TOP_COL) return <div key={i} className="cell spacer" aria-hidden="true" />
          const card = id && cardById[id]
          return (
            <button
              key={i}
              className={`cell${card ? ' filled' : ''}`}
              onClick={() => setPicking(i)}
              onContextMenu={(e) => {
                e.preventDefault()
                setCell(i, null)
              }}
              title={card ? `${id} (right-click to clear)` : row === 0 ? 'Top cell' : `Row ${row}, col ${col + 1}`}
            >
              {card ? <img src={card.url} alt={id} /> : <span>+</span>}
            </button>
          )
        })}
      </div>

      {picking !== null && (
        <Picker
          current={grid[picking]}
          onPick={(id) => {
            setCell(picking, id)
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}

function Picker({ current, onPick, onClose }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    return cards.filter((c) => terms.every((t) => c.search.includes(t)))
  }, [query])

  return (
    <div className="overlay" onClick={onClose}>
      <div className="picker" onClick={(e) => e.stopPropagation()}>
        <div className="picker-bar">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && results[0] && onPick(results[0].id)}
            placeholder="Search rooms… e.g. aquarium n, hallway keys"
          />
          <span className="count">{results.length}</span>
          {current && <button onClick={() => onPick(null)}>Clear cell</button>}
          <button onClick={onClose}>Close</button>
        </div>
        <div className="results">
          {results.map((c) => (
            <button
              key={c.id}
              className={`result${c.id === current ? ' selected' : ''}`}
              onClick={() => onPick(c.id)}
            >
              <img src={c.url} alt={c.id} loading="lazy" />
              <span>{c.id}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
