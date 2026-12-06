# blu3prints design spec

The visual and interaction rules for the Blue Prince Planner. Every UI change follows this file. If a change needs something the spec doesn't cover, extend the spec in the same change, so the next agent inherits the decision.

Source of truth: tokens and components live in [`src/styles.css`](src/styles.css), markup in [`src/App.jsx`](src/App.jsx), fonts and favicon in [`index.html`](index.html).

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
6. **The plan is the hero.** The floor plan gets the most space and must fit the viewport height on desktop without scrolling.

---

## 2. Tokens

All colours, fonts and plan geometry are CSS custom properties on `:root`. **Never hardcode a colour (hex or rgba) in a rule; add or reuse a token.** Token definitions on `:root` are the only place raw colour values appear.

### Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#123a6b` | Page background (blueprint blue) |
| `--paper-hi` | `#1a4a85` | Centre of the page vignette |
| `--paper-lo` | `#0b2a52` | Edge of the page vignette |
| `--paper-deep` | `#0d2f5a` | Dialog surface; solid backing for sticky headers |
| `--ink` | `#eaf3ff` | Primary text, icons |
| `--ink-dim` | `rgba(222,236,255,.72)` | Body copy, secondary text |
| `--ink-faint` | `rgba(222,236,255,.5)` | Eyebrows, axis labels, cell codes, counts, placeholders |
| `--line` | `rgba(226,239,255,.85)` | Strong lines: title-block frame, hover borders |
| `--stroke` | `#c4d6ec` | Opaque stroke for the plan's walls and the house frame, so where they cross or overlap the join doesn't get brighter |
| `--line-soft` | `rgba(206,226,255,.38)` | Default borders, dividers, dashed empty cells |
| `--line-faint` | `rgba(206,226,255,.2)` | Sheet border, secondary frames |
| `--grid-major` / `--grid-minor` | `.11` / `.05` alpha | Background drafting grid (100px / 20px) |
| `--accent` | `#ffcf5a` | Highlighter: selection, focus ring, active labels |
| `--accent-ink` | `#1b2438` | Text placed on a solid `--accent` fill |
| `--done` | `#6fe3a1` | Completion only: the ruler fill and room count once all rooms are drafted |
| `--done-soft` / `--done-strong` | done at `.55` / `.85` alpha | Completed ruler fill gradient |
| `--redline` | `#ff9a8a` | Destructive actions |
| `--redline-soft` | redline at `.45` alpha | Redline button border |
| `--redline-wash` | redline at `.1` alpha | Redline button hover fill |

#### Surfaces and fills

Translucent on purpose, so the drafting grid shows through.

| Token | Value | Use |
|---|---|---|
| `--fill-rest` | white at `.03` | Resting fill: buttons, empty cells |
| `--fill-hover` | white at `.08` | Hover fill: buttons, cells, directory cards |
| `--surface-glass` | `rgba(9,34,68,.6)` | Framed panels over the grid (title block) |
| `--surface-ring` | `rgba(9,34,68,.35)` | Inner ring of a panel's double frame |
| `--surface-chip` | `rgba(6,22,46,.88)` | Small tags on top of card art (`.dir`) |
| `--scrim` | `rgba(4,16,34,.72)` | Dialog backdrop |

Contrast: `--ink` and `--ink-dim` pass WCAG AA on `--paper`. `--ink-faint` is for **labels of 10px+ that are decorative or redundant** (the same information is available elsewhere or via `aria-label`); don't use it for the only copy of important text.

The app is **dark-only** (`color-scheme: dark`). Don't add a light theme without a spec update; a "whiteprint" (white paper, blue lines) variant is the agreed direction if one is ever needed.

### Typography

Two families, loaded from Google Fonts in `index.html`:

- `--font-display`: **Barlow Condensed** (500/600/700), always UPPERCASE. Headings, numbers, values.
- `--font-mono`: **IBM Plex Mono** (400/500/600). Everything else: body, labels, buttons, inputs. It's the `body` default.

| Role | Family | Size | Weight | Tracking | Case |
|---|---|---|---|---|---|
| App title (`h1`) | display | 38px (30px mobile) | 700 | .01em | UPPER |
| Dialog title (`h2`) | display | 28px (22px mobile) | 600 | .02em | UPPER |
| Group heading (`h3`) | display | 17px | 600 | .12em | UPPER |
| Value (`.tb-value`) | display | 19px | 500 | .02em | Sentence |
| Big number (`.tb-count strong`) | display | 28px | 600 | — | — |
| Body / notes | mono | 12–13px, line-height 1.6 | 400 | — | Sentence |
| Input | mono | 16px (never smaller: iOS zoom) | 400 | — | — |
| Button | mono | 11px | 500 | .06em | UPPER |
| Eyebrow (`.eyebrow`) | mono | 10.5px | 500 | .14em | UPPER |
| Axis / code labels | mono | 10–11px | 500 | .06–.14em | UPPER |
| Chips / tags | mono | 9.5–10.5px | 600 | .08–.1em | UPPER |

Rule of thumb: **wide tracking goes with uppercase and small sizes; never track sentence-case text.**

### Spacing and shape

- Spacing is on a loose 2px grid; common values are 4, 6, 8, 10, 12, 16, 18, 20, 22, 28px. Panel rows pad `16px 18px`; dialogs pad `22px` (16px mobile).
- **Radius is 2px everywhere.** Drafting is sharp-cornered: no pills, no rounded cards.
- Borders are 1px. The only exceptions are the plan's strokes (solid `.wall`s, the house frame and a drafted room's outline): `2px solid var(--stroke)`, one consistent weight.
- Framed panels get a second outer frame (box-shadow ring or `outline` with `outline-offset: 6px`) like a drawing border.

### Plan geometry

| Token | Desktop | ≤960px | Meaning |
|---|---|---|---|
| `--cell` | `min((100dvh − 400px)/10, (100vw − 632px)/5, 128px)` | `min((100vw − 216px)/5, 96px)` | Room cell side |
| `--gap` | 28px | 24px | Gap between all plan tracks; wide enough to hold a lantern |
| `--dot` | 10px | 8px | Lantern circle diameter |
| `--label` | 26px | 20px | Axis label track |
| `--frame` | = `--gap` | = `--gap` | How far the house frame sits outside the cells: a full gap, so the outer lanterns sit between the cells and the frame and the frame never touches a lantern |

If you change the chrome around the plan (padding, title block width, extra rows), recompute the constants in `--cell` so the full plan still fits a 900px-tall desktop viewport with no page scroll.

### Elevation

Flat by default. Only these cast shadows, each a token:

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 8px 18px rgba(3,14,32,.45)` | Placed room card |
| `--shadow-card-hover` | `0 12px 24px rgba(3,14,32,.55)` | Placed room card on hover |
| `--shadow-dialog` | `0 40px 100px rgba(0,0,0,.55)` | Dialog |

The title block has no drop shadow; it gets a `--surface-ring` ring plus a `--line-faint` hairline ring instead.

### Motion

| What | Duration | Easing |
|---|---|---|
| Hover colour/border/background | 0.15s | default |
| Axis highlight | 0.12s | default |
| Hover lift (`translateY(-2px)`) | 0.15s | default |
| Progress ruler | 0.35s | ease |
| Overlay fade-in | 0.18s | ease-out |
| Dialog rise-in | 0.22s | `cubic-bezier(.2,.8,.2,1)` |

Motion is small and quick. No bouncing, no looping animation. `prefers-reduced-motion: reduce` disables all of it (global rule at the end of `styles.css`); keep that rule last.

---

## 3. Layout

- **Desktop (>960px):** two columns `1fr 320px`, 28px page padding, 40px gap. Plan centred in the left column; title block sticky on the right (like the title block in the corner of a real drawing).
- **Narrow (≤960px):** one column. Title block first and compact (`.tb-split` and `.tb-notes` hidden), plan below, sized by width. Page may scroll vertically; never horizontally.
- **Sheet border:** `.app::before` draws a fixed hairline frame 10px (6px mobile) inside the viewport. Keep it.
- **Dialog:** centred, `min(1040px, 94vw)` × `min(88dvh, 920px)`; full-screen with no frame on ≤960px.
- Test at **1440×900** and **375×812** at minimum.

---

## 4. Components

Class names are the component API. Reuse them; don't fork near-duplicates.

### Eyebrow `.eyebrow`
Small uppercase mono label above a value or section ("Rooms drafted", "Room directory"). Every titled section starts with one.

### Button `.btn`
Outlined, transparent, mono uppercase, min-height 38px, optional leading `<Icon>`.

| Variant | Class | Use |
|---|---|---|
| Default | `.btn` | Any non-destructive action |
| Redline | `.btn .btn-redline` | Erase / clear / delete |
| Icon-only | `.btn .btn-icon` | Close etc.; **must** have `aria-label` |

States: hover → `rgba(255,255,255,.09)` fill and `--line` border (redline: tinted red fill, `--redline` border); focus → global yellow ring; disabled → 40% opacity, `not-allowed` cursor, no hover. Disable destructive buttons when there's nothing to destroy.

There is deliberately **no filled "primary" button**. If one is ever needed, it's a solid `--accent` fill with `--accent-ink` text, and at most one per view.

### Icon `<Icon name>`
24×24 stroke paths in the `ICONS` map in `App.jsx`, rendered at 16px with `stroke: currentColor`, 1.8 width, round caps. Add new icons to the map in the same style (single path, no fills). Always `aria-hidden`.

### Title block `.titleblock` / `.tb-row`
Framed panel split into rows by `--line-soft` dividers, like a drawing's title block. Each row is eyebrow + content. `.tb-split` makes two side-by-side cells with a vertical divider. New app-level info and actions go here as a new `.tb-row`, not in a floating toolbar.

### Progress ruler `.ruler` / `.ruler-fill`
A ruler with minor ticks per room and major ticks every 10; the fill is a translucent white/grey gradient (`--line-soft` → `--line`) with `mix-blend-mode: screen`, and the count is `--ink`. When every room is drafted (`.complete`) the fill and the count switch to green `--done`. Must keep `role="progressbar"` and `aria-value*`.

### Floor plan `.plan`
A CSS grid: `label | 5 × cell` columns, `10 × cell | label` rows (top cell in row 1, ranks 9→1 in rows 2–10, column letters in row 11). **Every child is placed explicitly** (`gridRow`/`gridColumn` inline styles or CSS `grid-row/column`), because overlays (`.house-frame`) overlap cells and auto-placement would shove cells aside.

- `.axis-col` / `.axis-row`: A–E **below** the plan (under the bottom of the house frame), ranks 9→1 on the left (rank 1 is the bottom row). Column letters get a small top padding so they clear the frame. `.active` (yellow) follows the hovered/focused cell, a drafting crosshair.
- `.wall`: toggleable wall across the edges of each gap (see Wall), also absolutely positioned.
- `.lantern`: a circle in each gap between two neighbouring cells (see Lantern). Absolutely positioned with `calc()` from `--label`, `--cell` and `--gap`, so it stays out of grid auto-placement.
- `.house-frame`: `2px solid var(--stroke)` frame around ranks 1–9 (same stroke as a solid `.wall`), its stroke centred `--frame` outside the cell edges, so it sits on the same grid as the `.wall`s (a wall along the edge of the top room's neighbour continues the frame's side exactly; check alignment numerically if you touch `--frame` or the stroke width). `.house-frame-top` frames the top cell, open at the bottom into the house: the main frame's top edge is clipped away under the top cell, so there is no line between the top room and the house. `pointer-events: none`.

### Cell `.cell`
| State | Look |
|---|---|
| Empty | Dashed `--line-soft` border, 3.5% white fill, cell code top-left (`.cell-code`) |
| Empty hover/focus | Solid `--line` border, 8% fill, centred `+` fades/scales in |
| Filled (`.filled`) | Card art edge-to-edge, square corners, solid `2px --stroke` outline (centred on the cell edge, same stroke as the house frame and `.wall`s, so it joins them seamlessly), drop shadow |
| Filled hover | Lifts 2px, outline turns `--accent` |

Cell codes are column letter + rank (`C7`), or `TOP` for the extra top cell. Use the same codes anywhere a cell is referred to (titles, dialogs, aria labels).

### Lantern `.lantern` / `.lantern-pop`
A small circle in every gap between two cells that can hold rooms (77), plus 30 around the outside of the outer cells (including the top cell), centred in the gap between the cells and the house frame. The frame must never overlap a lantern. The menu aligns to the lantern's right edge (`.end`) on the right side of the plan so it stays clear of the title block. Empty = dashed `--line-soft` circle placeholder; click opens `.lantern-pop`, a small `--paper-deep` panel of six `.swatch` circles (Yellow, Orange, Green, Purple, Blue, Red) plus a dashed "none" swatch that clears it. `Esc` or a click outside closes it. Lit lanterns are solid `--lantern-*` fills with no border. Colours persist in `localStorage` (`bp-planner-lanterns`) and are included in the JSON export (`lanterns`).

**The colours are user data, not UI.** The `--lantern-*` tokens are the one place the "single yellow accent" and "red is destructive only" rules don't apply, and they must never be used for chrome. Circles are the one exception to the 2px-radius rule.

### Wall `.wall`
A wall joins the closest corners of two neighbouring rooms, along both edges of the gap between them (e.g. the top-right of B5 to the bottom-right of B6, and to the top-left of C5). 170 in all: two per gap. They cover the same 77 gaps that hold lanterns, plus the top row, which has four invisible rooms (`A10`, `B10`, `D10`, `E10`) beside the top room. Those can't be drafted or drawn, they only give the top room and the top-row gaps walls to connect to (16 extra walls). None run around the outside of the house (that's the house frame). Invisible by default; hover shows a faint dashed `--line-soft` preview; click toggles it solid (2px `--stroke`, `aria-pressed`). Hit area is 12px across, confined to the gap so it never covers a cell. Persisted in `localStorage` (`bp-planner-walls`, a list of solid keys) and included in the JSON export (`walls`). Lantern hit areas are `--dot` + 8px so they stay clear of the walls.

Terminology: **wall** = a toggleable segment between rooms, **lantern** = a coloured circle in a gap, **house frame** = the fixed outer border. Older saves and exports that use the names `marks` / `lines` are still read.

### Dialog: confirm / info `.dialog`
Replaces the browser's `confirm()` and `alert()`; never use the native ones. Same `.overlay`, panel look (grid paper, `--line` border, offset outline, `--shadow-dialog`) as the directory, 440px wide. `.dialog-body`: eyebrow + display title + one short sentence (`--ink-dim`); `.dialog-actions` under a `--line-soft` divider, right-aligned: Cancel, then the action as a default `.btn` (no filled primary button). Destructive actions use `.btn-redline` with the erase icon, `role="alertdialog"`, and start focused on Cancel; otherwise focus starts on the action. An info-only dialog (errors) has a single OK. `Esc` or a click outside cancels. Warnings about the action (e.g. cells an import will leave empty) go in the same sentence block, not in a second dialog.

### Dialog: room directory `.overlay` / `.picker`
- Overlay: dark blue scrim + 4px blur; click outside or `Esc` closes.
- Header: eyebrow + display title, with the target cell as a `.code-chip` (accent outline). Actions top-right.
- `.search`: underline-only field with a leading icon and a trailing count. Focused underline + icon turn yellow. Autofocus on open; `Enter` picks the first result.
- Results are grouped by room (`.group`) with a sticky `h3` (solid `--paper-deep` background so cards scroll under it) and an orientation count.
- When opened on a drafted cell, the results start with that room's group, and its current orientation is the first card (so `Enter` on an empty search keeps it); the rest follow in directory order.
- `.result`: card art + `.dir` tag (N/E/S/W/NS…). `.selected` = accent border + `.current-tag` ("Current", solid accent).
- `.empty`: plain sentence explaining what to try next, followed by a default `.btn` "Search other rooms" (search icon). Only the main directory (`assets/rooms`) is searched by default; the button opts in to `assets/other-rooms` (upgrade variants, antechamber, misc tiles) for that query. Results then show under a `.results-note` eyebrow ("Other rooms · …"); if they're empty too, the sentence says so and the button is gone. Editing the query returns to the main directory. Cards placed from either folder render on the plan.

### Chips and tags
- `.code-chip`: accent **outline**, for identifying a cell.
- `.current-tag`: accent **fill** with `--accent-ink`, for status.
- `.dir`: dark translucent fill with `--line-soft` border, for metadata on top of card art.

---

## 5. Interaction and accessibility rules

- Every interactive element is a real `<button>`/`<input>`; no clickable `div`s.
- Focus is always visible: the global `:focus-visible` yellow 2px ring. Don't remove or override it. The only variants are on the plan's thin shapes, where a box would be wrong: a focused `.wall` turns its own line solid `--accent`, and a focused `.lantern` gets a 2px `--accent` ring around the circle.
- The plan is fully keyboard-operable (see Keyboard below). Any new plan object needs `data-kind` / `data-key`, a roving `tabIndex`, and a place in that scheme.
- Every right-click or hover-only action needs a visible alternative (e.g. right-click-to-clear is also "Clear cell" in the directory) and must be mentioned in General notes.
- Icon-only buttons and cells have descriptive `aria-label`s ("B6: empty. Click to draft a room."). Decorative elements (axes, the house frame, icons) are `aria-hidden`.
- Dialogs use `role="dialog"`, `aria-modal`, an `aria-label`, autofocus the first field, and close on `Esc`.
- Touch targets are ≥38px on buttons; plan cells may be smaller on phones because the plan must fit the width.
- Inputs are 16px+ to avoid iOS zoom.

---

### Keyboard (plan)
Plan objects have a **kind**: `room`, `wall` or `lantern`. They use roving tabindex (exactly one is a tab stop, the last focused; default C5), so Tab doesn't walk 300+ buttons. Real DOM focus, not a fake cursor.

| Key | Does |
|---|---|
| Arrow keys | Move focus to the nearest object of the same kind in that direction. 45° cone (narrower for rooms); candidates are nudged towards the starting row/column so it doesn't drift. Walls and lanterns step diagonally along the corner/gap lattice, which is how every one of them stays reachable. No wrap. |
| `R` / `W` / `L` | Jump to the nearest room / wall / lantern from the current focus. |
| `Delete` / `Backspace` | Erase: clear the room, make the wall invisible, clear the lantern colour. |
| `Enter` (or `Space`) | The button's own click: open the directory, toggle the wall, open the colour menu. |

Rules: keys act when focus is in the plan or nowhere (first key lands on the tab stop); they're ignored while a dialog or the directory is open. The colour menu opened from the keyboard focuses the current colour; Left/Right (Up/Down) move between swatches, `Enter` picks, `Esc` closes, and focus returns to the lantern. Closing the directory returns focus to its room (deferred one tick, otherwise the same Enter keypress would click the cell and reopen it). Every shortcut is listed in General notes.

---

## 6. Copy

Speak like a drawing, briefly.

- Vocabulary: *draft* (place a room), *erase/clear*, *sheet*, *plan*, *directory*, *rank*, *general notes*.
- Eyebrows and buttons: 1–3 words, uppercase via CSS (write them in sentence case in JSX; don't type caps).
- Body/help text: sentence case, one idea per line, numbered in General notes.
- Name keys with `<kbd>` (`Enter`, `Esc`).
- Empty states say what happened and what to try: "No rooms match “x”. Try a shorter name or a direction like “n”."

---

## 7. Do / Don't

| Do | Don't |
|---|---|
| Use tokens for every colour and font | Hardcode hex values or add new font families |
| Draw structure with hairlines | Add filled cards, gradients on components, glassy panels |
| Keep corners at 2px | Use pills or large radii |
| Use yellow for the one thing that matters now | Use yellow for decoration or multiple competing highlights |
| Use redline only for destructive actions | Colour-code non-destructive things red |
| Add annotations (eyebrows, codes) for theme | Add clip-art, emoji, or illustrations |
| Place plan children explicitly in the grid | Rely on auto-placement inside `.plan` |
| Put new global actions in the title block | Add a separate toolbar or floating buttons |
| Respect reduced motion | Add looping or attention-seeking animation |

---

## 8. Checklist before finishing a UI change

1. No new hardcoded colours; new values became tokens and are documented in §2.
2. Desktop 1440×900: whole plan visible without scrolling; title block fits.
3. Mobile 375×812: no horizontal scroll; dialog is full-screen and usable.
4. Keyboard: Tab reaches the control, focus ring is visible, `Esc`/`Enter` behave.
5. `npm run build` passes and the browser console is clean.
6. If you introduced a new component, pattern or rule, add it to this file.

---

## 9. Known debt

- Room names come from file ids with no word breaks ("GUESTBEDROOM"); a display-name map would fix group headings.
