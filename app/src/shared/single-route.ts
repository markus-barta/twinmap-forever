// When a journey Twinmap planned and shows is stale: the character has left it, and it is planned again.
import { unitsOfWorld, YARDS_PER_UNIT, type Point } from './geo'
import { drawn, type Continent } from './maps'
import type { PlanLeg, Where } from './plan'

export interface LegPlace {
  continent: Continent
  at: Point
}

export interface LegLine {
  mode: string
  /** Each point with its own continent: a boat or a zeppelin can cross from one to the other. */
  points: LegPlace[]
  /**
   * Where the leg really starts and ends. A ship or a zeppelin draws its whole round, which neither
   * starts nor ends where the character boards or lands. Null where that end is off the drawn maps.
   */
  from?: LegPlace | null
  to?: LegPlace | null
  /** The travel data did not give the way of this boat or zeppelin. */
  unknownWay?: boolean
}

type Here = { continent: Continent; units: Point }

const RIDES = new Set(['flight', 'boat', 'zeppelin'])
const VESSELS = new Set(['boat', 'zeppelin'])
/** The hearthstone, portals and passages: only where one goes in and where one comes out, nothing between. */
const INSTANT = new Set(['teleport', 'portal', 'passage'])
const isTransfer = (mode: string): boolean => RIDES.has(mode) || INSTANT.has(mode)

const hereOf = (me: Here): LegPlace => ({ continent: me.continent, at: me.units })
const distance = (a: LegPlace | null | undefined, b: LegPlace | null | undefined): number =>
  a && b && a.continent === b.continent ? Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) * YARDS_PER_UNIT : Infinity
const begin = (leg: LegLine): LegPlace | null => (leg.from !== undefined ? leg.from : (leg.points[0] ?? null))
const finish = (leg: LegLine): LegPlace | null => (leg.to !== undefined ? leg.to : (leg.points.at(-1) ?? null))

/** The planner's legs as lines to judge, leaving out the same legs as the map does (the tram's tunnel). */
export function linesOfPlan(legs: readonly PlanLeg[]): LegLine[] {
  const place = ([map, x, y]: Where): LegPlace | null => {
    const continent = drawn(map)
    return continent === null ? null : { continent, at: unitsOfWorld(x, y) }
  }
  return legs.flatMap((leg): LegLine[] => {
    const points = leg.way.flatMap((w) => {
      const p = place(w)
      return p ? [p] : []
    })
    if (points.length <= 1) return []
    if (leg.mode === 'walk') return [{ mode: leg.mode, points }]
    const from = place(leg.from), to = place(leg.to)
    const line: LegLine = { mode: leg.mode, points, from, to }
    if (VESSELS.has(leg.mode)) {
      // The fallback of plan.ts is the two docks alone; a way may also lack one of the two continents.
      const docksOnly = leg.way.length === 2 && leg.way.every((w, i) => {
        const end = i === 0 ? leg.from : leg.to
        return w[0] === end[0] && w[1] === end[1] && w[2] === end[2]
      })
      const lacks = (c: Continent | undefined): boolean => c !== undefined && points.filter((p) => p.continent === c).length < 2
      line.unknownWay = docksOnly || lacks(from?.continent) || lacks(to?.continent)
    }
    return [line]
  })
}

/** Yards from the character to a leg; Infinity when no part of the leg is on the character's continent. */
function yardsToLeg(leg: LegLine, me: Here): number {
  const here = hereOf(me)
  if (INSTANT.has(leg.mode)) return Math.min(distance(begin(leg), here), distance(finish(leg), here))
  const p = leg.points
  let best = Infinity
  for (const q of p) best = Math.min(best, distance(q, here))
  // The dock itself, which a vessel's recorded way can miss by more than a little.
  if (RIDES.has(leg.mode)) best = Math.min(best, distance(leg.from, here), distance(leg.to, here))
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!
    if (a.continent !== me.continent || b.continent !== me.continent) continue
    const dx = b.at.x - a.at.x, dy = b.at.y - a.at.y, length = dx * dx + dy * dy
    const t = length ? Math.max(0, Math.min(1, ((me.units.x - a.at.x) * dx + (me.units.y - a.at.y) * dy) / length)) : 0
    best = Math.min(best, Math.hypot(me.units.x - (a.at.x + dx * t), me.units.y - (a.at.y + dy * t)) * YARDS_PER_UNIT)
  }
  return best
}

/**
 * A boat or zeppelin between two continents whose way is not known: the character on either continent
 * may be on it, since nothing tells where it sails.
 */
function unknownCrossing(leg: LegLine, me: Here): boolean {
  if (!VESSELS.has(leg.mode)) return false
  const a = begin(leg), b = finish(leg)
  if (!a || !b || a.continent === b.continent) return false
  if (me.continent !== a.continent && me.continent !== b.continent) return false
  return leg.unknownWay ?? leg.points.length === 2
}

/**
 * Whether the journey shown no longer starts where the character is: the character is more than
 * `off` yards from every leg, or it is on a later walk and farther than `off` yards from the first leg,
 * so a leg before it is behind (a flight landed, a walk finished). A journey that starts with a ride,
 * the hearthstone or a portal is stale as well once the character has come out of it. On a flight, a boat or a zeppelin
 * the journey stays: the character is carried along that leg, and a plan from there would walk it
 * back to a flight master. `taxi` is the game's word that the character is on a flight master's flight.
 * `origin` is where the character stood when the journey was planned: there it is never stale.
 * A journey whose legs have no lines to compare is not judged.
 */
export function planStale(legs: (LegLine | null)[], me: Here | null, off: number, taxi = false, origin: Here | null = null): boolean {
  if (!me || taxi || legs.length === 0 || legs.some((leg) => leg === null)) return false
  const lines = legs as LegLine[]
  const here = hereOf(me)
  const away = lines.map((leg) => yardsToLeg(leg, me))
  const first = lines[0]!
  const start = origin ? hereOf(origin) : begin(first)
  const home = distance(start, here)
  if (origin && home < 0.01) return false

  const laterWalk = (i: number): boolean => lines.some((leg, j) => j > i && leg.mode === 'walk' && away[j]! <= off)
  const riding = (i: number): boolean => {
    const leg = lines[i]!
    if (!RIDES.has(leg.mode)) return false
    if (unknownCrossing(leg, me)) {
      const landed = distance(finish(leg), here) <= off && distance(finish(leg), here) < distance(begin(leg), here)
      return !landed
    }
    return away[i]! <= off
  }

  if (isTransfer(first.mode)) {
    // Each ride, portal or hearthstone in a row from the start: at its end the character has taken it.
    let chain = 0
    while (chain < lines.length && isTransfer(lines[chain]!.mode)) chain++
    for (let i = 0; i < chain; i++) {
      const end = finish(lines[i]!)
      const d = distance(end, here)
      if (d <= off && d < home && distance(start, end) >= 1) return true
    }
    // Waiting where the journey starts, even when a later walk comes back past it.
    if (home <= off) return false

    // Walked on after the rides.
    if (laterWalk(0)) return true
    if (riding(0)) return false
    for (let i = 1; i < lines.length; i++) {
      if (riding(i) && !laterWalk(i)) return false
    }
    return true
  }

  if (away[0]! <= off) return false
  // A crossing without a recorded way ends at its arrival dock.
  if (lines.some((leg, i) => i > 0 && unknownCrossing(leg, me) && !riding(i))) return true
  // On a later leg: still riding it, unless a walk after it is also under the character (landed or docked).
  const known = lines.findIndex((leg, i) => i > 0 && RIDES.has(leg.mode) && away[i]! <= off)
  if (known >= 0 && !laterWalk(known)) return false
  for (let i = 1; i < lines.length; i++) {
    if (unknownCrossing(lines[i]!, me) && riding(i) && !laterWalk(i)) return false
  }
  return true
}

/** While on a taxi, the journey shown for the same goal stays: a plan made in mid-air is not a good one to swap in. */
export function holdOnTaxi(hasPlan: boolean, sameGoal: boolean, taxi: boolean, askedOnTaxi = false): boolean {
  return hasPlan && sameGoal && (taxi || askedOnTaxi)
}

/**
 * Whether the journey shown stays when a new plan for the same goal comes: only while the character
 * is still on it, the way differs, and the new way saves less than `saves` seconds or `part` of the
 * time left. A stale journey is always replaced.
 */
export function keepShown(sameGoal: boolean, stale: boolean, modesDiffer: boolean, left: number, seconds: number, saves: number, part: number): boolean {
  if (!sameGoal || stale || !modesDiffer) return false
  return left - seconds < Math.min(saves, part * left)
}

/**
 * No plan, or a plan that could not be worked out, asked for `key`: what is shown is taken away when it leads to another
 * goal, or when the character has left it. With nothing shown, the game is still told once that there is no journey.
 */
export function dropShownOnFailure(shownKey: string | null, key: string, stale: boolean): boolean {
  return shownKey !== key || stale
}

/** The character has just landed from a flight master's flight: the journey is planned again from the ground, even if it stands still. */
export const landedFromTaxi = (wasTaxi: boolean, taxi: boolean): boolean => wasTaxi && !taxi
