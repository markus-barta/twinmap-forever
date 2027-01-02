import { expect, test } from 'vitest'
import { unitsOfWorld } from './geo'
import { VESSELS } from './services'
import { nextCall, ridesFrom, rideWatch, ROUNDS } from './timetable'

// The moments five ships were at the start of their round, from rides Shortest Path Forever had timed in the game in
// November 2026, on both sides of the clock starting over: [way, second of the server, seconds since the first stop was reached].
const RIDDEN: [number, number, number][] = [
  [11167, 1794870859, 218.7],
  [292, 1795629502, 181.1],
  [293, 1794872419, 18.2],
  [241, 1795902801, 184.7],
  [11616, 1795998551, 17.7],
]

test('the clock of the server puts the ships where rides had them', () => {
  for (const [path, at, since] of RIDDEN) {
    const { period, stops } = ROUNDS[path]!, [arrives, leaves] = stops[0]!, call = nextCall(path, 0, at)!
    const left = leaves - arrives - since // to the departure, by the ride
    const off = ((call.leaves - left + period * 1.5) % period) - period / 2
    expect(Math.abs(off), String(path)).toBeLessThan(2.5)
  }
})

test('every ship and zeppelin of the map has its round, a time for each of its stops', () => {
  for (const { path, stops } of VESSELS) expect(ROUNDS[path]?.stops.length, String(path)).toBe(stops.length)
})

test('a ship on its way arrives and then leaves; one at its dock leaves; a way nobody knows has no time', () => {
  const at = 1795629502, away = nextCall(292, 0, at)!
  expect(away.docked).toBe(false)
  expect(away.leaves - away.arrives).toBeCloseTo(60, 3)
  const there = nextCall(292, 0, at + away.arrives + 10)!
  expect(there).toMatchObject({ docked: true, arrives: 0, sure: false })
  expect(there.leaves).toBeCloseTo(50, 1)
  // A stop at the end of the round goes on into the next.
  const over = nextCall(303, 0, at)!
  expect(nextCall(303, 0, at + over.arrives + 55)!.leaves).toBeCloseTo(4.96, 0)
  expect(nextCall(1, 0, at)).toBeNull()
  expect(nextCall(292, 2, at)).toBeNull()
})

test('a ride puts its ship right for a day', () => {
  const at = 1795629502, by = nextCall(292, 0, at)!.leaves, rides = { 292: { off: 5, at: at - 100 } }
  expect(nextCall(292, 0, at, rides)).toMatchObject({ sure: true })
  expect(nextCall(292, 0, at, rides)!.leaves).toBeCloseTo(by + 5, 3)
  expect(nextCall(292, 0, at + 2 * 86400, rides)!.sure).toBe(false)
  expect(nextCall(241, 0, at, rides)!.sure).toBe(false)
})

// A ship straight out to sea to the west from a dock, and one that leaves the same dock beside it for 300 yards, then turns.
const spot = (x: number, y: number): [number, number] => (({ x, y }) => [x, y])(unitsOfWorld(x, y))
const dock = unitsOfWorld(0, 0), far = unitsOfWorld(0, 3000)
const ship = (path: number, points: [number, number][]) => ({ kind: 'ship' as const, path, side: 'A', way: [{ continent: 0 as const, points }], stops: [{ continent: 0 as const, ...dock, name: 'Here' }, { continent: 0 as const, ...far, name: 'There' }] })
const vessels = [ship(292, [spot(0, -500), spot(0, 0), spot(0, 3000)]), ship(241, [spot(0, 0), spot(0, 300), spot(3000, 300)])]
/** Yards a ship has gone, seconds after it left. */
const gone = (t: number): number => (t < 30 ? (t * t) / 2 : 450 + (t - 30) * 30)
const LEFT = 1795629502 + nextCall(292, 0, 1795629502)!.leaves
/** Four readings a second of one who goes as yards says, from the moment left. */
const watched = (yards: (t: number) => number, left: number) => {
  const watch = rideWatch(vessels), told = []
  for (let t = 0; t < 60; t += 0.25) {
    const ride = watch(0, unitsOfWorld(8, yards(t)), left + t)
    if (ride) told.push(ride)
  }
  return told
}

test('a character aboard tells which ship it is on and how far off the clock it left, once', () => {
  const told = watched(gone, LEFT + 2.4)
  expect(told).toHaveLength(1)
  expect(told[0]).toMatchObject({ path: 292, stop: 0 })
  expect(told[0]!.off).toBeCloseTo(2.4, 0)
  expect(watched(gone, LEFT - 7)[0]!.off).toBeCloseTo(-7, 0)
})

test('one who runs, swims, rides or flies along the way of a ship is on none, nor is one who stands at the dock', () => {
  for (const speed of [4.7, 7, 14, 29.6]) expect(watched((t) => speed * t, LEFT)).toEqual([])
  expect(watched(() => 0, LEFT)).toEqual([])
  expect(watched((t) => 600 - gone(t), LEFT)).toEqual([])
})

test('what is kept of the rides is checked', () => {
  expect(ridesFrom({ 292: { off: 1.5, at: 1795629502 }, 241: { off: 9999, at: 1 }, 7: { off: 1, at: 1 }, 293: null, 303: { off: 'x', at: 1 } })).toEqual({ 292: { off: 1.5, at: 1795629502 } })
  expect(ridesFrom(null)).toEqual({})
})
