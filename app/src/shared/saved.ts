// My pins: points the player saved, each with a name. They are kept from one run of the app to the
// next, and shown on the map as a layer of their own. A pin set in the game with Alt and a click is
// temporary until it is saved: it goes once the character gets there.
import { t } from './i18n'
import { samePoint, unitsOfPlace, type Point } from './geo'
import type { Continent, GameMap } from './maps'
import { zoneAt } from './point-label'
import { stopFrom, type Stop } from './route'

/** A saved pin is a point as a stop of the route is: a name, a place, and the same place as the game names it. temp: until the character gets there. */
export type SavedPin = Stop & { temp?: true }

export const MAX_PINS = 200
const NAME_MAX = 60

/** The pins as they were saved; none where nothing readable is there. */
export function savedFrom(saved: string | null): SavedPin[] {
  try {
    const read: unknown = JSON.parse(saved ?? '')
    if (!Array.isArray(read)) return []
    return read.flatMap((p: unknown): SavedPin[] => {
      const stop = stopFrom(p)
      return stop ? [(p as { temp?: unknown }).temp === true ? { ...stop, temp: true } : stop] : []
    }).slice(0, MAX_PINS)
  } catch {
    return []
  }
}

/** Which of the pins is on this very point, or -1. */
export const savedAt = (pins: SavedPin[], continent: Continent, at: Point): number => pins.findIndex((p) => p.continent === continent && samePoint(p.at, at))

const named = (name: string): string => name.trim().slice(0, NAME_MAX)

/** One pin more. A point already saved changes nothing, but a temporary one saved for good stays. Past the limit, nothing. */
export function savePin(pins: SavedPin[], pin: SavedPin): SavedPin[] {
  const at = savedAt(pins, pin.continent, pin.at)
  if (at >= 0) return pins[at]!.temp && !pin.temp ? pins.map((p, i) => (i === at ? { name: p.name, continent: p.continent, at: p.at, pin: p.pin } : p)) : pins
  if (pins.length >= MAX_PINS) return pins
  return [...pins, { ...pin, name: named(pin.name) || t('app.send.pin') }]
}

/** A pin under another name. An empty name is no name: the old one stays. */
export function renamePin(pins: SavedPin[], index: number, name: string): SavedPin[] {
  const to = named(name)
  if (!pins[index] || !to || to === pins[index].name) return pins
  return pins.map((p, i) => (i === index ? { ...p, name: to } : p))
}

export const removePin = (pins: SavedPin[], index: number): SavedPin[] => (pins[index] ? pins.filter((_, i) => i !== index) : pins)

/**
 * A mark set in the game as a pin to save: the same point on Twinmap's map, named as a bare point
 * of the map is, by its zone and its place there. null where it was set on a map Twinmap does not draw.
 */
export function pinOfMark(maps: GameMap[], mark: { m: number; x: number; y: number; name: string }): SavedPin | null {
  const on = maps.find((map) => map.id === mark.m)
  if (!on || on.continent === null || !on.rect) return null
  const at = unitsOfPlace(on.rect, mark.x, mark.y), found = zoneAt(maps, on.continent, at)
  return {
    name: found ? `${found.zone.name} ${found.place.x.toFixed(1)}, ${found.place.y.toFixed(1)}` : mark.name,
    continent: on.continent,
    at,
    pin: found ? { m: found.zone.id, x: found.place.x, y: found.place.y } : null,
  }
}
