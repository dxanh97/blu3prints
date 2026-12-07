# blu3prints

Blue Prince floor planner: React 19 + Vite + TypeScript (strict), no UI library. All styles are hand-written in `src/styles.css`; components live in `src/App.tsx`; room cards are loaded in `src/cards.ts`, which takes each card's display name, room grouping and orientation from `src/rooms.json` (add new card images there too).

## Code

**No comments.** The code is the only source of truth: don't add comments (line, block, JSDoc or JSX `{/* */}`) to `.ts`, `.tsx` or `.css` files, and remove any you come across. Make intent clear through names, types and small functions instead.

## Design

**Read [DESIGN.md](DESIGN.md) before any UI change and follow it.** The app has a blueprint theme (drafting-sheet blue, hairlines, uppercase mono annotations, one yellow accent, red only for destructive actions). Use the tokens on `:root` instead of hardcoded colours, reuse the existing component classes, and run the checklist in DESIGN.md §8 before finishing. If a change introduces a new pattern, token or rule, update DESIGN.md in the same change.

## Commands

- `npm run dev`: dev server (also configured in `.claude/launch.json`)
- `npm run typecheck`: `tsc` type check only
- `npm run build`: type check + production build; must pass before finishing
