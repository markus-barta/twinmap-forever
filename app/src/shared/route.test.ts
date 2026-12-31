import { expect, test } from 'vitest'
import type { GameMap } from './maps'
import { addStop, advance, bandOf, followed, gameRouteFrom, inWalkOrder, legsBetween, MAX_STOPS, moveStop, noRoute, removeStop, routeFrom, routeLegs, routeNews, stopAt, type Route, type Stop } from './route'

const stop = (name: string, x: number, y = 0, continent: 0 | 1 = 0): Stop => ({ name, continent, at: { x, y }, pin: { m: 1432, x: 10, y: 20 } })
const five = (): Route => ['a', 'b', 'c', 'd', 'e'].reduce((route, name, i) => addStop(route, stop(name, i)), noRoute())
const names = (route: Route): string => route.stops.map((s) => s.name).join('')

test('stops are added at the end, once each, up to a limit', () => {
  const route = five()
  expect(names(route)).toBe('abcde')
  expect(addStop(route, stop('again', 2)), 'the same point twice').toBe(route)
  expect(stopAt(route, 0, { x: 2, y: 0 })).toBe(2)
  expect(stopAt(route, 1, { x: 2, y: 0 }), 'the other continent').toBe(-1)
  expect(stopAt(advance(advance(advance(route))), 0, { x: 2, y: 0 }), 'a stop already walked to').toBe(-1)
  // A stop already done may be asked for again: the list of the stops (NextStop.svelte) may hold one place twice, never twice among those to walk.
  expect(names(addStop(advance(route), stop('a', 0)))).toBe('abcdea')
  let full = noRoute()
  for (let i = 0; i < MAX_STOPS + 5; i++) full = addStop(full, stop('s' + i, i))
  expect(full.stops.length).toBe(MAX_STOPS)
})

test('a route of five stops comes back from what was saved as it was, and anything else gives none', () => {
  const route = { ...advance(advance(five())), sent: true, t: 77 }
  expect(routeFrom(JSON.stringify(route))).toEqual(route)
  expect(routeFrom(null)).toEqual(noRoute())
  expect(routeFrom('not json')).toEqual(noRoute())
  expect(routeFrom('{"stops":[{"name":"x"},7],"next":3}')).toEqual(noRoute())
  expect(routeFrom(JSON.stringify({ stops: [stop('a', 1), { name: 'broken', continent: 4, at: { x: 1, y: 1 } }], next: 9 }))).toEqual({ stops: [stop('a', 1)], next: 1, sent: false })
  expect(routeFrom(JSON.stringify({ ...five(), owner: 'Questmeister' })).owner).toBe('Questmeister')
  expect(routeFrom(JSON.stringify({ ...five(), owner: 'bad:id' })).owner).toBeUndefined()
})

test('stops are taken away and moved, and any change means the game no longer has the route', () => {
  const sent = { ...advance(five()), sent: true } // a is done, b is next
  expect(names(removeStop(sent, 3))).toBe('abce')
  expect(removeStop(sent, 3).sent).toBe(false)
  expect(removeStop(sent, 0).next, 'a done stop taken away: the next one is still b').toBe(0)
  expect(removeStop(sent, 2).next).toBe(1)
  expect(removeStop(addStop(noRoute(), stop('only', 1)), 0)).toEqual(noRoute())
  expect(names(moveStop(sent, 4, 1))).toBe('aebcd')
  expect(names(moveStop(sent, 1, 3))).toBe('acdbe')
  expect(moveStop(sent, 1, 3).sent).toBe(false)
  expect(moveStop(sent, 2, 0), 'not before a stop already done').toBe(sent)
  expect(moveStop(sent, 2, 5), 'not past the end').toBe(sent)
  expect(advance(sent).sent, 'walking on changes nothing the game has').toBe(true)
})

test('the band tells every state of the stop ahead', () => {
  const route = advance(five()) // next is b, at x = 1
  expect(bandOf(noRoute(), null, true)).toEqual({ state: 'none' })
  expect(bandOf(route, { continent: 0, at: { x: 1, y: 3 } }, false)).toEqual({ state: 'closed', name: 'b', n: 2, of: 5 })
  expect(bandOf(route, null, true), 'in a dungeon').toEqual({ state: 'elsewhere', name: 'b', n: 2, of: 5 })
  expect(bandOf(route, { continent: 1, at: { x: 1, y: 0 } }, true).state).toBe('elsewhere')
  const going = bandOf(route, { continent: 0, at: { x: 1, y: 300 } }, true)
  expect(going).toMatchObject({ state: 'going', name: 'b', n: 2, of: 5, turn: 0 })
  expect(going.state === 'going' && going.far).toMatch(/^[\d,]+ yd north$/)
  expect(going.state === 'going' && going.minutes).toBeGreaterThan(1)
  expect(bandOf(route, { continent: 0, at: { x: 1.001, y: 0 } }, true)).toMatchObject({ state: 'arrived', minutes: 1 })
  // A way on foot known to the stop: its yards and its minutes, not the crow's.
  expect(bandOf(route, { continent: 0, at: { x: 1, y: 3 } }, true, 2100)).toMatchObject({ state: 'going', far: '2,100 yd north', minutes: 5, mount: false })
  expect(bandOf(route, { continent: 0, at: { x: 1, y: 3 } }, true, 2100, { speed: 14, mount: true })).toMatchObject({ minutes: 3, mount: true })
  let walked = route
  for (let i = 0; i < 4; i++) walked = advance(walked)
  expect(bandOf(walked, null, true)).toEqual({ state: 'complete' })
  expect(advance(walked)).toBe(walked)
  expect(addStop(walked, stop('new', 9)), 'a route walked to its end starts anew').toEqual({ stops: [stop('new', 9)], next: 0, sent: false })
  expect(addStop({ ...five(), owner: 'Questmeister' }, stop('f', 5)).owner, 'a stop the player adds makes the route theirs').toBeUndefined()
  expect(removeStop({ ...five(), owner: 'Questmeister' }, 0).owner).toBeUndefined()
  expect(moveStop({ ...five(), owner: 'Questmeister' }, 1, 2).owner).toBeUndefined()
  expect(advance({ ...five(), owner: 'Questmeister' }).owner, 'walking on keeps the owner').toBe('Questmeister')
})

test('a route goes to the game with every stop on its zone map and how near counts as there', () => {
  // A zone 1,000 yards wide and 500 high: 15 yards are 1.5 percent across and 3 percent down.
  const zone = { id: 1432, name: 'Loch Modan', parent: 0, level: 'zone', continent: 0, rect: { minX: 0, maxX: 500, minY: 0, maxY: 1000 }, area: 38 } as GameMap
  const route = advance(five())
  const news = routeNews(route, [zone], 99)!
  expect(news).toMatchObject({ t: 99, at: 2 })
  expect(news.stops.length, 'the stops done too: the numbers must be the same on both sides').toBe(5)
  expect(news.stops[0]).toEqual({ m: 1432, x: 10, y: 20, rx: 1.5, ry: 3, name: 'a' })
  expect(routeNews(route, [], 99), 'a zone the app does not know').toBeNull()
  expect(routeNews(addStop(route, { ...stop('sea', 9), pin: null }), [zone], 99), 'a stop in no zone').toBeNull()
  expect(routeNews(noRoute(), [zone], 99)).toBeNull()
})

test('the app follows the game along the route it sent, only forwards', () => {
  const sent = { ...advance(five()), sent: true, t: 5 } // next is 1, the second stop
  expect(gameRouteFrom({ t: 5, at: 3, of: 5 })).toEqual({ t: 5, at: 3, of: 5 })
  expect(gameRouteFrom({ t: 5, at: 'x' })).toBeNull()
  expect(followed(sent, { t: 5, at: 4 }).next).toBe(3)
  expect(followed(sent, { t: 5, at: 1 }), 'the game is behind: the app skipped').toBe(sent)
  expect(followed(sent, { t: 6, at: 4 }), 'another route').toBe(sent)
  expect(followed({ ...sent, sent: false }, { t: 5, at: 4 }).next, 'changed since it was sent').toBe(1)
  expect(followed(sent, { t: 5, at: 9 }).next, 'done in the game').toBe(5)
  expect(followed(sent, null)).toBe(sent)
})

test('stops go in the order to walk them, each time the nearest on foot of those left', async () => {
  const a = stop('a', 10), b = stop('b', 20), c = stop('c', 30), far = stop('far', 1, 0, 1)
  // As the crow flies a, b, c; on foot c is nearer than b from a (a wall between a and b).
  const foot = async (from: { x: number }, to: { x: number }[]): Promise<(number | null)[]> => to.map((p) => (from.x === 10 && p.x === 20 ? 999 : Math.abs(p.x - from.x)))
  expect((await inWalkOrder({ continent: 0, at: { x: 0, y: 0 } }, [far, c, b, a], foot)).map((s) => s.name).join(' ')).toBe('a c b far')
  // No way known at all: as the crow flies. The character nowhere known: as given.
  expect((await inWalkOrder({ continent: 0, at: { x: 0, y: 0 } }, [c, a, b], async (_, to) => to.map(() => null))).map((s) => s.name).join('')).toBe('abc')
  expect((await inWalkOrder(null, [c, a], foot)).map((s) => s.name).join('')).toBe('ca')
})

test('the legs still to walk start at the last stop done, or at the next where the journey leads there, and none crosses the sea', () => {
  const names = (route: Route, led: boolean): string[] => routeLegs(route, led).map((leg) => leg.map((s) => s.name).join('-'))
  expect(names(five(), false)).toEqual(['a-b', 'b-c', 'c-d', 'd-e'])
  const third = { ...five(), next: 2 }
  expect(names(third, false)).toEqual(['b-c', 'c-d', 'd-e'])
  expect(names(third, true)).toEqual(['c-d', 'd-e'])
  expect(names({ ...five(), next: 5 }, false)).toEqual([])
  const over = [stop('a', 0), stop('b', 1), stop('c', 0, 0, 1), stop('d', 1, 0, 1)].reduce(addStop, noRoute())
  expect(names(over, false)).toEqual(['a-b', 'c-d'])
})

test('the legs between the steps of a guide: none of a single step, none across the sea', () => {
  expect(legsBetween([])).toEqual([])
  expect(legsBetween([{ continent: 0 }])).toEqual([])
  const [a, b, c, d] = [{ continent: 0, n: 1 }, { continent: 0, n: 2 }, { continent: 1, n: 3 }, { continent: 0, n: 4 }] as const
  expect(legsBetween<{ continent: 0 | 1; n: number }>([a, b, c, d])).toEqual([[a, b]])
})

test('a loop starts over after its last stop, and a game that had it is to have it again', () => {
  const loop: Route = { ...five(), next: 4, sent: true, t: 5, loop: true }, again = { stops: loop.stops, next: 0, sent: false, loop: true, again: true }
  expect(advance(loop), 'reached or skipped in the app').toEqual(again)
  expect(followed(loop, { t: 5, at: 6 }), 'done in the game').toEqual(again)
  expect(followed({ ...loop, next: 1 }, { t: 5, at: 4 }).next).toBe(3)
  expect(advance({ ...loop, sent: false }), 'never sent: nothing to send again').toEqual({ stops: loop.stops, next: 0, sent: false, loop: true })
  expect(followed(again as Route, { t: 5, at: 6 }), 'the game still tells the round before').toEqual(again)
  expect(bandOf(again as Route, null, true)).toMatchObject({ n: 1, of: 5 })
  const news = { ...loop, stops: loop.stops.slice(0, 3), next: 2 }
  expect(removeStop(news, 2)).toEqual({ stops: news.stops.slice(0, 2), next: 0, sent: false, loop: true })
  expect(routeFrom(JSON.stringify(again))).toEqual(again)
  expect(routeFrom(JSON.stringify({ ...loop, next: 5 })).next).toBe(4)
})

test('the legs of a loop go all the way round, from the last stop done or from the next', () => {
  const names = (route: Route, led: boolean): string => routeLegs(route, led).map((leg) => leg.map((s) => s.name).join('')).join(' ')
  expect(names({ ...five(), loop: true }, false)).toBe('ea ab bc cd de')
  expect(names({ ...five(), loop: true, next: 2 }, false)).toBe('bc cd de ea ab')
  expect(names({ ...five(), loop: true, next: 2 }, true)).toBe('cd de ea ab')
})
