import rooms from './rooms.json'

// Card id ("thepool-n") → its room entry and orientation, from rooms.json
const roomByCardId = {}
for (const room of rooms) {
  room.filePaths.forEach((path, i) => {
    const id = path.split('/').pop().replace(/\.webp$/, '')
    roomByCardId[id] = { room, orientation: room.orientations[i], order: i }
  })
}

// WebP cards resolved to served URLs at build time.
// Each card carries its room's display name ("The Pool"), the room id it groups under and its orientation tag.
const toCards = (modules) =>
  Object.entries(modules)
    .map(([file, url]) => {
      const id = file.split('/').pop().replace(/\.webp$/, '')
      const entry = roomByCardId[id]
      // Cards missing from rooms.json fall back to their file id
      const name = entry?.room.name ?? id
      const room = entry?.room.id ?? id
      const dir = entry && entry.orientation !== 'any' ? entry.orientation.toUpperCase() : ''
      const search = `${name} ${id.replace(/-/g, ' ')}`.toLowerCase()
      // Position in the room's orientations list (N E S W), so the directory keeps that order
      const order = entry?.order ?? 0
      return { id, url, name, room, dir, search, order }
    })
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        a.room.localeCompare(b.room) ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    )

// import.meta.glob options must be inline literals, so they're repeated per call
// Main picker list
export const cards = toCards(
  import.meta.glob('./assets/rooms/*.webp', { eager: true, query: '?url', import: 'default' }),
)
// Fallback list, searched on request when the main list has no match
export const otherCards = toCards(
  import.meta.glob('./assets/other-rooms/*.webp', { eager: true, query: '?url', import: 'default' }),
)

// Lookup covers both lists so cards placed from either one render on the grid
export const cardById = Object.fromEntries([...cards, ...otherCards].map((c) => [c.id, c]))
