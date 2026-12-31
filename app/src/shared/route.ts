// The route: stops the player chose on the map, in the order to walk them, and what the band of the
// next stop says about the one ahead.
import { samePoint, unitsOfRect, YARDS_PER_UNIT, type Point } from './geo'
import type { Continent, GameMap } from './maps'
import { wayOf } from './now'
import { secondsFor, wayTo, type Pace } from './point-label'
import { nearestOnFoot } from './walk'

export interface Stop {
  name: string
  continent: Continent
  /** Where it is, in map units (geo.ts). */
  at: Point
  /** The same point as the game names it, a zone map and a percent of it; null where no zone is. */
  pin: { m: number; x: number; y: number } | null
}

export interface Route {
  stops: Stop[]
  /** The stop to walk to now: those before it are done. As many as the stops: the route is complete. */
  next: number
  /** The game has this very route. Any change makes it false again. */
  sent: boolean
  /** When it was sent: the game tells its place on the route under this number. */
  t?: number
  /** A gathering loop (gather-loop.ts): after the last stop comes the first again, until the player clears it. */
  loop?: true
  /** The game had the loop to its end: it is to be sent once more, for the next round. The addon only knows routes that end. */
  again?: true
  /** The addon that set this route, by its folder name. Missing: the player made it. */
  owner?: string
}

export const MAX_STOPS = 30
/** Yards from a point at which the character is there: as the addon's arrow counts it. */
export const ARRIVE = 15

export const noRoute = (): Route => ({ stops: [], next: 0, sent: false })

const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** A stop as it was saved, checked. */
export function stopFrom(saved: unknown): Stop | null {
  if (typeof saved !== 'object' || !saved) return null
  const { name, continent, at, pin } = saved as Record<string, unknown>
  const p = at as Partial<Point> | null, g = pin as Partial<NonNullable<Stop['pin']>> | null
  if (typeof name !== 'string' || (continent !== 0 && continent !== 1) || typeof p !== 'object' || !p || !number(p.x) || !number(p.y)) return null
  return { name, continent, at: { x: p.x, y: p.y }, pin: typeof g === 'object' && g && number(g.m) && number(g.x) && number(g.y) ? { m: g.m, x: g.x, y: g.y } : null }
}

/** The route as it was saved; none where nothing readable is there. */
export function routeFrom(saved: string | null): Route {
  try {
    const read = JSON.parse(saved ?? '') as Partial<Route> | null
    if (!read || !Array.isArray(read.stops)) return noRoute()
    const stops = read.stops.map(stopFrom).filter((s): s is Stop => s !== null).slice(0, MAX_STOPS)
    const loop = read.loop === true && stops.length > 1
    const next = number(read.next) ? Math.max(0, Math.min(Math.floor(read.next), stops.length - +loop)) : 0
    const sent = read.sent === true && number(read.t)
    const owner = typeof read.owner === 'string' && /^[^:/\\<>"|?*]{1,80}$/.test(read.owner) ? read.owner : undefined
    return stops.length ? { stops, next, sent, ...(sent ? { t: read.t } : {}), ...(loop && { loop }), ...(loop && !sent && read.again === true && { again: true }), ...(owner && !loop && { owner }) } : noRoute()
  } catch {
    return noRoute()
  }
}

/**
 * The legs of the route still to walk, each from a stop to the next on the same continent: from the last stop done, or
 * from the next one when another line already leads there (led). A loop shows whole, all the way round.
 */
export function routeLegs(route: Route, led: boolean): [Stop, Stop][] {
  const circle = route.loop ? [...route.stops.slice(route.next), ...route.stops.slice(0, route.next)] : []
  const ahead = route.loop ? (led ? circle : [circle.at(-1)!, ...circle]) : route.stops.slice(Math.max(0, led ? route.next : route.next - 1))
  return legsBetween(ahead)
}

/** From each place to the next, where the two are on the same continent. */
export const legsBetween = <P extends { continent: Continent }>(places: P[]): [P, P][] =>
  places.slice(1).flatMap((to, i): [P, P][] => (places[i]!.continent === to.continent ? [[places[i]!, to]] : []))

/** Which stop still to walk is on this very point, or -1. */
export const stopAt = (route: Route, continent: Continent, at: Point): number => route.stops.findIndex((s, i) => i >= route.next && s.continent === continent && samePoint(s.at, at))

/** A stop more, at the end. A route already walked to its end starts anew with it. */
export function addStop(route: Route, stop: Stop): Route {
  if (route.next >= route.stops.length) return { stops: [stop], next: 0, sent: false }
  if (route.stops.length >= MAX_STOPS || stopAt(route, stop.continent, stop.at) >= 0) return route
  return { stops: [...route.stops, stop], next: route.next, sent: false, ...(route.loop && { loop: true }) }
}

/**
 * Stops in the order to walk them (M10-F19): from where the character is, each time the nearest of those left, on foot
 * where a way is known (far: the yards on foot from a point to each end, null where none was found), as the crow flies
 * after. Those on another continent, or all when the character is nowhere known, come after as they were given.
 */
export async function inWalkOrder(me: { continent: Continent; at: Point } | null, stops: Stop[], far: (from: Point, to: Point[]) => Promise<(number | null)[]>): Promise<Stop[]> {
  const out: Stop[] = []
  let left = me ? stops.filter((s) => s.continent === me.continent) : [], from = me?.at
  while (from && left.length) {
    const yards = await far(from, left.map((s) => s.at)).catch(() => [])
    const at = from, next = nearestOnFoot(left, (s) => yards[left.indexOf(s)] ?? undefined, (s) => Math.hypot(s.at.x - at.x, s.at.y - at.y))[0]!
    out.push(next)
    left = left.filter((s) => s !== next)
    from = next.at
  }
  return [...out, ...stops.filter((s) => !out.includes(s))]
}

/** Without one stop. The last one taken away leaves no route. */
export function removeStop(route: Route, index: number): Route {
  if (!route.stops[index]) return route
  const stops = route.stops.filter((_, i) => i !== index)
  if (!stops.length) return noRoute()
  const loop = route.loop && stops.length > 1, next = index < route.next ? route.next - 1 : route.next
  return { stops, next: loop ? next % stops.length : next, sent: false, ...(loop && { loop }) }
}

/** A stop still to walk, moved among the others still to walk. */
export function moveStop(route: Route, from: number, to: number): Route {
  if (from === to || Math.min(from, to) < route.next || Math.max(from, to) >= route.stops.length) return route
  const stops = [...route.stops]
  stops.splice(to, 0, ...stops.splice(from, 1))
  return { stops, next: route.next, sent: false, ...(route.loop && { loop: true }) }
}

/** A loop walked to its end starts over: a game that had it is to have it anew. */
const anew = ({ stops, sent, loop }: Route): Route => ({ stops, next: 0, sent: false, loop, ...(sent && { again: true }) })
/** On to the stop after: the one ahead is skipped, or was reached. The game still has the same route. */
export const advance = (route: Route): Route => (route.next >= route.stops.length ? route : route.loop && route.next === route.stops.length - 1 ? anew(route) : { ...route, next: route.next + 1 })

/** A route as it goes to the game: every stop on a zone map, with how near counts as there, in percent of that map. */
export interface RouteNews {
  t: number
  /** The stop to start from, counted from 1. */
  at: number
  stops: { m: number; x: number; y: number; rx: number; ry: number; name: string }[]
}

const round = (v: number, places: number): number => Math.round(v * 10 ** places) / 10 ** places

/** The route for the game, or null when it has nothing left to walk or a stop lies in no zone the game can mark. */
export function routeNews(route: Route, maps: GameMap[], t: number): RouteNews | null {
  if (route.next >= route.stops.length) return null
  const stops: RouteNews['stops'] = []
  for (const stop of route.stops) {
    const zone = stop.pin && maps.find((m) => m.id === stop.pin!.m)
    if (!stop.pin || !zone?.rect) return null
    const [a, b] = unitsOfRect(zone.rect), near = ARRIVE / YARDS_PER_UNIT // the arriving distance, in map units
    stops.push({ m: stop.pin.m, x: round(stop.pin.x, 2), y: round(stop.pin.y, 2), rx: round((near / Math.abs(b.x - a.x)) * 100, 3), ry: round((near / Math.abs(b.y - a.y)) * 100, 3), name: stop.name.slice(0, 40) })
  }
  return { t, at: route.next + 1, stops }
}

/** Where the game is on a route, as the addon tells it on the strip, checked. at: the stop it walks to, from 1; past the last, the route is done. */
export function gameRouteFrom(section: unknown): { t: number; at: number; of: number } | null {
  if (typeof section !== 'object' || !section) return null
  const { t, at, of } = section as Record<string, unknown>
  return number(t) && number(at) && number(of) ? { t, at, of } : null
}

/** The route moved on to where the game is on it. Only forwards, and only when the game has this very route. */
export function followed(route: Route, game: { t: number; at: number } | null): Route {
  const there = game && route.sent && game.t === route.t ? Math.min(game.at - 1, route.stops.length) : 0
  return there <= route.next ? route : route.loop && there >= route.stops.length ? anew(route) : { ...route, next: there }
}

/** What the band of the next stop shows. */
export type Band =
  | { state: 'none' }
  | { state: 'complete' }
  // The name and number of the stop alone: the game is closed, or the character is where no way can be told (another continent, a dungeon).
  | { state: 'closed' | 'elsewhere'; name: string; n: number; of: number }
  // far: "410 yd south-west". turn: degrees clockwise from north, which is up on the map. minutes: at the character's pace, mounted or not.
  | { state: 'going' | 'arrived'; name: string; n: number; of: number; far: string; turn: number; minutes: number; mount: boolean }

/**
 * me: where the character is on the continents, or null (in a dungeon, or not known). live: the
 * strip is being read. walked: the yards of the way on foot to the next stop, where one is known:
 * the band tells those, and the minutes they take. Being there is still told as the crow flies.
 */
export function bandOf(route: Route, me: { continent: Continent; at: Point } | null, live: boolean, walked?: number, pace?: Pace): Band {
  if (!route.stops.length) return { state: 'none' }
  const stop = route.stops[route.next]
  if (!stop) return { state: 'complete' }
  const said = { name: stop.name, n: route.next + 1, of: route.stops.length }
  if (!live) return { state: 'closed', ...said }
  if (!me || me.continent !== stop.continent) return { state: 'elsewhere', ...said }
  const { yards, turn } = wayOf(me.at, stop.at)
  return { state: yards <= ARRIVE ? 'arrived' : 'going', ...said, far: wayTo(me.at, stop.at, walked).far, turn, minutes: Math.max(1, Math.round(secondsFor(walked ?? yards, pace) / 60)), mount: pace?.mount === true }
}
