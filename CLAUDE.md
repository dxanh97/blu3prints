# blu3prints

Blue Prince floor planner: React 19 + Vite + TypeScript (strict), no UI library. All styles are hand-written in `src/styles.css`; components are split by feature under `src/` (see Code structure); room cards are loaded in `src/cards.ts`, which takes each card's display name, room grouping, orientation and doors from `src/rooms.json` (add new card images there too). `doors` is parallel to `filePaths`: for each card, the sides of the art that have a doorway, as letters in `nesw` order (`"ns"`, `"esw"`, `""` for none). Read them off the card art: a doorway is the near-black break in the middle of an edge of the coloured frame (a black or dark red frame is not a door, so check those cards' notches by eye; a lit doorway, like Greenhouse's, still is one; Garage's roller door is not a doorway). `colors` is per room: the frame colours of its cards, from `yellow`, `orange`, `green`, `purple`, `blue`, `red`, `black`, in that order (`[]` for none; Aquarium has all seven). In dev, `#verify` (e.g. `http://localhost:5173/blu3prints/#verify`) checks and edits both.

## Code

### Structure

- `src/main.tsx`: entry; mounts `App`, or the dev-only `#verify` page.
- `src/App.tsx`: composition root. Wires the plan state, zoom, menu and view to the components and owns which dialog is open. Keep it thin: logic goes in `model/` or `hooks/`.
- `src/model/`: pure TypeScript, no React. Grid geometry and cell codes (`grid.ts`), CSS positions on the plan (`planGeometry.ts`), lanterns, walls, the `Plan` shape, plan file import/export (`planFile.ts`), every `localStorage` key and its load/save (`storage.ts`), zoom maths, views.
- `src/hooks/`: React state and side effects. `usePlan` (the persisted plan and every mutation), `useZoom`, `usePersistentState`, `useEscapeKey`, `useOutsideMouseDown`.
- `src/sheet/`: the drawing sheet: `Sheet`, `PlanRow`, `PlanCell`, `WallLayer`, `LanternLayer`, `LanternPicker`.
- `src/menu/`: the title block (`TitleBlock`, `DraftProgress`, `PlanActions`, `GeneralNotes`), `PlanControls` and `OpenMenuButton`.
- `src/dialogs/`: `ConfirmDialog`, `RoomDialog`, and the confirm dialog copy in `planDialogs.ts`.
- `src/directory/`: the room directory (`RoomDirectory`, `RoomGroupSection`, `CompassRose`, `useDirectorySearch`).
- `src/notes/`: the note format (`noteFormat.ts`), `NoteEditor` and `NoteText`.
- `src/ui/`: shared primitives: `Icon`, `RoomWalls`, `SearchField`, `downloadFile`.
- `src/verify/`: the dev-only `#verify` page.

### Conventions

- One exported component per file, named after the file, as a named export (no default exports); small private sub-components and hooks it alone uses may sit beside it. Props are an `interface` named `<Component>Props` above the component (an inline type is fine for a single prop).
- Put a new feature's components in its folder; anything used by more than one feature goes in `ui/`, `hooks/` or `model/`.
- Components don't touch `localStorage`: add keys and load/save functions to `model/storage.ts` and persist with `usePersistentState`.
- Use `import type` for type-only imports. Avoid `any`, and avoid non-null `!` where a type guard or a narrower type works.

### Comments

**No comments.** The code is the only source of truth: don't add comments (line, block, JSDoc or JSX `{/* */}`) to `.ts`, `.tsx` or `.css` files, and remove any you come across. Make intent clear through names, types and small functions instead.

## Design

**Read [DESIGN.md](DESIGN.md) before any UI change and follow it.** The app has a blueprint theme (drafting-sheet blue, hairlines, uppercase mono annotations, one yellow accent, red only for destructive actions). Use the tokens on `:root` instead of hardcoded colours, reuse the existing component classes, and run the checklist in DESIGN.md §8 before finishing. If a change introduces a new pattern, token or rule, update DESIGN.md in the same change.

## Commands

- `npm run dev`: dev server (also configured in `.claude/launch.json`)
- `npm run typecheck`: `tsc` type check only
- `npm run format` / `npm run format:check`: Prettier write / check (`src/rooms.json` is excluded; the `#verify` page lays it out)
- `npm run build`: type check + production build; must pass before finishing
