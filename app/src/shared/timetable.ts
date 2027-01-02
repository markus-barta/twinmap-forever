// When the ships and zeppelins call at their docks. The game tells no addon where they are, but each goes round without
// end on the server's clock, so where it is follows from the hour alone: the milliseconds of that clock, which start over
// every 2^32, by the length of its round. The rounds are those of Azeroth Tripview 1.16.3 by Cloverdev (GPL-3.0), as
// Data/TransportTimes.lua of One for All has them: see THIRD-PARTY-LICENSES. Five rides Shortest Path Forever had timed
// fell within 2.1 seconds of it (design/ships/clock.py). LINES (transit.ts) has rounds too, for how long a ride lasts, but
// not fine enough for this: a clock counts thousands of rounds, and each adds the same error.
//
// A ride of the character's own puts a ship right (rides, below): how far off the clock was is kept, and used from then on.
import { YARDS_PER_UNIT, type Point } from './geo'
import { elapsed } from './runs'
import type { Travel } from './services'

/** Of the game's way of a vessel (VESSELS, whose stops are in the same order): seconds of a round, when in it each stop is reached and left, and how many seconds off it may be. */
interface Round { period: number; off: number; stops: [arrives: number, leaves: number][] }
export const ROUNDS: Record<number, Round> = {
  292: { period: 329.31492, off: 4, stops: [[54.307, 114.307], [217.99, 277.99]] },
  11167: { period: 486.20714, off: 4, stops: [[43.526, 103.526], [245.665, 305.665], [390.266, 450.266]] },
  11616: { period: 246.63489, off: 4, stops: [[34.394, 94.394], [161.662, 221.662]] },
  241: { period: 350.82235, off: 4, stops: [[66.858, 126.858], [233.731, 293.731]] },
  11391: { period: 271.0363, off: 25, stops: [[37.91, 97.91], [174.382, 234.382]] },
  293: { period: 316.10283, off: 4, stops: [[42.033, 102.033], [206.286, 266.286]] },
  303: { period: 317.0442, off: 10, stops: [[287.04, 30], [90.108, 150.108]] },
  302: { period: 356.2872, off: 10, stops: [[49.775, 109.775], [240.694, 300.694]] },
  285: { period: 303.4662, off: 10, stops: [[38.559, 98.559], [203.577, 263.577]] },
  301: { period: 335.2972, off: 10, stops: [[53.877, 113.877], [233.155, 293.155]] },
  11398: { period: 358.8131, off: 25, stops: [[85.155, 145.155], [252.768, 312.768]] },
  11457: { period: 346.7597, off: 25, stops: [[78.518, 138.518], [241.91, 271.91]] },
}
const STARTS_OVER = 2 ** 32 / 1000
const mod = (a: number, n: number): number => ((a % n) + n) % n

/** What a ride said of a vessel: how many seconds after the clock's time it left, and when (seconds of the server). By the number of its way. */
export type Rides = Record<number, { off: number; at: number }>
// ponytail: a day, as nobody has seen yet whether a restart of the servers moves a ship; longer once that is measured.
const HOLDS = 24 * 3600

/** The next call of a vessel at one of its stops, in seconds from now: at the dock when it is already there (arrives 0). sure: a ride said so lately. */
export interface Call { docked: boolean; arrives: number; leaves: number; sure: boolean }
/** at: the second of the server. */
export function nextCall(path: number, stop: number, at: number, rides: Rides = {}): Call | null {
  const round = ROUNDS[path], times = round?.stops[stop]
  if (!round || !times) return null
  const ride = rides[path], sure = !!ride && at - ride.at < HOLDS
  const now = at - (sure ? ride.off : 0), phase = mod(now - Math.floor(now / STARTS_OVER) * STARTS_OVER, round.period)
  const stays = mod(times[1] - times[0], round.period), since = mod(phase - times[0], round.period)
  if (since < stays) return { docked: true, arrives: 0, leaves: stays - since, sure }
  const arrives = round.period - since
  return { docked: false, arrives, leaves: arrives + stays, sure }
}

/** Seconds to a call as they are shown: "~2:12", without the ~ once a ride said so. */
export const timeText = (seconds: number, sure: boolean): string => (sure ? '' : '~') + elapsed(seconds * 1000)

// How a vessel gathers way: 1 yard a second faster each second, up to 30. Within a second of the way of every one of them in
// its first 600 yards (design/ships/leaving.py).
const FULL = 30
const goneFor = (yards: number): number => (yards < (FULL * FULL) / 2 ? Math.sqrt(2 * yards) : FULL / 2 + yards / FULL)
const FROM = 60, TO = 600 // the yards of a way a ride is told by: clear of the dock, and before it may slow down again
const NEAR = 40 // yards off the way
const AGREE = 3 // seconds between the first and the last departure one ride tells
const SAMPLES = 15, WAY = 300 // readings, and yards from the first to the last, before it is believed: nobody else goes ever faster along it
const GAP = 5 // seconds without one after which it is another ride

interface Leg { path: number; stop: number; continent: number; points: Point[] }
/** The first yards of every vessel's way out of every stop. */
function legsOf(vessels: NonNullable<Travel['vessels']>): Leg[] {
  return vessels.flatMap((vessel) =>
    ROUNDS[vessel.path] ? vessel.stops.flatMap((stop, i): Leg[] => {
      if (stop.continent === null) return []
      // The run that leaves the stop: the stop is one of its points, and not its last.
      for (const run of vessel.way) {
        if (run.continent !== stop.continent) continue
        const from = run.points.findIndex(([x, y], k) => k < run.points.length - 1 && Math.hypot(x - stop.x, y - stop.y) * YARDS_PER_UNIT < 1)
        if (from >= 0) return [{ path: vessel.path, stop: i, continent: run.continent, points: run.points.slice(from).map(([x, y]) => ({ x, y })) }]
      }
      return []
    }) : [])
}

/** How many yards along a way a place is, or null when it is not on it. */
function along(points: Point[], p: Point): number | null {
  let gone = 0, best: number | null = null, least = NEAR
  for (let i = 1; i < points.length && gone < TO; i++) {
    const a = points[i - 1]!, b = points[i]!, dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy)
    const t = long ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (long * long))) : 0
    const off = Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) * YARDS_PER_UNIT
    if (off < least) (least = off), (best = gone + t * long * YARDS_PER_UNIT)
    gone += long * YARDS_PER_UNIT
  }
  return best
}

export interface Ride { path: number; stop: number; off: number; at: number }
/**
 * Tells the ship the character left a dock on. feed: where it is, at a second of the server; the answer comes once a ride,
 * when it is clear which one it is: how far along its way a ship is says when it left, and only aboard it do the readings
 * go on saying the same moment.
 */
export function rideWatch(vessels: NonNullable<Travel['vessels']>): (continent: number, p: Point, at: number) => Ride | null {
  const legs = legsOf(vessels), seen = new Map<Leg, { yards: number; left: number; at: number }[]>()
  let told = -Infinity, last: Point | null = null
  return (continent, p, at) => {
    // The game tells the same place again to one that stands.
    if (last && last.x === p.x && last.y === p.y) return null
    last = p
    for (const leg of legs) {
      const yards = leg.continent === continent ? along(leg.points, p) : null
      let list = seen.get(leg) ?? []
      if (list.length && (at - list.at(-1)!.at > GAP || at < list.at(-1)!.at)) list = []
      if (yards !== null && yards >= FROM && yards <= TO) list.push({ yards, left: at - goneFor(yards), at })
      seen.set(leg, list)
    }
    if (at - told < 60) return null
    const fits = [...seen].filter(([, list]) => {
      const left = list.map((s) => s.left)
      return list.length >= SAMPLES && list.at(-1)!.yards - list[0]!.yards >= WAY && Math.max(...left) - Math.min(...left) <= AGREE
    })
    // Two that leave one dock along the same water: not told until they part.
    if (fits.length !== 1) return null
    const [leg, list] = fits[0]!, left = list.map((s) => s.left).sort((a, b) => a - b)[list.length >> 1]!
    told = at
    // Against the clock alone: how long before or after its nearest time.
    const next = nextCall(leg.path, leg.stop, left)!.leaves, period = ROUNDS[leg.path]!.period
    return { path: leg.path, stop: leg.stop, off: Math.round((next > period / 2 ? period - next : -next) * 10) / 10, at: Math.round(at) }
  }
}

/** The rides kept by an earlier run, checked. */
export function ridesFrom(kept: unknown): Rides {
  const out: Rides = {}
  if (typeof kept !== 'object' || !kept) return out
  for (const [path, ride] of Object.entries(kept)) {
    const { off, at } = (ride ?? {}) as { off?: unknown; at?: unknown }, round = ROUNDS[Number(path)]
    if (round && typeof off === 'number' && Math.abs(off) <= round.period && typeof at === 'number' && Number.isFinite(at)) out[Number(path)] = { off, at }
  }
  return out
}
