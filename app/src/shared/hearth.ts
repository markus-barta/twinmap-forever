// Where the hearthstone takes the character. The game tells addons only the name of the place it is bound to
// (GetBindLocation, in the sheet's piece "travel", Sheet.lua): a town ("Southshore") or a city whose name is its
// zone's ("Stormwind City"). The inn is the innkeeper of the character's side nearest that place: the place from
// the names written over the map (places.ts), a city from its zone's map; the innkeepers are QuestieDB's.
import { unitsOfPlace, type Point } from './geo'
import type { Continent, GameMap } from './maps'
import type { Place } from './places'
import { serves, type FixedPin, type Travel } from './services'

/**
 * What the character's sheet says of how it travels (Sheet.lua, its pieces flights and travel), checked. flights: the
 * game's numbers of the flight nodes it knows, missing from an addon that does not tell them; bind: where its
 * hearthstone is bound; stone: missing without a hearthstone, else the second (since 1970, on the server's clock) it is
 * ready at, 0 when ready; fast: it has the ability of the faster flights.
 */
export interface Travelling { flights?: number[]; bind?: string; stone?: number; fast: boolean }

export function travellingOf(pieces: Record<string, unknown> | undefined): Travelling {
  const flights = pieces?.flights, travel = (typeof pieces?.travel === 'object' && pieces.travel) || {}
  const { bind, stone, fast } = travel as Record<string, unknown>
  return {
    ...(Array.isArray(flights) ? { flights: flights.filter((n): n is number => Number.isInteger(n)) } : {}),
    ...(typeof bind === 'string' && bind ? { bind } : {}),
    ...(typeof stone === 'number' && stone >= 0 ? { stone } : {}),
    fast: fast === true,
  }
}

/** Map units from a flight master to the node it flies from: on Forever at most 0.05 (7 yards); two nodes of a town (Booty Bay) 0.36 apart. */
const NODE_REACH = 0.3

/**
 * Whether a flight master stands at a node the character has not learned. Never while it knows none (no flight master
 * opened yet, or an addon that does not tell), nor for one that stands at no node.
 */
export function notLearned(at: Point & { continent: Continent }, nodes: Travel['nodes'], known: number[] | undefined): boolean {
  if (!known?.length) return false
  let near: Travel['nodes'][number] | null = null, least = NODE_REACH
  for (const n of nodes) {
    const d = n.continent === at.continent ? Math.hypot(n.x - at.x, n.y - at.y) : Infinity
    if (d < least) (near = n), (least = d)
  }
  return !!near && !known.includes(near.id)
}

/** Map units (about 133 yards each) an inn may lie from the place it is named by: the far side of a town. */
const REACH = 3

export type Inn = FixedPin & Point & { continent: Continent }

/** The inn the hearthstone is bound at, or null when no inn of the side stands at the place named. */
export function hearthInn(bind: string | undefined, side: string | undefined, pins: FixedPin[], places: Place[], maps: GameMap[]): Inn | null {
  if (!bind) return null
  const zones = new Map(maps.filter((m) => m.level === 'zone' && m.rect && m.area && m.continent !== null).map((m) => [m.area, m]))
  const inns = pins.flatMap((pin): Inn[] => {
    const zone = zones.get(pin.area)
    return zone && pin.layers.includes('inn') && serves(pin, side) ? [{ ...pin, ...unitsOfPlace(zone.rect!, pin.x, pin.y), continent: zone.continent! }] : []
  })
  const place = places.find((p) => p.name === bind)
  const city = place ? undefined : [...zones.values()].find((m) => m.name === bind)
  const at = place ?? (city && { continent: city.continent!, ...unitsOfPlace(city.rect!, 50, 50) })
  if (!at) return null
  let best: Inn | null = null, least = place ? REACH : Infinity
  for (const inn of inns) {
    if (inn.continent !== at.continent || (city && inn.area !== city.area)) continue
    const d = Math.hypot(inn.x - at.x, inn.y - at.y)
    if (d < least) (best = inn), (least = d)
  }
  return best
}
