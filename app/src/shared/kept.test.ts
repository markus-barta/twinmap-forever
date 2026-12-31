import { expect, test } from 'vitest'
import { keep, keptBookFrom, keptBookOut, keptFor, keptFrom, keptMine } from './kept'
import { noRoute } from './route'

const stop = { name: 'Goldshire', continent: 0, at: { x: 10, y: 20 }, pin: { m: 1429, x: 42, y: 65 } }
const hunter = 'Catubbio Sucameli'
const other = 'Brunilde Ferrozampa'

test('nothing readable was never kept, and each of the two stands alone', () => {
  expect(keptFrom(null)).toEqual({ route: null, pins: null, shopping: null, auction: null, asked: null })
  expect(keptFrom('junk')).toEqual({ route: null, pins: null, shopping: null, auction: null, asked: null })
  expect(keptFrom({ pins: [] })).toEqual({ route: null, pins: [], shopping: null, auction: null, asked: null }) // no pins is not the same as never kept
  expect(keptFrom({ route: { stops: [stop], next: 0, sent: false }, pins: [stop, { name: 3 }] })).toEqual({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping: null, auction: null, asked: null })
})

test('a screen changes one and the other stays; what it sends is checked', () => {
  const before = keptFrom({ pins: [stop] })
  expect(keep(before, 'route', { stops: [stop, 'junk'], next: 0, sent: false })).toEqual({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping: null, auction: null, asked: null })
  expect(keep(before, 'pins', [])).toEqual({ route: null, pins: [], shopping: null, auction: null, asked: null })
  expect(keep(before, 'pins', 'junk')).toEqual({ route: null, pins: [], shopping: null, auction: null, asked: null })
  expect(keep(before, 'settings', {})).toBe(before)
})

test('until a character is known the file is the copy alone, as before', () => {
  const book = keptBookFrom({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping: { [hunter]: [{ item: 2589, n: 2 }] }, auction: { 'EU-1': { saved: [], recent: [], stars: [] } } })
  expect(book.who).toBeNull()
  expect(book.kept.route?.stops).toEqual([stop])
  expect(keptBookOut(book)).toEqual(book.kept)
})

test('the first character seen takes the route and pins kept for the account, and the rest of the file stays', () => {
  const shopping = { [hunter]: [{ item: 2589, n: 2 }] }
  const auction = { 'EU-1': { saved: [], recent: [], stars: ['2589'] } }
  const before = keptBookFrom({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping, auction })
  const now = keptFor(before, hunter)
  expect(now.who).toBe(hunter)
  expect(now.kept.route?.stops).toEqual([stop])
  expect(now.kept.pins).toEqual([stop])
  expect(now.kept.shopping).toEqual(shopping)
  expect(now.kept.auction).toEqual(auction)
  expect(now.by[hunter]).toEqual({ route: now.kept.route, pins: [stop] })
  expect(keptFor(now, hunter)).toBe(now)
})

test('another character has an empty route and pin list; the one before keeps its own, and shopping stays', () => {
  const shopping = { [hunter]: [{ item: 2589, n: 2 }] }
  let book = keptFor(keptBookFrom({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping }), hunter)
  book = keptFor(book, other)
  expect(book.who).toBe(other)
  expect(book.kept.route).toEqual(noRoute())
  expect(book.kept.pins).toEqual([])
  expect(book.kept.shopping).toEqual(shopping)
  expect(book.by[hunter]).toEqual({ route: { stops: [stop], next: 0, sent: false }, pins: [stop] })
  book = keptMine({ ...book, kept: keep(book.kept, 'pins', [stop]) })
  book = keptFor(book, hunter)
  expect(book.kept.pins).toEqual([stop])
  expect(book.by[other]?.pins).toEqual([stop])
  const file = keptBookOut(book)
  expect(keptBookFrom(JSON.parse(JSON.stringify(file)))).toEqual(book)
  expect(file.shopping).toEqual(shopping)
})
