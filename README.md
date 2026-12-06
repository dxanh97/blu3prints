# blu3prints

A floor planner for Blue Prince: a 9 × 5 grid where each cell can hold any room card, picked from a searchable list.

## Layout

- `src/`: React + Vite app
- `src/assets/rooms/`: room card PNGs named `room-direction.png` (`-n/-e/-s/-w`, `-ns/-ew`, `-ne/-nw/-se/-sw`)
- `src/assets/other-rooms/`: all other card PNGs (upgrade variants like `room-upgrade-direction.png`, `-4` cards, the antechamber, misc tiles). Only searched when the main search has no results (via the "Search other rooms" button).

Both folders are loaded by the app (`src/cards.js`).

## Run

```
npm install
npm run dev
```

Open http://localhost:5173. Click a cell to pick a card (type to search, Enter picks the first match), right-click a cell to clear it. The grid is saved in the browser's localStorage.
