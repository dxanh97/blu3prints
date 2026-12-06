// Every PNG in assets/rooms and assets/other-rooms, resolved to a served URL at build time.
const modules = import.meta.glob('./assets/{rooms,other-rooms}/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const cards = Object.entries(modules)
  .map(([file, url]) => {
    const id = file.split('/').pop().replace(/\.png$/, '')
    return { id, url, search: id.replace(/-/g, ' ').toLowerCase() }
  })
  .sort((a, b) => a.id.localeCompare(b.id))

export const cardById = Object.fromEntries(cards.map((c) => [c.id, c]))
