// A route another addon set through TwinmapAPI.v1: the section "addonroute" of the strip, and how it meets the route the
// player already has. An addon replaces only a route it set, or an empty one: a route the player made stays. What an addon
// asks comes whole and again and again (at every link, every minute): each thing asked has a number, and is done once.
import { unitsOfPlace } from './geo'
import type { GameMap } from './maps'
import { whereIs } from './now'
import { MAX_STOPS, noRoute, type Route, type Stop } from './route'

const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const ID = /^[^:/\\<>"|?*]{1,80}$/
const TITLE = 60

export interface AddonStop {
  map: number
  x: number
  y: number
  title: string
}

/** What one addon wants of the route: these stops, or none. */
export interface AddonRoute {
  id: string
  /** Another number at every change the addon makes. */
  n: number
  /** Missing: no route. */
  stops?: AddonStop[]
  /** The number these stops came with: a step on them after that has the same. */
  set: number
  /** The stop to walk to, counted from 1, as the game counts it. Past the last: the route is complete. */
  next: number
  /** That stop, unless the route is further on already. */
  least?: true
}

/** The number of what was last done for each addon. Kept by the app: neither a link that comes back nor a new start does it again. */
export type Asked = Record<string, number>

export function askedFrom(text: string | null): Asked {
  try {
    const read: unknown = JSON.parse(text ?? '')
    return table(read) ? Object.fromEntries(Object.entries(read).filter((e): e is [string, number] => ID.test(e[0]) && number(e[1]))) : {}
  } catch {
    return {}
  }
}

const stopOf = (v: unknown): AddonStop | null => {
  if (!table(v) || !number(v.map) || !number(v.x) || !number(v.y) || typeof v.title !== 'string') return null
  const title = v.title.trim().slice(0, TITLE)
  if (!title || v.x < 0 || v.x > 100 || v.y < 0 || v.y > 100) return null
  return { map: v.map, x: v.x, y: v.y, title }
}

/** The section "addonroute": one entry for each addon that spoke, checked. One with a stop that does not hold is left out: next counts them all. */
export function addonRoutesFrom(section: unknown): AddonRoute[] {
  const seen = new Set<string>()
  return list(table(section) ? section.all : undefined).flatMap((row): AddonRoute[] => {
    if (!table(row) || typeof row.id !== 'string' || !ID.test(row.id) || seen.has(row.id) || !number(row.n)) return []
    seen.add(row.id)
    if (row.none === true) return [{ id: row.id, n: row.n, set: row.n, next: 1 }]
    const stops = list(row.stops).map(stopOf), next = number(row.next) ? row.next : row.least
    if (!stops.length || stops.length > MAX_STOPS || stops.includes(null) || !number(next)) return []
    return [{ id: row.id, n: row.n, set: number(row.set) ? row.set : row.n, stops: stops as AddonStop[], next: Math.max(1, Math.floor(next)), ...(!number(row.next) && { least: true as const }) }]
  })
}

const asStop = (maps: GameMap[], stop: AddonStop): Stop | null => {
  const found = whereIs(maps, stop)
  if (!found) return null
  return { name: stop.title, continent: found.continent, at: found.at, pin: { m: stop.map, x: stop.x, y: stop.y } }
}

const sameStops = (a: Stop[], b: Stop[]): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * The route after what one addon asked. It may set, move or clear only the route it owns, or an empty one. taken: these
 * stops were asked before, and only a step on them is new: a route that is no longer that one, cleared for one, stays.
 */
export function applyAddonRoute(route: Route, asked: AddonRoute, maps: GameMap[], taken: boolean): Route {
  if (route.stops.length && route.owner !== asked.id) return route
  if (!asked.stops) return route.stops.length ? noRoute() : route
  // A stop on a map the app does not draw is left out, and next counts without it.
  const placed = asked.stops.map((s) => asStop(maps, s)), stops = placed.filter((s): s is Stop => s !== null)
  if (!stops.length) return route
  const next = placed.slice(0, asked.next - 1).filter((s) => s !== null).length
  if (!sameStops(route.stops, stops)) return taken ? route : { stops, next, sent: false, owner: asked.id }
  const to = asked.least ? Math.max(route.next, next) : next
  if (to === route.next) return route
  // The game only walks on: taken back, the route is no longer the one it has.
  return to > route.next ? { ...route, next: to } : { stops: route.stops, next: to, sent: false, owner: asked.id }
}

/**
 * The route after all that was asked and not done yet, and what is done now. turnedOff: addons the player turned off in
 * Settings; what they ask waits. The same two come back when there is nothing new.
 */
export function hearAddons(route: Route, done: Asked, asked: AddonRoute[], maps: GameMap[], turnedOff: string[] = []): { route: Route; done: Asked } {
  const news = maps.length ? asked.filter((a) => done[a.id] !== a.n && !turnedOff.includes(a.id)) : []
  if (!news.length) return { route, done }
  return {
    route: news.reduce((r, a) => applyAddonRoute(r, a, maps, (done[a.id] ?? 0) >= a.set), route),
    done: { ...done, ...Object.fromEntries(news.map((a) => [a.id, a.n])) },
  }
}

/** A stop of an addon route as Twinmap draws it, for tests that have a zone's rectangle. */
export const stopOn = (zone: GameMap, x: number, y: number, title: string): Stop | null =>
  zone.rect && zone.continent !== null ? { name: title, continent: zone.continent, at: unitsOfPlace(zone.rect, x, y), pin: { m: zone.id, x, y } } : null
