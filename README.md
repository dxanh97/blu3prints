# blu3prints

A floor planner for Blue Prince: a 9 × 5 grid where each cell can hold any room card, picked from a searchable list.

## Layout

- `src/`: React + Vite app in TypeScript (`tsconfig.json`; `npm run typecheck` checks types, `npm run build` runs it too)
- `src/assets/rooms/`: room WebP cards named `room-direction.webp` (`-n/-e/-s/-w`, `-ns/-ew`, `-ne/-nw/-se/-sw`, `-4` for four-ways)
- `src/assets/other-rooms/`: all other WebP cards (upgrade variants like `room-upgrade-direction.webp`, the antechamber, misc tiles). Only searched when the main search has no results (via the "Search other rooms" button).

Both folders are loaded by the app (`src/cards.ts`).

## Run

```
npm install
npm run dev
```

Open http://localhost:5173/blu3prints/. Click a cell to pick a card (type to search, Enter picks the first match), right-click a cell to clear it. Zoom the plan with a trackpad pinch or the title block buttons. The menu floats over the plan and can be collapsed. The grid is saved in the browser's localStorage.

## Deploy

Pushes to `main` build and publish the site to GitHub Pages via `.github/workflows/deploy.yml` (https://dxanh97.github.io/blu3prints/). One-time setup: repo Settings → Pages → Source: **GitHub Actions**. The Vite `base` in `vite.config.ts` must match the repo name.
