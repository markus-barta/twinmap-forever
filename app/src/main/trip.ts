// The journey Twinmap plans (shared/plan.ts) on its way to the game, without Shortest Path Forever (M24-F7): the part
// `trip` of the news (signal.ts), read by Trip.lua, which draws it on the world map and the minimap and has the arrow
// follow it. design/route-planner.md, section 7, says why it is written so.
//
// { t, goal: [continent, x, y], legs: [{ m, c, p }] }: the second it was planned, the goal in whole yards of the world
// (x north, y west, as UnitPosition), and for each leg its mode (the words of Journey()), its continent and its points.
// The points are whole yards, the first as it is and the others as the step from the one before, each number zigzagged
// (the sign in the low bit) and written in letters of 5 bits, the sixth saying another letter follows: letters JSON
// leaves as they are. A leg on two continents (a ship) goes as one leg for each.
// It imports nothing but types: the addon's tests (addon/tests/trip.test.js) load it in Node as it is.
import type { PlanLeg, Where } from '../shared/plan'
import type { Yards } from './walk'

export interface TripLeg { m: string; c: number; p: string }
export interface Trip { t: number; goal: [number, number, number]; legs: TripLeg[] }

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_' // same as Trip.lua
// Yards a line may be off its way once thinned: a walk is already its turns (walk.ts), a flight and a ship their way.
const WALK_OFF = 2
const RIDE_OFF = 20
const DRAWN = new Set(['walk', 'flight', 'boat', 'zeppelin'])
// A trip already sent is good while the character is this near its line (OFF_THE_WAY of the app's map) and each leg
// ends where it did.
const OFF_THE_WAY = 40

export function letters(numbers: number[]): string {
  let s = ''
  for (const n of numbers) {
    let z = n >= 0 ? n * 2 : -n * 2 - 1
    do {
      const five = z % 32
      z = Math.floor(z / 32)
      s += LETTERS[five + (z > 0 ? 32 : 0)]
    } while (z > 0)
  }
  return s
}

export function unletters(s: string): number[] {
  const out: number[] = []
  let z = 0, k = 1
  for (const ch of s) {
    const v = LETTERS.indexOf(ch)
    z += (v % 32) * k
    if (v >= 32) k *= 32
    else out.push(z % 2 ? -(z + 1) / 2 : z / 2), (z = 0), (k = 1)
  }
  return out
}

/** Fewer points, none more than so many yards off the line (Douglas and Peucker). */
export function thin(points: Yards[], off: number): Yards[] {
  if (points.length < 3) return points
  const a = points[0]!, b = points[points.length - 1]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  let far = 0, at = 0
  points.forEach((p, i) => {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
    if (d > far) (far = d), (at = i)
  })
  return far <= off ? [a, b] : [...thin(points.slice(0, at + 1), off).slice(0, -1), ...thin(points.slice(at), off)]
}

const whole = (p: Yards): Yards => [Math.round(p[0]), Math.round(p[1])]

function written(points: Yards[]): string {
  const steps: number[] = []
  let last: Yards = [0, 0]
  for (const p of points.map(whole)) steps.push(p[0] - last[0], p[1] - last[1]), (last = p)
  return letters(steps)
}

/** The points of a leg of the trip, in whole yards. */
export function pointsOf(leg: TripLeg): Yards[] {
  const n = unletters(leg.p), out: Yards[] = []
  let x = 0, y = 0
  for (let i = 0; i + 1 < n.length; i += 2) out.push([(x += n[i]!), (y += n[i + 1]!)])
  return out
}

/**
 * The trip of a planned journey, planned at the second t. A walk, a flight and a ship carry their way, thinned; the tram,
 * a lift, a portal, a passage and the hearthstone their two ends, which the game does not draw. Points off the two
 * continents (the tram's tunnel) are left out.
 */
export function tripOf(legs: PlanLeg[], t: number): Trip | null {
  const goal = legs.at(-1)?.to
  if (!goal || (goal[0] !== 0 && goal[0] !== 1)) return null
  const out: TripLeg[] = []
  for (const leg of legs) {
    const way = DRAWN.has(leg.mode) && leg.way.length > 1 ? leg.way : [leg.from, leg.to]
    let run: Yards[] = [], c = -1
    const close = (): void => {
      if (run.length) out.push({ m: leg.mode, c, p: written(DRAWN.has(leg.mode) ? thin(run, leg.mode === 'walk' ? WALK_OFF : RIDE_OFF) : run) })
      run = []
    }
    for (const [map, x, y] of way) {
      if (map !== 0 && map !== 1) continue
      if (map !== c) close(), (c = map)
      run.push([x, y])
    }
    close()
  }
  return { t, goal: [goal[0], Math.round(goal[1]), Math.round(goal[2])], legs: out }
}

const near = (a: Yards, b: Yards, yards: number): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) <= yards
function offLine(points: Yards[], p: Yards): number {
  let best = Infinity
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!, b = points[i + 1] ?? a, dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy
    const k = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0
    best = Math.min(best, Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy))
  }
  return best
}

/**
 * Whether a trip goes to the game in place of the one sent: only when the journey changes (another goal, other legs, a
 * leg that ends elsewhere, the character off the line sent), never because the character walks on it: the game cuts the
 * line itself. here: where the character is, [continent, x, y].
 */
export function tripChanged(sent: unknown, next: Trip, here: Where): boolean {
  if (typeof sent !== 'object' || !sent || !Array.isArray((sent as Trip).legs) || !Array.isArray((sent as Trip).goal)) return true
  const old = sent as Trip
  if (old.goal[0] !== next.goal[0] || !near([old.goal[1], old.goal[2]], [next.goal[1], next.goal[2]], 1)) return true
  if (old.legs.length !== next.legs.length) return true
  const ends = (leg: TripLeg): Yards | undefined => pointsOf(leg).at(-1)
  if (old.legs.some((leg, i) => leg.m !== next.legs[i]!.m || leg.c !== next.legs[i]!.c || !near(ends(leg) ?? [0, 0], ends(next.legs[i]!) ?? [1e9, 0], OFF_THE_WAY))) return true
  const mine = old.legs.filter((leg) => leg.c === here[0]).map(pointsOf)
  return mine.length > 0 && Math.min(...mine.map((points) => offLine(points, [here[1], here[2]]))) > OFF_THE_WAY
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const whereOk = (v: unknown): v is Where => Array.isArray(v) && v.length >= 3 && v.length <= 4 && v.every(isNumber)

/** The legs the window asks to send, checked: the journey of plan.ts as the thread of the walks gave it. */
export function planLegsFrom(asked: unknown): PlanLeg[] | null {
  if (!Array.isArray(asked) || asked.length === 0 || asked.length > 40) return null
  for (const leg of asked as PlanLeg[]) {
    if (typeof leg !== 'object' || !leg || typeof leg.mode !== 'string' || !whereOk(leg.from) || !whereOk(leg.to)) return null
    if (!Array.isArray(leg.way) || leg.way.length > 20_000 || !leg.way.every(whereOk)) return null
  }
  return asked as PlanLeg[]
}
