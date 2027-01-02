// The journey Twinmap plans for a player without Shortest Path Forever in the game (M24): from the character to a
// point, on foot, on the flights it knows, by ship and zeppelin, on the Deeprun Tram and the lifts, through the portals,
// and with the hearthstone from where it stands. As Routing/Planner.lua of Shortest Path Forever 1.48.1 plans it,
// adapted, Copyright (c) cjber, GPL-3.0-or-later (see THIRD-PARTY-LICENSES): the same places, ways and costs
// (design/route-planner.md, section 2), searched over the place and how it was reached (no walk after a walk, the
// boarding of a flight paid once for a row of flights). Unlike it: the wait for a ship is the one of its timetable
// (timetable.ts) at the moment the journey gets to the dock, and half its period where that is not known, as it always is
// for the tram and the lifts; no flight from a flight master the character
// has not learned yet; a walk is measured on the grid only when the best journey so far takes it, the straight line
// standing for it until then, where Shortest Path bakes the walks between its places.
import { unitsOfWorld, worldOfUnits } from './geo'
import { t } from './i18n'
import { legWords, span, type Journey } from './journey'
import { drawn } from './maps'
import type { Pin } from './send'
import type { Travel, VesselStop } from './services'
import { nextCall, ridesFrom, type Rides } from './timetable'
import { LANDMASSES, LINES, PORTALS } from './transit'

/** A place in yards of the world: the game's map (0 and 1 the continents, 2991 Zephras Isle), x north, y west, how high when known. */
export type Where = [map: number, x: number, y: number, z?: number]

export interface PlanAsk {
  from: Where
  to: Where
  /** What the player calls the place it goes to: the last walk leads there. */
  name: string
  side: 'A' | 'H'
  /** Yards a second on foot: the character's speed. */
  speed: number
  /** The game's numbers of the flight nodes the character knows; every node of its side when not told (as Shortest Path). */
  flights?: number[]
  /** It has the ability of the faster flights (1225490). */
  fast?: boolean
  /** Where the hearthstone takes it, and in how many seconds the stone is ready (0 when it is). Missing without a stone. */
  hearth?: { at: Where; name: string; ready: number }
  /** The second of the server it is planned at, and what rides said of the ships: for when they leave. Missing when the game has not told its clock. */
  clock?: { at: number; rides: Rides }
}

/** A journey asked of the thread of the walks: what is asked, and the travel.json of the map shown. */
export interface PlanWork { ask: PlanAsk; travel: string }

/** The way on foot between two places of one map, measured on the grid: null where it has none within reach (yards as the grid prices them). */
export type Walk = (from: Where, to: Where, reach: number) => { yards: number; points: Where[] } | null

/**
 * A leg as Shortest Path's Journey() tells it. mode: in its words ("walk", "flight", "boat", "zeppelin", "tram", "lift",
 * "portal", "passage", "teleport"). seconds: with the wait, of which `wait` waiting for a ship, the tram or a lift (half
 * its period when its timetable is not known). name: the place it leads to. way: the points to draw, a walk's turns, a flight's way.
 */
export interface PlanLeg { mode: string; seconds: number; wait?: number; from: Where; to: Where; name: string; way: Where[] }

// Shortest Path's constants (Routing/Planner.lua): talking to the flight master, once for a row of flights; a loading
// screen; the cast of the hearthstone, used only when it saves this much.
const BOARDING = 3
const LOADING = 5
const HEARTH_CAST = 10
const HEARTH_SAVING = 20
// Yards a second of a flight: the 288 flights InFlight timed (in Shortest Path's Data/Taxi.lua) against the length of
// their ways in the game's tables, p10 to p90 29.0 to 30.0 (design/route-planner/f4/make-travel.ts). The ability: 1.2 times.
const FLIGHT_SPEED = 29.6
const FAST = 1.2
// ponytail: walks are measured again for each plan; keep those between fixed places across plans if replanning is slow.
const MEASURES = 40 // walks measured at most for one plan; the others keep the straight line
// How far a walk is looked for, past the straight line: a search that finds nothing goes on to its reach, and a place
// on foot no way reaches (the top of a lift from its foot) is asked for often.
const reachOf = (straight: number): number => 3 * straight + 400

interface Place { at: Where; name: string }
/** calls: the way and the stop of a ship, whose wait is that of the moment one gets there; seconds is then the ride alone. */
interface Edge { to: number; mode: string; seconds: number; wait?: number; way?: Where[]; calls?: [path: number, stop: number] }
type Step = { from: number; to: number; edge: Edge }

const BASE = 0, FLOWN = 1, WALKED = 2
const flat = (a: Where, b: Where): number => Math.hypot(a[1] - b[1], a[2] - b[2])
const land = (w: Where): number => LANDMASSES.findIndex(([map, x0, x1, y0, y1]) => w[0] === map && w[1] >= x0 && w[1] <= x1 && w[2] >= y0 && w[2] <= y1)
const yards = (points: Where[]): number => points.reduce((sum, p, i) => sum + (i ? flat(points[i - 1]!, p) : 0), 0)
const where = (map: number, p: { x: number; y: number }): Where => [map, ...worldOfUnits(p)]

/** The journey from ask.from to ask.to, or null where none leads there. */
export function plan(ask: PlanAsk, travel: Travel, walk: Walk): PlanLeg[] | null {
  const places: Place[] = [{ at: ask.from, name: '' }, { at: ask.to, name: ask.name }]
  const edges: Edge[][] = [[], []]
  const add = (at: Where, name: string): number => (edges.push([]), places.push({ at, name }) - 1)

  // Flights between the nodes of its side it knows.
  const known = ask.flights && new Set(ask.flights)
  const node = new Map<number, number>()
  travel.nodes.forEach((n, i) => {
    if (n.side.includes(ask.side) && (!known || known.has(n.id))) node.set(i, add(where(n.continent, n), n.name))
  })
  for (const f of travel.flights ?? []) {
    const a = node.get(f.from), b = node.get(f.to)
    if (a === undefined || b === undefined) continue
    const way = f.points.map((p) => where(places[a]!.at[0], { x: p[0], y: p[1] }))
    edges[a]!.push({ to: b, mode: 'flight', seconds: yards(way) / FLIGHT_SPEED / (ask.fast ? FAST : 1), way })
  }
  // Ships, zeppelins, the tram and the lifts: from each stop to each one after it, waiting for the ship that calls next,
  // or half the period.
  for (const line of LINES) {
    if (line.side && line.side !== ask.side) continue
    const vessel = travel.vessels?.find((v) => v.path === line.path)
    const nameOf = (at: Where): string => {
      const off = (s: VesselStop): number => (s.continent !== null && at[0] === s.continent ? flat(at, where(s.continent, s)) : Infinity)
      return vessel?.stops.reduce((a, b) => (off(b) < off(a) ? b : a)).name ?? ''
    }
    const stops = line.stops.map((s) => add(s.at, s.name ?? nameOf(s.at)))
    // ponytail: a ship's whole way is drawn, past a third stop too (Menethil, Southshore, Auberdine); cut it between its two docks if that shows.
    const recorded = vessel?.way.flatMap((run) => run.points.map(([x, y]) => where(run.continent, { x, y })))
    const way = recorded && recorded.length > 0 ? recorded : undefined
    line.stops.forEach((s, i) =>
      line.stops.forEach((o, j) => {
        if (i === j || flat(s.at, o.at) + Math.abs(s.at[3] - o.at[3]) < 1) return
        const timed = ask.clock && nextCall(line.path, i, ask.clock.at) !== null, wait = timed ? 0 : line.period / 2000, ride = ((((o.arrive - s.depart) % line.period) + line.period) % line.period) / 1000
        edges[stops[i]!]!.push({ to: stops[j]!, mode: line.kind === 'ship' ? 'boat' : line.kind, seconds: wait + ride, wait, ...(way && { way }), ...(timed && { calls: [line.path, i] as [number, number] }) })
      }),
    )
  }
  for (const p of PORTALS) {
    if (p.side && p.side !== ask.side) continue
    const a = add(p.from, p.name), b = add(p.to, p.name)
    edges[a]!.push({ to: b, mode: p.kind, seconds: LOADING })
  }
  const hearth = ask.hearth && add(ask.hearth.at, ask.hearth.name)
  if (hearth) edges[0]!.push({ to: hearth, mode: 'teleport', seconds: HEARTH_CAST + LOADING + ask.hearth!.ready })

  // The walks: measured once the best journey takes them, the straight line until then. Off the worlds the app draws (the
  // tram's tunnel) the grid has nothing: the straight line is the walk.
  const lands = places.map((p) => land(p.at))
  // By both ends: two places may be the same spot.
  const measured = new Map<string, { yards: number; points: Where[] } | null>()
  const pair = (i: number, j: number): string => `${places[i]!.at.join()}>${places[j]!.at.join()}`
  const N = places.length
  const walkOf = (i: number, j: number): { yards: number; estimated: boolean } | null => {
    const a = places[i]!.at, b = places[j]!.at
    if (a[0] !== b[0] || lands[i] !== lands[j] || j === 0) return null
    if (drawn(a[0]) === null) return { yards: flat(a, b), estimated: false }
    const m = measured.get(pair(i, j))
    return m === undefined ? { yards: flat(a, b), estimated: true } : m && { yards: m.yards, estimated: false }
  }

  // Dijkstra over the place and how it was reached.
  const search = (withHearth: boolean): { steps: Step[]; seconds: number } | null => {
    const best = new Float64Array(N * 3).fill(Infinity), came: (Step | null)[] = Array(N * 3).fill(null), done = new Uint8Array(N * 3)
    best[0] = 0
    for (;;) {
      let at = -1
      for (let k = 0; k < N * 3; k++) if (!done[k] && best[k]! < Infinity && (at < 0 || best[k]! < best[at]!)) at = k
      if (at < 0) return null
      done[at] = 1
      const here = Math.floor(at / 3), state = at % 3, t = best[at]!
      if (here === 1) {
        const steps: Step[] = []
        for (let k = at; came[k]; k = came[k]!.from) steps.unshift({ ...came[k]!, from: Math.floor(came[k]!.from / 3) })
        return { steps, seconds: t }
      }
      const reach = (to: number, next: number, edge: Edge, seconds: number): void => {
        const k = to * 3 + next
        if (t + seconds < best[k]!) (best[k] = t + seconds), (came[k] = { from: at, to, edge: { ...edge, seconds } })
      }
      for (const e of edges[here]!) {
        if (e.mode === 'teleport' && !withHearth) continue
        if (e.calls) {
          const wait = nextCall(...e.calls, ask.clock!.at + t, ask.clock!.rides)!.leaves
          reach(e.to, BASE, { ...e, wait }, wait + e.seconds)
          continue
        }
        reach(e.to, e.mode === 'flight' ? FLOWN : BASE, e, e.seconds + (e.mode === 'flight' && state !== FLOWN ? BOARDING : 0))
      }
      if (state === WALKED) continue
      for (let j = 1; j < N; j++) {
        const w = j === here ? null : walkOf(here, j)
        if (w) reach(j, WALKED, { to: j, mode: 'walk', seconds: 0 }, w.yards / ask.speed)
      }
    }
  }
  // The best journey, its walks measured until none is left to measure (or enough were).
  const settled = (withHearth: boolean): { steps: Step[]; seconds: number } | null => {
    for (;;) {
      const found = search(withHearth)
      const open = found?.steps.filter((s) => s.edge.mode === 'walk' && walkOf(s.from, s.to)!.estimated) ?? []
      if (!open.length || measured.size >= MEASURES) return found
      for (const s of open) measured.set(pair(s.from, s.to), walk(places[s.from]!.at, places[s.to]!.at, reachOf(flat(places[s.from]!.at, places[s.to]!.at))))
    }
  }
  let found = settled(true)
  if (found?.steps[0]?.edge.mode === 'teleport') {
    const without = settled(false)
    if (without && without.seconds - found.seconds < HEARTH_SAVING) found = without
  }
  if (!found) return null

  // The legs: a row of flights is one, a walk of no length none.
  const legs: PlanLeg[] = []
  for (const { from, to, edge } of found.steps) {
    const a = places[from]!.at, b = places[to]!.at, last = legs.at(-1)
    if (edge.mode === 'flight' && last?.mode === 'flight') {
      Object.assign(last, { seconds: last.seconds + edge.seconds, to: b, name: places[to]!.name, way: [...last.way, ...edge.way!] })
      continue
    }
    const way = edge.mode === 'walk' ? (measured.get(pair(from, to))?.points ?? [a, b]) : (edge.way ?? [a, b])
    if (edge.mode === 'walk' && edge.seconds * ask.speed < 1) continue
    legs.push({ mode: edge.mode, seconds: edge.seconds, ...(edge.wait && { wait: edge.wait }), from: a, to: b, name: places[to]!.name, way })
  }
  return legs
}

/** What the row of a leg says: of a lift whether it goes up, which only the planner knows; of the others legWords. */
export function legText(legs: PlanLeg[], i: number): string {
  const leg = legs[i]!
  if (leg.mode !== 'lift') return legWords(leg.mode, legs[i + 1]?.mode, leg.name, leg.wait ?? 0)
  return t((leg.to[3] ?? 0) > (leg.from[3] ?? 0) ? 'app.journey.liftUp' : 'app.journey.liftDown', { wait: span(Math.round(leg.wait ?? 0)) })
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const whereFrom = (v: unknown): Where | null =>
  Array.isArray(v) && (v.length === 3 || v.length === 4) && v.every(isNumber) && Number.isInteger(v[0]) && v[0] >= 0 ? (v.slice() as Where) : null

/** What the window asked for a journey, checked. */
export function planAskFrom(asked: unknown): PlanAsk | null {
  if (typeof asked !== 'object' || !asked) return null
  const { from, to, name, side, speed, flights, fast, hearth, clock } = asked as Record<string, unknown>
  const a = whereFrom(from), b = whereFrom(to)
  if (!a || !b || (side !== 'A' && side !== 'H') || !isNumber(speed) || speed <= 0 || speed > 100) return null
  const h = typeof hearth === 'object' && hearth ? (hearth as Record<string, unknown>) : null
  const home = h && whereFrom(h.at)
  const c = typeof clock === 'object' && clock ? (clock as Record<string, unknown>) : null
  return {
    from: a,
    to: b,
    name: typeof name === 'string' ? name.slice(0, 80) : '',
    side,
    speed,
    ...(Array.isArray(flights) && { flights: flights.filter((n): n is number => Number.isInteger(n)).slice(0, 500) }),
    ...(fast === true && { fast }),
    ...(home && isNumber(h.ready) && { hearth: { at: home, name: typeof h.name === 'string' ? h.name.slice(0, 80) : '', ready: Math.max(0, h.ready) } }),
    ...(c && isNumber(c.at) && { clock: { at: c.at, rides: ridesFrom(c.rides) } }),
  }
}

/**
 * The journey planned, in the shape of the one Shortest Path guides (journey.ts), so that the map draws it and Now tells
 * it as that one. Each leg carries its points in map units; those off the worlds the app draws (the tram's tunnel) are left out.
 */
export function journeyOf(legs: PlanLeg[], goal: Pin): Journey {
  return {
    name: goal.name,
    owner: 'Twinmap',
    goal,
    left: Math.round(legs.reduce((sum, leg) => sum + leg.seconds, 0)),
    legs: legs.map((leg, i) => ({
      mode: leg.mode,
      text: legText(legs, i),
      seconds: Math.round(leg.seconds),
      way: leg.way.flatMap(([map, x, y, z]) => {
        const continent = drawn(map)
        return continent === null ? [] : [{ continent, at: unitsOfWorld(x, y), ...(z !== undefined && { z: Math.round(z) }) }]
      }),
    })),
  }
}
