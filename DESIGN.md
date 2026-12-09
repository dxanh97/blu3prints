# blu3prints design spec

The visual and interaction rules for the Blue Prince Planner. Every UI change follows this file. If a change needs something the spec doesn't cover, extend the spec in the same change, so the next agent inherits the decision.

Source of truth: tokens and components live in [`src/styles.css`](src/styles.css), markup in the React components under [`src/`](src) (see Code structure in [CLAUDE.md](CLAUDE.md)), fonts and favicon in [`index.html`](index.html).

---

## 1. Concept

**The app is an architect's blueprint sheet.** The user is a draftsman laying out a 9 × 5 house plus one top cell, room by room.

Everything on screen should read as something you'd find on a technical drawing: hairlines, dashed construction lines, solid walls, a title block, monospace annotations, and coordinate labels. The room-card art is the only full-colour content; the UI around it stays monochrome blue and white so the cards pop.

### Principles

1. **Lines, not fills.** Structure comes from 1px borders on transparent backgrounds. Solid fills are reserved for the accent (selection) and for overlays that must cover content (sticky headers, chips).
2. **One accent, used sparingly.** Yellow `--accent` is a highlighter: current selection, focus, active axis, the active cell code. If more than ~3 things on screen are yellow, something is wrong.
3. **Green is for completion only.** `--done` appears once, when every room is drafted; nothing else uses it.
4. **Red is for destruction only.** `--redline` marks erase/clear actions, nothing else.
5. **Annotate like a drawing.** Small uppercase mono labels (eyebrows, axis letters, cell codes) carry the theme. Prefer adding an annotation over adding a decorative graphic.
6. **The plan is the hero.** The floor plan fills the width of the page and nothing pushes it aside: the page scrolls down to see the rest, and the menu and the plan controls (view switch and zoom) float over it.

---

## 2. Tokens

All colours, fonts and plan geometry are CSS custom properties on `:root`. **Never hardcode a colour (hex or rgba) in a rule; add or reuse a token.** Token definitions on `:root` are the only place raw colour values appear.

### Colour

| Token                           | Value                       | Use                                                                                                                  |
| ------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `--paper`                       | `#123a6b`                   | Page background (blueprint blue)                                                                                     |
| `--paper-hi`                    | `#1a4a85`                   | Centre of the page vignette                                                                                          |
| `--paper-lo`                    | `#0b2a52`                   | Edge of the page vignette                                                                                            |
| `--paper-deep`                  | `#0d2f5a`                   | Dialog surface; solid backing for sticky headers                                                                     |
| `--ink`                         | `#eaf3ff`                   | Primary text, icons                                                                                                  |
| `--ink-dim`                     | `rgba(222,236,255,.72)`     | Body copy, secondary text                                                                                            |
| `--ink-faint`                   | `rgba(222,236,255,.61)`     | Eyebrows, axis labels, cell codes, counts, placeholders                                                              |
| `--line`                        | `rgba(226,239,255,.85)`     | Strong lines: title-block frame, hover borders                                                                       |
| `--stroke`                      | `#c4d6ec`                   | Opaque stroke for the plan's walls and the house frame, so where they cross or overlap the join doesn't get brighter |
| `--line-soft`                   | `rgba(206,226,255,.38)`     | Default borders, dividers, dashed empty cells                                                                        |
| `--line-faint`                  | `rgba(206,226,255,.2)`      | Sheet border, secondary frames                                                                                       |
| `--grid-major` / `--grid-minor` | `.11` / `.05` alpha         | Background drafting grid (100px / 20px)                                                                              |
| `--accent`                      | `#ffcf5a`                   | Highlighter: selection, focus ring, active labels                                                                    |
| `--accent-ink`                  | `#1b2438`                   | Text placed on a solid `--accent` fill                                                                               |
| `--done`                        | `#6fe3a1`                   | Completion only: the ruler fill and room count once all rooms are drafted                                            |
| `--done-soft` / `--done-strong` | done at `.55` / `.85` alpha | Completed ruler fill gradient                                                                                        |
| `--redline`                     | `#ff9a8a`                   | Destructive actions                                                                                                  |
| `--redline-soft`                | redline at `.45` alpha      | Redline button border                                                                                                |
| `--redline-wash`                | redline at `.1` alpha       | Redline button hover fill                                                                                            |

#### Surfaces and fills

Translucent on purpose, so the drafting grid shows through.

| Token             | Value               | Use                                                                                                               |
| ----------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `--fill-rest`     | white at `.03`      | Resting fill: buttons, empty cells                                                                                |
| `--fill-hover`    | white at `.08`      | Hover fill: buttons, empty cells                                                                                  |
| `--surface-glass` | `rgba(9,34,68,.6)`  | Translucent framed panels over the grid (the title block is solid `--paper-deep`, since room art passes under it) |
| `--surface-ring`  | `rgba(9,34,68,.35)` | Inner ring of a panel's double frame                                                                              |
| `--surface-chip`  | `rgba(6,22,46,.88)` | The note overlay on top of card art                                                                               |
| `--scrim`         | `rgba(4,16,34,.72)` | Dialog backdrop                                                                                                   |

Contrast: `--ink` and `--ink-dim` pass WCAG AA on `--paper`. `--ink-faint` passes AA (4.5:1) on `--paper` and `--paper-deep`, so eyebrows in the title block and dialogs are readable, but drops to about 3.9:1 on the brighter `--paper-hi` centre of the vignette; it is for **labels of 10px+ that are decorative or redundant** (the same information is available elsewhere or via `aria-label`); don't use it for the only copy of important text.

The app is **dark-only** (`color-scheme: dark`). Don't add a light theme without a spec update; a "whiteprint" (white paper, blue lines) variant is the agreed direction if one is ever needed.

### Typography

Two families, loaded from Google Fonts in `index.html`:

- `--font-display`: **Barlow Condensed** (500/600/700), always UPPERCASE. Headings, numbers, values.
- `--font-mono`: **IBM Plex Mono** (400/500/600). Everything else: body, labels, buttons, inputs. It's the `body` default.

| Role                            | Family  | Size                           | Weight                   | Tracking | Case     |
| ------------------------------- | ------- | ------------------------------ | ------------------------ | -------- | -------- |
| App title (`h1`)                | display | 38px (30px mobile)             | 700                      | .01em    | UPPER    |
| Dialog title (`h2`)             | display | 28px (22px mobile)             | 600                      | .02em    | UPPER    |
| Group heading (`h3`)            | display | 17px                           | 600                      | .12em    | UPPER    |
| Big number (`.tb-count strong`) | display | 28px                           | 600                      | —        | —        |
| Body / notes                    | mono    | 12–13px, line-height 1.6       | 400                      | —        | Sentence |
| Input                           | mono    | 16px (never smaller: iOS zoom) | 400                      | —        | —        |
| Button                          | mono    | 11px                           | 500                      | .06em    | UPPER    |
| Eyebrow (`.eyebrow`)            | mono    | 10.5px                         | 500                      | .14em    | UPPER    |
| Axis labels (`.axis`)           | mono    | 16px, fixed at every zoom      | 500 (600 when `.active`) | .08em    | UPPER    |
| Cell codes (`.cell-code`)       | mono    | 12% of `--cell`, 8–10.5px      | 400                      | .06em    | UPPER    |
| Chips / tags                    | mono    | 9.5–10.5px                     | 600                      | .08–.1em | UPPER    |

Rule of thumb: **wide tracking goes with uppercase and small sizes; never track sentence-case text.**

### Spacing and shape

- Spacing is on a loose 2px grid; common values are 4, 6, 8, 10, 12, 16, 18, 20, 22, 28px. Panel rows pad `16px 18px`; dialogs pad `22px` (16px mobile).
- **Radius is 2px everywhere.** Drafting is sharp-cornered: no pills, no rounded cards.
- Borders are 1px. The only exceptions are the plan's strokes (solid `.wall`s, the house frame and the room walls' `.room-side`s, `var(--wall) solid var(--stroke)`, which turn `--accent` on a hovered or focused room): one consistent weight that scales with zoom. Anything positioned against a stroke offsets by `var(--wall) / 2`, never a fixed pixel value.
- Framed panels get a second outer frame (box-shadow ring or `outline` with `outline-offset: 6px`) like a drawing border.

### Plan geometry

| Token                                   | Desktop                                       | ≤960px                             | Meaning                                                                                                                                                     |
| --------------------------------------- | --------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cell-fit`                            | `(100vw − side − label)/6.5`                  | same (≤600px: `(100vw − 148px)/5`) | Room cell side at 100% zoom                                                                                                                                 |
| `--gap-fit`                             | cell / 4                                      | same (≤600px: 14px)                | Gap between all plan tracks; holds a lantern and a wall hit area                                                                                            |
| `--dot-fit`                             | min(cell × 0.105, gap − wall)                 | same (≤600px: 6px)                 | Lantern circle diameter; never wider than the space between two strokes                                                                                     |
| `--wall-fit`                            | 6px                                           | same (≤600px: 4.5px)               | Weight of walls, house frame and room walls at 100% zoom                                                                                                    |
| `--cell` / `--gap` / `--dot` / `--wall` | the `-fit` value × `--zoom` (set on `.sheet`) | same                               | As drawn                                                                                                                                                    |
| `--side`                                | 180px                                         | 120px                              | Page margins around the plan, clear of `.menu-open`                                                                                                         |
| `--label`                               | 26px                                          | 20px                               | Axis label track                                                                                                                                            |
| `--frame`                               | = `--gap`                                     | = `--gap`                          | How far the house frame sits outside the cells: a full gap, so the outer lanterns sit between the cells and the frame and the frame never touches a lantern |

The plan is `label + 5 cells + 6 gaps` wide, which with quarter-cell gaps is `label + 6.5 cells`. The menu overlays the page, so it never enters this calculation.

### Elevation

Flat by default. Only these cast shadows, each a token:

| Token             | Value                          | Use              |
| ----------------- | ------------------------------ | ---------------- |
| `--shadow-card`   | `0 8px 18px rgba(3,14,32,.45)` | Placed room card |
| `--shadow-dialog` | `0 40px 100px rgba(0,0,0,.55)` | Dialog           |

The title block floats over the plan, so it has `--shadow-card` on top of its `--surface-ring` and `--line-faint` rings.

### Motion

| What                                                                                       | Duration | Easing                     |
| ------------------------------------------------------------------------------------------ | -------- | -------------------------- |
| Hover colour/border/background                                                             | 0.15s    | default                    |
| Axis highlight                                                                             | 0.12s    | default                    |
| Hover lift (`translateY(-2px)`, directory results only)                                    | 0.15s    | default                    |
| Progress ruler                                                                             | 0.35s    | ease                       |
| Overlay fade-in                                                                            | 0.18s    | ease-out                   |
| Dialog rise-in                                                                             | 0.22s    | `cubic-bezier(.2,.8,.2,1)` |
| Menu slide-in (`slide-in`: fade + 8px from the right, each time the title block opens)     | 0.18s    | ease-out                   |
| Collapsed menu button fade-in                                                              | 0.18s    | ease-out                   |
| Lantern popover drop-in (`drop`: fade + 4px down)                                          | 0.15s    | ease-out                   |
| Room card or notes fade-in in a drafted cell (when a room is drafted or the view switches) | 0.18s    | ease-out                   |

Every animation is an entry: things appear with motion and leave at once. Entry offsets use the `translate` property, never `transform`, so they add to an element's own positioning transform (`.lantern-pop`'s `translateX`). Zoom changes are not animated, since the zoom anchors the scroll position to the pointer in the same frame.

Motion is small and quick. No bouncing, no looping animation. `prefers-reduced-motion: reduce` disables all of it (global rule at the end of `styles.css`); keep that rule last.

---

## 3. Layout

- **One column.** The plan is centred and fills the width at 100% zoom, with the menu open or closed. The page scrolls vertically, never horizontally.
- **Menu (title block):** an overlay, never a column. Opening or closing it must not move or resize the plan. Desktop: fixed 320px panel in the top-right corner. ≤960px: fixed across the top, compact (`.tb-notes` hidden). It scrolls inside itself if taller than the window. No scrim, and it stays open until collapsed.
- **Collapsed menu:** `.app.collapsed` hides the title block, leaving `.menu-open`, an icon button fixed in the top-right corner. The choice is saved in `localStorage` (`bp-planner-menu`); first visit is open on desktop, collapsed on ≤960px.
- **Top margin:** the page keeps 28px above the plan on desktop (60px at ≤960px, clear of `.menu-open`), so the house frame never touches the window edge.
- **Sheet border:** `.app::before` draws a fixed hairline frame 10px (6px mobile) inside the viewport. Keep it.
- **Zoomed (>100%):** `.sheet.zoomed` is a scrolling viewport with a `--line-faint` border. On narrow screens it scrolls sideways and the page scrolls down. The page itself never scrolls horizontally.
- **Dialog:** centred, `min(1040px, 94vw)` × `min(88dvh, 920px)`; full-screen with no frame on ≤960px.
- Test at **1440×900** and **375×812** at minimum.

---

## 4. Components

Class names are the component API. Reuse them; don't fork near-duplicates.

### Eyebrow `.eyebrow`

Small uppercase mono label above a value or section ("Rooms drafted", "Room directory"). Every titled section starts with one.

### Button `.btn`

Outlined, transparent, mono uppercase, min-height 38px, optional leading `<Icon>`.

| Variant   | Class               | Use                                    |
| --------- | ------------------- | -------------------------------------- |
| Default   | `.btn`              | Any non-destructive action             |
| Redline   | `.btn .btn-redline` | Erase / clear / delete                 |
| Icon-only | `.btn .btn-icon`    | Close etc.; **must** have `aria-label` |

States: hover → `rgba(255,255,255,.09)` fill and `--line` border (redline: tinted red fill, `--redline` border); focus → global yellow ring; disabled → 40% opacity, `not-allowed` cursor, no hover. Disable destructive buttons when there's nothing to destroy.

There is deliberately **no filled "primary" button**. If one is ever needed, it's a solid `--accent` fill with `--accent-ink` text, and at most one per view.

### Icon `<Icon name>`

24×24 stroke paths in the `ICONS` map in `src/ui/Icon.tsx`, rendered at 16px with `stroke: currentColor`, 1.8 width, round caps. Add new icons to the map in the same style (single path, no fills). Always `aria-hidden`.

### Title block `.titleblock` / `.tb-row`

Framed panel split into rows by `--line-soft` dividers, like a drawing's title block. The brand row holds the "Collapse menu" icon button (see Layout). Each row is eyebrow + content. New app-level info and actions go here as a new `.tb-row`, not in a floating toolbar.

### Segmented switch `.seg`

Two or more `.btn`s joined edge to edge (shared 1px border) inside a `role="group"` labelled by an eyebrow. Each button has `aria-pressed`; the pressed one gets an `--accent` border and text (no fill), so it reads as the current selection. This pressed look is shared by every toggle `.btn` (`.btn[aria-pressed='true']`), including the note formatting buttons. Used for view settings that pick one of a few modes, never for actions.

### Plan view switch `.view-switch`

A `.seg` of **Rooms** (image icon) and **Notes** (note icon) in its own floating panel (the same panel as Zoom), stacked directly above the zoom controls in `.plan-controls` (see Zoom), so the two plan settings sit together and stay reachable with the menu collapsed. It has no visible label; the group is `aria-label="Plan shows"`. Rooms shows card art in drafted cells (the default). Notes replaces the art in every drafted cell (`.cell.noted`, solid `--paper-deep`) with `.cell-note`: the room name as a small uppercase `--ink-faint` label (one line, ellipsis), then the cell's notes in `--ink` mono (line breaks, bold and italic kept), or "No notes" in italic `--ink-faint`. Text sizes and padding are fractions of `--cell` with no clamps, so they scale with zoom like the rest of the plan and padding clears the room walls (`var(--wall) / 2`); long notes fade out at the bottom with a mask instead of cutting through a line. Hover and click behaviour are unchanged. Empty cells look the same in both views. Drafted cells show their room walls in both (see Room walls). It's a view setting like zoom: saved in `localStorage` (`bp-planner-view`), not included in the JSON export.

### Room walls `.room-walls` / `.room-side`

Every drafted cell is drawn as a floor-plan room (`RoomWalls`, `src/ui/RoomWalls.tsx`) in both views: over the card art in Rooms (and over its note overlay) and over the notes in Notes, so a room's doorways always line up with the walls and lanterns around it. It's the cell's last child, so it sits above the art and notes. Room cards in the directory use the same walls as their hover and focus state (see Dialog: room directory); a room never gets a hover border. The colour is one registered custom property, `--wall-color` (`@property`, `<color>`), `--stroke` at rest and `--accent` while the cell is hovered or keyboard-focused, so the doorway gradients fade with the solid sides (0.15s). `.room-walls` holds four `.room-side` bars drawn exactly like a solid `.wall`, `var(--wall)` of solid `--stroke`, centred on the cell edge (the same box as the hover outline), so the walls between rooms run straight into the room's corners and the two read as one drawing. Each side the card has a door on (its `doors` in `src/rooms.json`) gets a centred doorway `--door` (15.4% of `--cell`) wide, cut with a gradient. That's the card art's door notch, measured where it meets the card edge (79 of 512px on nearly every card), so on the `#verify` overlay the gap sits exactly on the notch.

### Note overlay `.cell-note.cell-note-peek`

In the Rooms view, hovering or keyboard-focusing a drafted cell that has notes fades them in over the card art: a `--surface-chip` wash covering the cell, with the notes in `--ink` laid out like the notes view (without the room name). Text is a tenth of `--cell` but never under 9px, so it stays readable on a zoomed-out plan; long notes fade out at the bottom, and the full text is in the drafted-room dialog. It replaces the cell's native `title`, and the room walls stay on top, yellow while hovered. Cells without notes show nothing extra, and touch screens don't show it on tap.

### Zoom `.zoom` and plan controls `.plan-controls`

`.plan-controls` is a column fixed in the bottom-left corner (40px in and 52px up, so it clears the zoomed sheet’s horizontal scrollbar; 12px both ways at ≤960px), shown whether the menu is open or collapsed; the menu covers it where they overlap. It stacks the view switch above `.zoom`, 8px apart, both stretched to the same width. Each is a small `--paper-deep` panel (`--line-soft` border, `--shadow-card`, 4px padding). At ≤960px the sheet's bottom padding (`--foot`) is 128px so the plan scrolls clear of the stack. It holds zoom out, the current percentage (`.zoom-value`, click to fit the whole plan: it returns to the default view below, scrolls to the top and forgets the saved zoom) and zoom in. 100% means the plan fills the width; until the user zooms, the plan opens at the zoom that fits all of it in the window (never above 100%) and refits when the window is resized; phones (≤600px) open at 100% instead. Range 10–300% in 25% steps; pinch or `Ctrl`/`Cmd` + scroll over the plan zooms smoothly around the pointer. Zoom scales **cells, gaps, lantern circles, plan strokes** and the hit areas together (`--zoom`), so the plan keeps its proportions; 1px hairlines and axis labels keep their size. It's a view setting: saved in `localStorage` (`bp-planner-zoom-level`) only once the user changes it, not included in the JSON export.

### Location caption `.caption`

A fixed, bottom-right two-line caption copying the game's room-name overlay: `.caption-title` ("The Atelier") in `--font-caption` (Berkshire Swash) in `--ink`, and a smaller italic `.caption-sub` ("The Grounds") in `--font-caption-sub` (EB Garamond) in `--ink-dim`, both with `--shadow-caption`. Sentence case, never uppercased. `pointer-events: none`, below the menu and dialogs. These two fonts are the **only** exception to the two-family rule and are used nowhere else. They're the closest free match, not the game's own typeface.

### Progress ruler `.ruler` / `.ruler-fill`

A ruler with minor ticks per room and major ticks every 10; the fill is a translucent white/grey gradient (`--line-soft` → `--line`) with `mix-blend-mode: screen`, and the count is `--ink`. When every room is drafted (`.complete`) the fill and the count switch to green `--done`. Must keep `role="progressbar"` and `aria-value*`.

### Floor plan `.plan`

A CSS grid: `label | 5 × cell` columns, `10 × cell | label` rows (top cell in row 1, ranks 9→1 in rows 2–10, column letters in row 11). **Every child is placed explicitly** (`gridRow`/`gridColumn` inline styles or CSS `grid-row/column`), because overlays (`.house-frame`) overlap cells and auto-placement would shove cells aside.

- `.axis-col` / `.axis-row`: A–E **below** the plan (under the bottom of the house frame), ranks 9→1 on the left (rank 1 is the bottom row). Column letters get a small top padding so they clear the frame. `.active` (yellow) follows the hovered/focused cell, a drafting crosshair.
- `.wall`: toggleable wall across the edges of each gap (see Wall), also absolutely positioned.
- `.lantern`: a circle in each gap between two neighbouring cells (see Lantern). Absolutely positioned with `calc()` from `--label`, `--cell` and `--gap`, so it stays out of grid auto-placement.
- `.house-frame`: `var(--wall) solid var(--stroke)` frame around ranks 1–9 (same stroke as a solid `.wall`), its stroke centred `--frame` outside the cell edges, so it sits on the same grid as the `.wall`s (a wall along the edge of the top room's neighbour continues the frame's side exactly; check alignment numerically if you touch `--frame` or the stroke width). `.house-frame-top` frames the top cell, open at the bottom into the house: the main frame's top edge is clipped away under the top cell, so there is no line between the top room and the house. `pointer-events: none`.
- Entry: the map's entry point is a plain opening in the bottom edge of the house frame, centred under `C1`, with no door symbol. It's cut by the same `clip-path` as the top opening, is `--entry` wide (2 `--gap` − 1½ `--wall`) so it scales with zoom, and isn't interactive or saved.

### Cell `.cell`

| State                                | Look                                                                                                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empty                                | Dashed `--line-soft` border, 3.5% white fill, cell code top-left (`.cell-code`)                                                                                              |
| Empty hover/focus                    | Solid `--line` border, 8% fill, centred `+` fades/scales in                                                                                                                  |
| Filled (`.filled`)                   | Card art edge-to-edge, square corners, drop shadow, with the room's walls and doorways drawn over its edge                                                                   |
| Filled hover / focus                 | The room's walls (see Room walls) fade from `--stroke` to `--accent`, doorway gaps and all, instead of an outline around the cell; the room stays put (no lift, same shadow) |
| Filled, notes view (`.filled.noted`) | Room name and notes on `--paper-deep` instead of the art, with the room's walls and doorways (see Plan view switch)                                                          |

Cell codes are column letter + rank (`C7`), or `TOP` for the extra top cell. Use the same codes anywhere a cell is referred to (titles, dialogs, aria labels).

### Lantern `.lantern` / `.lantern-pop`

A small circle in every gap between two cells that can hold rooms (77), plus 25 around the top and sides of the outer cells (including the top cell), centred in the gap between the cells and the house frame. There are none below rank 1; the gap there stays so the frame keeps its place. The frame must never overlap a lantern. The menu aligns to the lantern's right edge (`.end`) on the right side of the plan so it stays clear of the title block, and to its left edge (`.start`) in the first column so a zoomed viewport doesn't clip it. Empty = dashed `--line-soft` circle placeholder; click opens `.lantern-pop`, a small `--paper-deep` panel of six `.swatch` circles (Yellow, Orange, Green, Purple, Blue, Red) plus a dashed "none" swatch that clears it. `Esc` or a click outside closes it. Lit lanterns are flat, solid `--lantern-*` fills with no border and no glow; hover and focus add only a 2px ring. Colours persist in `localStorage` (`bp-planner-lanterns`) and are included in the JSON export (`lanterns`).

| Lantern token      | Value     |
| ------------------ | --------- |
| `--lantern-yellow` | `#fff023` |
| `--lantern-orange` | `#ff9500` |
| `--lantern-green`  | `#2bf55c` |
| `--lantern-purple` | `#d26bff` |
| `--lantern-blue`   | `#1fe0ff` |
| `--lantern-red`    | `#ff3b4e` |

The values are saturated so each reads on `--paper` (at least 3:1) and apart from its neighbours; blue leans cyan so it doesn't sink into the page.

Room colours (each room's `colors` in `src/rooms.json`: the frame colours of its card) use `--room-*` tokens: `--room-yellow` … `--room-red` alias the six lantern colours, and `--room-black` is `#05080f`. They're game data like the lanterns, under the same rules.

**The colours are user data, not UI.** The `--lantern-*` tokens are the one place the "single yellow accent" and "red is destructive only" rules don't apply, and they must never be used for chrome. Circles are the one exception to the 2px-radius rule.

### Wall `.wall`

A wall joins the closest corners of two neighbouring rooms, along both edges of the gap between them (e.g. the top-right of B5 to the bottom-right of B6, and to the top-left of C5). 218 in all: two per gap. 154 cover the same 77 gaps between rooms that hold lanterns. 16 more are in the top row, which has four invisible rooms (`A10`, `B10`, `D10`, `E10`) beside the top room. Those can't be drafted or drawn, they only give the top room and the top-row gaps walls to connect to. The last 48 join the outer rooms' corners to the house frame: left of column A, right of column E, below rank 1 (beside the entry, never across it) and above the top room. Rank 9 and the sides of the top room reach the frame through the top-row walls. None run along the outside of the house (that's the house frame). Invisible by default; hover shows a faint dashed `--line-soft` preview; click toggles it solid (`--wall` `--stroke`, `aria-pressed`). Hit area is 12px across at 100% zoom, confined to the gap so it never covers a cell. Persisted in `localStorage` (`bp-planner-walls`, a list of solid keys) and included in the JSON export (`walls`). Lantern hit areas are `--dot` + 8px so they stay clear of the walls.

Terminology: **wall** = a toggleable segment between rooms, **lantern** = a coloured circle in a gap, **house frame** = the fixed outer border. Older saves and exports that use the names `marks` / `lines` are still read.

### Dialog: confirm / info `.dialog`

Replaces the browser's `confirm()` and `alert()`; never use the native ones. Same `.overlay`, panel look (grid paper, `--line` border, offset outline, `--shadow-dialog`) as the directory, 440px wide. `.dialog-body`: eyebrow + display title + one short sentence (`--ink-dim`); `.dialog-actions` under a `--line-soft` divider, right-aligned: Cancel, then the action as a default `.btn` (no filled primary button). Destructive actions use `.btn-redline` with the erase icon, `role="alertdialog"`, and start focused on Cancel; otherwise focus starts on the action. An info-only dialog (errors) has a single OK. `Esc` or a click outside cancels. Warnings about the action (e.g. cells an import will leave empty) go in the same sentence block, not in a second dialog.

### Dialog: drafted room `.dialog.room-dialog`

Clicking a drafted cell opens this; an empty cell goes straight to the directory. It's wider than a confirm dialog (`min(780px, 94vw)`) and laid out in two columns (`.room-layout`): on the left `.room-art`, the drafted card, a square exactly as tall as the details column beside it (`RoomDialog` measures `.room-body` with a `ResizeObserver` into `--art`, since CSS can't size a grid column from its row's height; capped at 45% of the dialog's width), top-aligned, in a `--line-soft` frame with 6px of `--fill-rest` matting; on the right `.room-body`: the eyebrow ("Drafted room · NE") and the room name as a display `h2` with the cell's `.code-chip`, then `.notes` (see Note editor), then `.room-actions`, left-aligned under the notes: "Reselect room" (opens the directory), then "Clear cell" (`.btn-redline`). The close icon button (`.room-close`) sits in the dialog's top-right corner and the title keeps clear of it. At ≤600px the columns stack: the art centred on top (up to 220px, 60% wide or 30% of the window height), then the details. The dialog scrolls inside itself if it's taller than 92% of the window. There is no Save button: notes save as they're typed. `Esc`, the close button or a press on the scrim closes it.

### Note editor `.notes` / `.notes-field`

`.notes-head` puts the "Notes" eyebrow on the left and `.notes-tools` on the right: **Bold** and **Italic** icon toggles (`.btn .btn-icon`, `aria-pressed` follows the caret). `.notes-field` is a `contenteditable` `role="textbox"` with the old textarea's look (`--line-soft` border, `--fill-rest`, 16px mono, line-height 1.6). It's a fixed **5 lines** tall and scrolls beyond that; no resize handle, and a `data-placeholder` shown while it's empty. Formatting is only bold (weight 600) and italic; pasted text comes in unformatted, and `Enter` inserts a line break. The buttons are the visible way to format; the browser's own bold/italic keys also work, but don't mention keys in General notes.

Notes are **stored as plain text with markdown-style markers** (`**bold**`, `*italic*`, `\*` for a literal asterisk) by `src/notes/noteFormat.ts`, so older plain-text notes and exports still read. Markers close at each line break. The editor is uncontrolled: its HTML is set once on open and serialised back on every input. The plan's notes view renders the same markers as `<strong>` / `<em>`.

Notes belong to the cell: reselecting the room keeps them, clearing the cell removes them. Clearing a cell that has notes (from this dialog, the directory or a right-click) asks first with a destructive confirm dialog; without notes it clears at once. Persisted in `localStorage` (`bp-planner-notes`, keyed by cell index) and included in the JSON export (`notes`).

### Dialog: room directory `.overlay` / `.picker`

- Overlay: dark blue scrim + 4px blur; click outside or `Esc` closes.
- Header: eyebrow + display title, with the target cell as a `.code-chip` (accent outline): "Drafting cell" for an empty cell, "Redrafting cell" when it already holds a room. Actions top-right.
- `.search`: underline-only field with a leading icon and a trailing count. Focused underline + icon turn yellow. Autofocus on open; `Enter` picks the first result.
- Results are grouped by room (`.group`) with a sticky `h3` (solid `--paper-deep` background so cards scroll under it) and an orientation count.
- When opened on a drafted cell (via "Reselect room"), the results start with that room's group, and its current orientation is the first card (so `Enter` on an empty search keeps it); the rest follow in directory order.
- `.result`: the card art alone, with no tag over it; the orientation is only in its tooltip and alt text ("Attic · E"). Hovering or keyboard-focusing a card draws its room walls (see Room walls) over the art in `--accent`, fading in from transparent, instead of a hover border or fill, plus the hover lift; no focus ring. The art sits in `.result-art`, a size container that sets `--cell` to its width and `--wall` to 3.5% of that, so the walls and doorways match the card at any size. `.selected` (the cell's current card) = accent border, four accent crop marks (12px × 2px L-brackets, 6px outside the frame; 8px and 3px at ≤960px) and the `.current-tag` ("Current", solid accent) centred on the bottom frame line, half outside the card, so nothing covers the art. `.group-cards` keeps 10px of bottom padding (taken from the next `h3`'s top padding) so the next sticky heading's solid fill never hides the marks or the tag.
- `.empty`: plain sentence explaining what to try next, followed by a default `.btn` "Search other rooms" (search icon). Only the main directory (`assets/rooms`) is searched by default; the button opts in to `assets/other-rooms` (upgrade variants, antechamber, misc tiles) for that query. Results then show under a `.results-note` eyebrow ("Other rooms · …"); if they're empty too, the sentence says so and the button is gone. Editing the query returns to the main directory. Cards placed from either folder render on the plan.

### Compass rose `.compass`

A white (`--ink`) eight-point compass floating in the bottom-right corner of the room directory, with N up, matching how card orientations are named. Drawn as inline SVG by `CompassRose` in `src/directory/CompassRose.tsx`: double ring with eight ticks, points split into a solid half and a `--paper-deep` half, N/E/S/W in `--font-display`, a `--surface-glass` face and a `--shadow-card` drop shadow so it reads over card art. 160px (104px at ≤960px). Decorative: `aria-hidden`, `pointer-events: none`, static. `.results` has bottom padding so the last row scrolls clear of it. It appears only in the directory.

### Chips and tags

- `.code-chip`: accent **outline**, for identifying a cell.
- `.current-tag`: accent **fill** with `--accent-ink`, for status. It sits on a frame line, never on top of card art.

---

## 5. Interaction and accessibility rules

- Every interactive element is a real `<button>`/`<input>`; no clickable `div`s.
- Focus is always visible: the global `:focus-visible` yellow 2px ring. Don't remove or override it. The only variants are on the plan's thin shapes, where a box would be wrong: a focused `.wall` turns its own line solid `--accent`, a focused drafted cell or directory card turns its room walls `--accent` (no ring), and a focused `.lantern` gets a 2px `--accent` ring around the circle.
- **No custom keyboard shortcuts on the page.** Don't add arrow-key navigation, hotkeys, or notes about keys in General notes. Plan objects keep the browser's default `Tab` / `Enter` behaviour; `Esc` closes overlays, and `Enter` in the directory search picks the first result.
- Every right-click or hover-only action needs a visible alternative (e.g. right-click-to-clear is also "Clear cell" in the drafted-room dialog) and must be mentioned in General notes.
- Icon-only buttons and cells have descriptive `aria-label`s ("B6: empty. Click to draft a room."). Decorative elements (axes, the house frame, icons) are `aria-hidden`.
- Dialogs use `role="dialog"`, `aria-modal`, an `aria-label`, autofocus the first field, and close on `Esc`.
- Touch targets are ≥38px on buttons; plan cells may be smaller on phones because the plan must fit the width.
- Inputs are 16px+ to avoid iOS zoom.

---

## 6. Copy

Speak like a drawing, briefly.

- Vocabulary: _draft_ (place a room), _erase/clear_, _sheet_, _plan_, _directory_, _rank_, _general notes_.
- Eyebrows and buttons: 1–3 words, uppercase via CSS (write them in sentence case in JSX; don't type caps).
- Body/help text: sentence case, one idea per line, numbered in General notes.
- Empty states say what happened and what to try: "No rooms match “x”. Try a shorter name or a direction like “n”."

---

## 7. Do / Don't

| Do                                            | Don't                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Use tokens for every colour and font          | Hardcode hex values or add new font families                                                      |
| Draw structure with hairlines                 | Add filled cards, gradients on components, glassy panels                                          |
| Keep corners at 2px                           | Use pills or large radii                                                                          |
| Use yellow for the one thing that matters now | Use yellow for decoration or multiple competing highlights                                        |
| Use redline only for destructive actions      | Colour-code non-destructive things red                                                            |
| Add annotations (eyebrows, codes) for theme   | Add clip-art, emoji, or illustrations (the one exception is the directory's compass rose)         |
| Place plan children explicitly in the grid    | Rely on auto-placement inside `.plan`                                                             |
| Put new global actions in the title block     | Add a separate toolbar or floating buttons (`.menu-open` and `.plan-controls` are the exceptions) |
| Respect reduced motion                        | Add looping or attention-seeking animation                                                        |

---

## 8. Checklist before finishing a UI change

1. No new hardcoded colours; new values became tokens and are documented in §2.
2. Desktop 1440×900: plan fills the width and doesn't move when the menu opens; title block fits.
3. Mobile 375×812: no horizontal scroll; dialog is full-screen and usable.
4. Keyboard: Tab reaches the control, focus ring is visible, `Esc`/`Enter` behave.
5. `npm run build` passes and the browser console is clean.
6. If you introduced a new component, pattern or rule, add it to this file.

---

## 9. Known debt

- Room names, groups, orientations, doors and colours come from `src/rooms.json`.
- **Throwaway: the `#verify` page** (`src/verify/`, loaded by `main.tsx` only in dev, so it's not in the production build). It steps through every card (main directory first, `←`/`→` keys or Prev/Next), narrowed by a `.search` field that matches name, card id, colour and `main`/`other` (`Enter` leaves the field so the arrows step through the matches, `Esc` clears it), draws its room walls and doorways on top of the card art at the same size (a Skeleton toggle hides them), edits doors per card and colours per room (kept in `localStorage`, `bp-verify-edits`), and exports the corrected `rooms.json`. It breaks the no-shortcuts rule on purpose. Delete the `src/verify/` folder, its `.verify*` styles and the `Root` hash switch in `main.tsx` once the room data is verified.
