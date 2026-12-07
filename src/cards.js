// WebP cards resolved to served URLs at build time.
const toCards = (modules) =>
  Object.entries(modules)
    .map(([file, url]) => {
      const id = file.split('/').pop().replace(/\.webp$/, '')
      return { id, url, search: id.replace(/-/g, ' ').toLowerCase() }
    })
    .sort((a, b) => a.id.localeCompare(b.id))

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
