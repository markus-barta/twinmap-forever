import type { Continent } from './maps'
import { legsOn } from './journey'
import { journeyOf, plan, type PlanAsk, type Walk, type Where } from './plan'
import type { Travel } from './services'
import { LINES } from './transit'
import { expect, test } from 'vitest'
import { unitsOfWorld, YARDS_PER_UNIT } from './geo'
import { holdOnTaxi, keepShown, linesOfPlan, planStale, type LegLine } from './single-route'

// Units: yards / YARDS_PER_UNIT. A trip from north of Auberdine: walk to Auberdine, fly to Nijel's Point, walk south.
const u = (yards: number): number => yards / YARDS_PER_UNIT
const line = (pts: [number, number][], mode = 'walk'): LegLine => ({ mode, points: pts.map(([x, y]) => ({ continent: 1, at: { x: u(x), y: u(y) } })) })
const walkToAuberdine = line([[0, 0], [0, 1500]])
const flyToNijels = line([[0, 1500], [200, 4000], [300, 6500]], 'flight')
const walkOn = line([[300, 6500], [900, 9000]])
const trip = [walkToAuberdine, flyToNijels, walkOn]
const at = (x: number, y: number) => ({ continent: 1 as const, units: { x: u(x), y: u(y) } })

test('landed at Nijel\'s Point: the plan from before the flight is stale', () => {
  expect(planStale(trip, at(300, 6500), 40)).toBe(true)
})

test('still walking to Auberdine: the plan is current', () => {
  expect(planStale(trip, at(10, 700), 40)).toBe(false)
})

test('on the flight: the journey stays, with or without the taxi flag', () => {
  expect(planStale(trip, at(200, 4000), 40)).toBe(false)
  expect(planStale(trip, at(900, 4200), 40, true)).toBe(false)
})

test('a boat crossing continents is judged on each point own continent', () => {
  const boat: LegLine = { mode: 'boat', points: [{ continent: 1, at: { x: u(0), y: u(0) } }, { continent: 0, at: { x: u(2000), y: u(2000) } }, { continent: 0, at: { x: u(5000), y: u(5000) } }] }
  const legs: LegLine[] = [line([[0, -800], [0, 0]]), boat, { mode: 'walk', points: [{ continent: 0, at: { x: u(5000), y: u(5000) } }, { continent: 0, at: { x: u(5000), y: u(6000) } }] } as LegLine]
  expect(planStale(legs, { continent: 0, units: { x: u(2000), y: u(2000) } }, 40)).toBe(false)
  expect(planStale(legs, { continent: 0, units: { x: u(5000), y: u(5500) } }, 40)).toBe(true)
})

test('clearly off every leg: stale', () => {
  expect(planStale(trip, at(1500, 700), 40)).toBe(true)
})

test('a plan all on foot from here is current, and one left behind is stale', () => {
  const walk = [line([[300, 6500], [900, 9000]])]
  expect(planStale(walk, at(320, 6600), 40)).toBe(false)
  expect(planStale(walk, at(300, 6000), 40)).toBe(true)
})

test('legs without lines are not judged', () => {
  expect(planStale([null], at(0, 0), 40)).toBe(false)
})

test('the old plan stays only while the character is on it and the new way saves little', () => {
  expect(keepShown(true, false, true, 600, 590, 30, 0.1)).toBe(true)
  expect(keepShown(true, true, true, 600, 590, 30, 0.1)).toBe(false)
  expect(keepShown(true, false, true, 840, 240, 30, 0.1)).toBe(false)
  expect(keepShown(false, false, true, 600, 590, 30, 0.1)).toBe(false)
})

// Regression tests: rides first, crossings without a recorded way, and taxis.
const cross = (mode: string, a: [Continent, number, number], b: [Continent, number, number]): LegLine => ({
  mode,
  points: [
    { continent: a[0], at: { x: u(a[1]), y: u(a[2]) } },
    { continent: b[0], at: { x: u(b[1]), y: u(b[2]) } },
  ],
})
const onContinent = (continent: Continent, x: number, y: number) => ({ continent, units: { x: u(x), y: u(y) } })

test.each(['flight', 'boat', 'zeppelin', 'teleport', 'portal'])('a plan that starts with %s is current at departure and stale at arrival', (mode) => {
  const first = line([[0, 0], [1000, 0]], mode)
  const after = line([[1000, 0], [1000, 800]])
  expect(planStale([first, after], at(0, 0), 40)).toBe(false)
  expect(planStale([first, after], at(10, 10), 40)).toBe(false)
  expect(planStale([first, after], at(1000, 0), 40)).toBe(true)
  expect(planStale([first, after], at(1000, 400), 40)).toBe(true)
  expect(planStale([first], at(1000, 0), 40)).toBe(true)
  expect(planStale([first, after], at(1000, 0), 40, true)).toBe(false)
  if (mode === 'teleport' || mode === 'portal') expect(planStale([first, after], at(500, 0), 40)).toBe(true)
  else expect(planStale([first, after], at(500, 0), 40)).toBe(false)
})

test.each([5, 20, 39, 40, 60, 80])('a short ride of %i yards: fresh at its start, stale at its end', (length) => {
  for (const mode of ['flight', 'boat', 'zeppelin', 'teleport', 'portal']) {
    const legs = [line([[0, 0], [length, 0]], mode), line([[length, 0], [length, 300]])]
    expect(planStale(legs, at(0, 0), 40, false, at(0, 0)), mode).toBe(false)
    expect(planStale(legs, at(-5, 0), 40, false, at(0, 0)), mode).toBe(false)
    expect(planStale(legs, at(length, 0), 40, false, at(0, 0)), mode).toBe(true)
  }
})

test('chained rides from the start: each landing makes the plan stale, and the next ride under way keeps it', () => {
  const legs = [
    line([[0, 0], [1000, 0]], 'flight'),
    line([[1000, 0], [1000, 1000]], 'boat'),
    line([[1000, 1000], [2000, 1000]], 'zeppelin'),
    line([[2000, 1000], [2000, 2000]]),
  ]
  expect(planStale(legs, at(0, 0), 40)).toBe(false)
  expect(planStale(legs, at(500, 0), 40)).toBe(false)
  expect(planStale(legs, at(1000, 0), 40)).toBe(true)
  expect(planStale(legs, at(1000, 500), 40)).toBe(false)
  expect(planStale(legs, at(1000, 1000), 40)).toBe(true)
  expect(planStale(legs, at(1500, 1000), 40)).toBe(false)
  expect(planStale(legs, at(2000, 1000), 40)).toBe(true)
  expect(planStale(legs, at(2000, 1500), 40)).toBe(true)
})

test('a fresh plan stays where it was made when a later walk passes near the start', () => {
  const back = line([[1000, 0], [10, 0], [10, -800]])
  const legs = [line([[0, 0], [500, 300], [1000, 0]], 'flight'), back]
  expect(planStale(legs, at(0, 0), 40)).toBe(false)
  expect(planStale(legs, at(0, -20), 40)).toBe(false)
  expect(planStale(legs, at(500, 300), 40)).toBe(false)
  expect(planStale(legs, at(1000, 0), 40)).toBe(true)
  expect(planStale(legs, at(10, -400), 40)).toBe(true)
  const portal = [line([[0, 0], [1000, 0]], 'portal'), back]
  expect(planStale(portal, at(0, 0), 40, false, at(0, 0))).toBe(false)
  expect(planStale(portal, at(0, -20), 40, false, at(0, 0))).toBe(false)
  const walking = [line([[0, 0], [500, 300]]), line([[500, 300], [1000, 300]], 'flight'), back]
  expect(planStale(walking, at(0, 0), 40)).toBe(false)
})

test.each(['boat', 'zeppelin'])('a %s across continents without a recorded way keeps the plan mid-crossing and ends at its dock', (mode) => {
  const ride = cross(mode, [1, 0, 0], [0, 5000, 5000])
  const after = cross('walk', [0, 5000, 5000], [0, 5000, 6000])
  const before = cross('walk', [1, 0, -800], [1, 0, 0])
  for (const legs of [[ride, after], [before, ride, after], [ride], [before, ride]]) {
    expect(planStale(legs, onContinent(1, 0, 0), 40)).toBe(false)
    expect(planStale(legs, onContinent(1, 900, 700), 40)).toBe(false)
    expect(planStale(legs, onContinent(0, 2500, 2500), 40)).toBe(false)
    expect(planStale(legs, onContinent(0, 5000, 5000), 40)).toBe(true)
    expect(planStale(legs, onContinent(2991, 2500, 2500), 40)).toBe(true)
  }
  expect(planStale([ride, after], onContinent(0, 5000, 5500), 40)).toBe(true)
})

test('hearthstone and portal after a walk count only at their two ends', () => {
  for (const mode of ['teleport', 'portal', 'passage']) {
    const legs = [line([[0, -300], [0, 0]]), line([[0, 0], [1000, 0]], mode), line([[1000, 0], [1000, 800]])]
    expect(planStale(legs, at(0, -100), 40)).toBe(false)
    expect(planStale(legs, at(500, 0), 40)).toBe(true)
    expect(planStale(legs, at(1000, 0), 40)).toBe(true)
  }
})

// Travel data as the game's tables give it, without the ways of the ships and zeppelins, which are then left out.
const noVessels: Travel = { doors: [], nodes: [], routes: [] }
const straightWalk: Walk = (a, b) => ({ yards: Math.hypot(a[1] - b[1], a[2] - b[2]), points: [a, b] })

test.each([292, 302, 285, 11398, 11457])('planner: crossing %i without vessel data stays until the arrival dock', (path) => {
  const vessel = LINES.find((l) => l.path === path)!
  const [a, b] = [vessel.stops[0]!.at, vessel.stops[1]!.at]
  const asked: PlanAsk = { from: a, to: b, name: 'there', side: vessel.side === 'H' ? 'H' : 'A', speed: 7, flights: [] }
  for (const vessels of [undefined, [], [{ kind: vessel.kind === 'ship' ? 'ship' as const : 'zeppelin' as const, path, side: 'AH', way: [], stops: [{ continent: a[0] as Continent, ...unitsOfWorld(a[1], a[2]), name: 'dock' }] }]]) {
    const legs = plan(asked, { ...noVessels, ...(vessels ? { vessels } : {}) }, straightWalk)!
    expect(legs).not.toBeNull()
    const lines = linesOfPlan(legs)
    expect(['boat', 'zeppelin']).toContain(lines[0]!.mode)
    const from = lines[0]!.from!, to = lines[0]!.to!
    expect(from.continent).not.toBe(to.continent)
    expect(planStale(lines, { continent: from.continent, units: from.at }, 40)).toBe(false)
    expect(planStale(lines, { continent: to.continent, units: { x: to.at.x + u(700), y: to.at.y + u(700) } }, 40)).toBe(false)
    expect(planStale(lines, { continent: to.continent, units: to.at }, 40)).toBe(true)
  }
})

test('planner: a ship is judged by its docks, not by the ends of the whole round it draws', () => {
  const vessel = LINES.find((l) => l.path === 292)!
  for (const [i, j] of [[0, 1], [1, 0]] as const) {
    const a = vessel.stops[i]!.at, b = vessel.stops[j]!.at
    const au = unitsOfWorld(a[1], a[2]), bu = unitsOfWorld(b[1], b[2])
    const ac = a[0] as Continent, bc = b[0] as Continent
    const ship: NonNullable<Travel['vessels']>[number] = {
      kind: 'ship', path: 292, side: 'A',
      stops: [{ continent: ac, ...au, name: 'a' }, { continent: bc, ...bu, name: 'b' }],
      // The drawn round starts far out on the arrival continent and ends far out on the departure continent.
      way: [
        { continent: bc, points: [[bu.x, bu.y + u(2000)], [bu.x, bu.y]] },
        { continent: ac, points: [[au.x, au.y], [au.x, au.y + u(3000)]] },
      ],
    }
    const goal: Where = [b[0], b[1], b[2] - 2000]
    const legs = plan({ from: a, to: goal, name: 'there', side: 'A', speed: 7, flights: [] }, { ...noVessels, vessels: [ship] }, straightWalk)!
    expect(legs[0]!.mode).toBe('boat')
    const lines = linesOfPlan(legs)
    expect(lines.map((l) => l.mode)).toEqual(legsOn(journeyOf(legs, { m: 1, x: 0, y: 0, name: 'there' }), [])!.map((l) => l.mode))
    expect(lines[0]!.unknownWay).toBe(false)
    expect(planStale(lines, { continent: ac, units: au }, 40, false, { continent: ac, units: au })).toBe(false)
    expect(planStale(lines, { continent: bc, units: bu }, 40, false, { continent: ac, units: au })).toBe(true)
    expect(planStale(lines, { continent: bc, units: { x: bu.x, y: bu.y + u(1000) } }, 40, false, { continent: ac, units: au })).toBe(false)
  }
})

test('planner: waiting at the Orgrimmar zeppelin tower is not stale, though its recorded way misses the tower', () => {
  const vessel = LINES.find((l) => l.path === 285)!
  const a = vessel.stops[1]!.at, b = vessel.stops[0]!.at
  const au = unitsOfWorld(a[1], a[2]), bu = unitsOfWorld(b[1], b[2])
  const zeppelin: NonNullable<Travel['vessels']>[number] = {
    kind: 'zeppelin', path: 285, side: 'H',
    stops: [{ continent: 1, ...au, name: 'Orgrimmar' }, { continent: 0, ...bu, name: "Grom'gol" }],
    way: [
      { continent: 1, points: [[au.x + u(50), au.y], [au.x + u(1000), au.y]] },
      { continent: 0, points: [[bu.x, bu.y], [bu.x + u(1000), bu.y]] },
    ],
  }
  const legs = plan({ from: a, to: b, name: 'there', side: 'H', speed: 7, flights: [] }, { ...noVessels, vessels: [zeppelin] }, straightWalk)!
  expect(legs[0]!.mode).toBe('zeppelin')
  expect(planStale(linesOfPlan(legs), { continent: 1, units: au }, 40)).toBe(false)
  expect(planStale(linesOfPlan(legs), { continent: 0, units: bu }, 40)).toBe(true)
})

test('a taxi holds the plan shown for the same goal, and nothing else', () => {
  expect(holdOnTaxi(true, true, true)).toBe(true)
  expect(holdOnTaxi(true, true, false, true)).toBe(true)
  expect(holdOnTaxi(true, true, false, false)).toBe(false)
  expect(holdOnTaxi(true, false, true)).toBe(false)
  expect(holdOnTaxi(false, false, true)).toBe(false)
  expect(holdOnTaxi(false, true, true)).toBe(false)
})
