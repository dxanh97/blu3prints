# blu3prints

A floor planner for Blue Prince: a 9 × 5 grid where each cell can hold any room card, picked from a searchable list.

## Layout

- `planner/`: React + Vite app
- `Room Cards/`: room card PNGs, named `room-direction.png` (`-n/-e/-s/-w`, `-ns/-ew`, `-4`)
- `tools/export_room_cards.py`: re-extracts the cards from a game install with UnityPy

## Run

```
npm --prefix planner install
npm --prefix planner run dev
```

Open http://localhost:5173. Click a cell to pick a card (type to search, Enter picks the first match), right-click a cell to clear it. The grid is saved in the browser's localStorage.

## Re-extracting the cards

```
pip install UnityPy
python tools/export_room_cards.py "<game folder>/BLUE PRINCE_Data" "Room Cards"
```
