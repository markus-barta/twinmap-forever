import { expect, test } from 'vitest'
import { unitsOfWorld } from './geo'
import { journeyOf, legText, plan, planAskFrom, type PlanAsk, type Walk, type Where } from './plan'
import { legsOn } from './journey'
import type { Travel } from './services'
import { nextCall } from './timetable'
import { LINES } from './transit'

// Places of the reference trips of M24-F1 (design/route-planner.md, section 5), in yards of the world.
const STORMWIND: Where = [0, -8840.6, 489.7], IRONFORGE: Where = [0, -4821.8, -1155.4], MENETHIL: Where = [0, -3792.3, -783.3]
const GOLDSHIRE: Where = [0, -9459, 43], THERAMORE: Where = [1, -3825.4, -4516.6], RATCHET: Where = [1, -894.6, -3773]
const node = (id: number, name: string, w: Where) => ({ continent: w[0] as 0 | 1, ...unitsOfWorld(w[1], w[2]), id, name, side: 'A' })
const units = (w: Where): [number, number] => {
  const u = unitsOfWorld(w[1], w[2])
  return [u.x, u.y]
}
// Stormwind to Ironforge flies round by the west, as the game's way does (about 7,700 yards); Ironforge to Menethil straight.
const BEND: Where = [0, -6500, 3000]
const travel: Travel = {
  doors: [],
  nodes: [node(2, 'Stormwind', STORMWIND), node(6, 'Ironforge', IRONFORGE), node(7, 'Menethil Harbor', MENETHIL)],
  routes: [],
  flights: [
    { from: 0, to: 1, points: [units(STORMWIND), units(BEND), units(IRONFORGE)] },
    { from: 1, to: 2, points: [units(IRONFORGE), units(MENETHIL)] },
  ],
}
// On foot the straight line, but nothing climbs to the top of Thunder Bluff (over 100 yards high) from below it.
const up = (w: Where): boolean => w[0] === 1 && (w[3] ?? 0) > 100
const walk: Walk = (a, b) => (up(a) !== up(b) ? null : { yards: Math.hypot(a[1] - b[1], a[2] - b[2]), points: [a, b] })
const ask = (from: Where, to: Where, more: Partial<PlanAsk> = {}): PlanAsk => ({ from, to, name: 'there', side: 'A', speed: 7, ...more })
const modes = (legs: ReturnType<typeof plan>): string => (legs ?? []).map((l) => l.mode).join(' ')
const total = (legs: ReturnType<typeof plan>): number => (legs ?? []).reduce((s, l) => s + l.seconds, 0)

test('Goldshire to Ironforge goes by the Deeprun Tram, as Shortest Path does', () => {
  const legs = plan(ask(GOLDSHIRE, IRONFORGE), travel, walk)
  expect(modes(legs)).toBe('walk passage walk tram walk passage walk')
  expect(total(legs)).toBeCloseTo(363, -1)
  // The wait for the tram is half its period of 143 seconds, and the text says so.
  expect(legs![3]).toMatchObject({ mode: 'tram', name: 'Deeprun Tram, Ironforge' })
  expect(legs![3]!.wait).toBeCloseTo(143.333 / 2, 3)
  expect(legs!.map((_, i) => legText(legs!, i))).toEqual(['Walk', 'Through the passage', 'Walk', 'Deeprun Tram, wait about 1 min', 'Walk', 'Through the passage', 'Walk to there'])
})

test('flights in a row are one leg, the flight master talked to once, and the points are those of the way', () => {
  // Here Stormwind to Ironforge flies straight, quicker than the tram.
  const straight = { ...travel, flights: [{ from: 0, to: 1, points: [units(STORMWIND), units(IRONFORGE)] }, travel.flights![1]!] }
  const legs = plan(ask(STORMWIND, MENETHIL), straight, walk)
  expect(modes(legs)).toBe('flight')
  const yards = Math.hypot(STORMWIND[1] - IRONFORGE[1], STORMWIND[2] - IRONFORGE[2]) + Math.hypot(IRONFORGE[1] - MENETHIL[1], IRONFORGE[2] - MENETHIL[2])
  expect(legs![0]!.seconds).toBeCloseTo(yards / 29.6 + 3, 3)
  expect(legs![0]!.way).toHaveLength(4)
  expect(legs![0]!.name).toBe('Menethil Harbor')
  // Faster with the ability.
  expect(plan(ask(STORMWIND, MENETHIL, { fast: true }), straight, walk)![0]!.seconds).toBeCloseTo(yards / 29.6 / 1.2 + 3, 3)
})

test('no flight from or to a node the character has not learned', () => {
  expect(modes(plan(ask(STORMWIND, MENETHIL, { flights: [2, 7] }), travel, walk))).not.toContain('flight')
})

test('the ship waits half its period, and the other side does not ride it', () => {
  const legs = plan(ask(MENETHIL, THERAMORE), travel, walk)
  expect(modes(legs)).toBe('walk boat walk')
  expect(legs![1]).toMatchObject({ name: '', wait: 329.313 / 2 })
  expect(legs![1]!.seconds).toBeCloseTo(329.313 / 2 + (217.967 - 114.325), 3)
  // The Horde goes round by the ship of Booty Bay, both sides', or walks.
  expect(plan(ask(MENETHIL, THERAMORE, { side: 'H' }), travel, walk)!.some((l) => l.wait === 329.313 / 2)).toBe(false)
})

test('to the top of Thunder Bluff by the lift, where the straight walk has no way', () => {
  const legs = plan(ask(RATCHET, [1, -1197.2, 29.7, 130]), travel, walk)
  expect(modes(legs)).toBe('walk lift walk')
  expect(legs![1]!.name).toMatch(/^Thunder Bluff, (west|north) lift, Top$/)
  expect(legText(legs!, 1)).toBe('Lift up, wait about 15 s')
})

test('the two cars of a lift each have their own landing, one stop at its top and one at its foot', () => {
  // Thunder Bluff's west lift and its north lift, the Great Lift, Freewind Post.
  for (const pair of [[41701, 41711], [472961, 472971], [118981, 118991], [118982, 118992]]) {
    const cars = pair.map((path) => LINES.find((l) => l.path === path)!.stops.map((s) => s.at))
    for (const [one, other, ...more] of cars) {
      expect(more).toEqual([])
      expect(one!.slice(0, 3)).toEqual(other!.slice(0, 3))
      expect(Math.abs(one![3] - other![3])).toBeGreaterThan(50)
    }
    expect(Math.hypot(cars[0]![0]![1] - cars[1]![0]![1], cars[0]![0]![2] - cars[1]![0]![2])).toBeGreaterThan(15)
  }
})

test('the hearthstone only from where the character stands, and only when it saves 20 seconds', () => {
  const hearth = { at: [0, -857.1, -570.6, 11.2] as Where, name: 'Southshore', ready: 0 }
  expect(modes(plan(ask(RATCHET, MENETHIL, { hearth }), travel, walk))).toMatch(/^teleport walk/)
  // From Menethil to the place it takes: the walk is quicker than the stone's 15 seconds and 20 more.
  const near: Where = [0, -3700, -700]
  expect(modes(plan(ask(MENETHIL, near, { hearth: { ...hearth, at: [0, -3600, -700] } }), travel, walk))).toBe('walk')
  // A stone not ready for an hour is no use.
  expect(modes(plan(ask(RATCHET, MENETHIL, { hearth: { ...hearth, ready: 3600 } }), travel, walk))).not.toContain('teleport')
})

test('the journey planned is told and drawn as the one of Shortest Path: legs with their words, and the ship along its way', () => {
  const ship = { kind: 'ship' as const, path: 292, side: 'A', stops: [{ continent: 0 as const, ...unitsOfWorld(MENETHIL[1], MENETHIL[2]), name: 'Menethil Harbor' }, { continent: 1 as const, ...unitsOfWorld(THERAMORE[1], THERAMORE[2]), name: 'Theramore Isle' }], way: [{ continent: 0 as const, points: [units(MENETHIL), units([0, -3700, -900])] }, { continent: 1 as const, points: [units([1, -3900, -4400]), units(THERAMORE)] }] }
  const legs = plan(ask(MENETHIL, THERAMORE), { ...travel, vessels: [ship] }, walk)!
  const journey = journeyOf(legs, { m: 1445, x: 66, y: 49, name: 'Theramore' })
  expect(journey).toMatchObject({ name: 'Theramore', owner: 'Twinmap', left: Math.round(legs.reduce((s, l) => s + l.seconds, 0)) })
  if (journey.loading) throw new Error('planned')
  expect(journey.legs.map((l) => l.text)).toEqual(legs.map((_, i) => legText(legs, i)))
  // The ship goes along its way on both continents; the map draws every leg from its points.
  expect(journey.legs[1]!.way!.map((p) => p.continent)).toEqual([0, 0, 1, 1])
  expect(legsOn(journey, [])!.map((l) => l.mode)).toEqual(['walk', 'boat', 'walk'])
})

test('from Orgrimmar to Zephras Isle by the zeppelin of Skywatcher Plateau, the walk on the island measured on its grid', () => {
  const ORGRIMMAR: Where = [1, 1676, -4315], QUEST: Where = [2991, 3100, 1500]
  const asked: Where[][] = []
  const measured: Walk = (a, b) => (asked.push([a, b]), { yards: 1.4 * Math.hypot(a[1] - b[1], a[2] - b[2]), points: [a, [a[0], (a[1] + b[1]) / 2, a[2]], b] })
  const legs = plan(ask(ORGRIMMAR, QUEST, { side: 'H' }), travel, measured)
  expect(modes(legs)).toBe('walk zeppelin walk')
  expect(legs![1]!.to).toEqual([2991, 1962.2, 1014.9, 664])
  expect(asked.some(([a, b]) => a[0] === 2991 && b === QUEST), 'the walk on the island is measured').toBe(true)
  expect(legs![2]!.way).toHaveLength(3)
  // And drawn: the island's points are kept.
  const journey = journeyOf(legs!, { m: 2521, x: 50, y: 50, name: 'there' })
  if (journey.loading) throw new Error('planned')
  expect(journey.legs[2]!.way!.map((p) => p.continent)).toEqual([2991, 2991, 2991])
  // The Alliance takes its airship from Dalaran.
  expect(plan(ask([0, 300, 200], QUEST), travel, measured)!.find((l) => l.mode === 'zeppelin')!.from[0]).toBe(0)
})

test('what the window asks for a journey is checked', () => {
  const asked = { from: [0, -9459, 43, 57], to: [1, -3825, -4516], name: 'x'.repeat(200), side: 'A', speed: 7, flights: [2, 'six', 7], hearth: { at: [0, 1, 2], name: 'Inn', ready: -5 } }
  expect(planAskFrom(asked)).toEqual({ from: [0, -9459, 43, 57], to: [1, -3825, -4516], name: 'x'.repeat(80), side: 'A', speed: 7, flights: [2, 7], hearth: { at: [0, 1, 2], name: 'Inn', ready: 0 } })
  expect(planAskFrom({ ...asked, side: 'X' })).toBeNull()
  expect(planAskFrom({ ...asked, from: [0, 'a', 2] })).toBeNull()
  expect(planAskFrom({ ...asked, speed: 0 })).toBeNull()
})

test('with the clock of the server the ship is waited for as long as it takes, and a ride on it moves that', () => {
  const at = 1795629502, half = plan(ask(MENETHIL, THERAMORE), travel, walk)!
  for (const later of [0, 100, 200, 300]) {
    const legs = plan(ask(MENETHIL, THERAMORE, { clock: { at: at + later, rides: {} } }), travel, walk)!
    expect(modes(legs)).toBe('walk boat walk')
    expect(legs[1]!.wait).toBeCloseTo(nextCall(292, 0, at + later + legs[0]!.seconds)!.leaves, 3)
    // The ride itself is as long as ever.
    expect(legs[1]!.seconds - legs[1]!.wait!).toBeCloseTo(half[1]!.seconds - half[1]!.wait!, 3)
  }
  const one = plan(ask(MENETHIL, THERAMORE, { clock: { at, rides: {} } }), travel, walk)![1]!.wait!
  const other = plan(ask(MENETHIL, THERAMORE, { clock: { at, rides: { 292: { off: -3, at } } } }), travel, walk)![1]!.wait!
  expect((one - other + 329.31492) % 329.31492).toBeCloseTo(3, 3)
  // Asked by the window, it is checked.
  expect(planAskFrom({ ...ask(MENETHIL, THERAMORE), clock: { at, rides: { 292: { off: 1, at }, 5: {} } } })!.clock).toEqual({ at, rides: { 292: { off: 1, at } } })
  expect(planAskFrom({ ...ask(MENETHIL, THERAMORE), clock: { at: 'now' } })!.clock).toBeUndefined()
})
