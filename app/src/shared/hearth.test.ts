import { expect, test } from 'vitest'
import { unitsOfPlace } from './geo'
import { hearthInn, notLearned, travellingOf } from './hearth'
import type { GameMap } from './maps'
import type { FixedPin } from './services'

const rect = (minX: number, minY: number): GameMap['rect'] => ({ minX, minY, maxX: minX + 3000, maxY: minY + 3000 })
const maps: GameMap[] = [
  { id: 1424, name: 'Hillsbrad Foothills', parent: 1415, level: 'zone', continent: 0, rect: rect(-2000, -2500), area: 267 },
  { id: 1453, name: 'Stormwind City', parent: 1415, level: 'zone', continent: 0, rect: rect(-9500, 0), area: 1519 },
  { id: 1413, name: 'The Barrens', parent: 1414, level: 'zone', continent: 1, rect: rect(-2000, -4000), area: 17 },
]
const inn = (name: string, area: number, x: number, y: number, side: string): FixedPin => ({ area, x, y, name, sub: 'Innkeeper', layers: ['inn', 'vendors'], side })
const pins = [
  inn('Innkeeper Anderson', 267, 51, 58, 'A'), // Southshore
  inn('Innkeeper Shay', 267, 62, 19, 'H'), // Tarren Mill
  inn('Innkeeper Allison', 1519, 60, 75, 'A'),
  inn('Innkeeper Wiley', 17, 62, 39, 'AH'), // Ratchet
  inn('Innkeeper Boorand', 17, 52, 30, 'H'), // the Crossroads
  { area: 267, x: 50, y: 58, name: 'A vendor', layers: ['vendors'], side: 'A' } as FixedPin,
]
const placeOf = (name: string, zone: GameMap, x: number, y: number) => ({ name, kind: 'town' as const, continent: zone.continent!, ...unitsOfPlace(zone.rect!, x, y) })
const places = [placeOf('Southshore', maps[0]!, 50, 57), placeOf('Tarren Mill', maps[0]!, 62, 20), placeOf('Ratchet', maps[2]!, 62, 38), placeOf('Refuge Pointe', maps[0]!, 90, 90)]

test('the inn of the side nearest the town the hearthstone is bound to', () => {
  expect(hearthInn('Southshore', 'A', pins, places, maps)?.name).toBe('Innkeeper Anderson')
  expect(hearthInn('Tarren Mill', 'H', pins, places, maps)?.name).toBe('Innkeeper Shay')
  expect(hearthInn('Ratchet', 'H', pins, places, maps)?.name).toBe('Innkeeper Wiley')
  // The place is where the inn stands on the map: its zone's continent and map units.
  expect(hearthInn('Southshore', 'A', pins, places, maps)).toMatchObject({ continent: 0, ...unitsOfPlace(maps[0]!.rect!, 51, 58) })
})

test("a city named by its zone has the zone's inn; a town with no inn of the side, or a name not known, has none", () => {
  expect(hearthInn('Stormwind City', 'A', pins, places, maps)?.name).toBe('Innkeeper Allison')
  expect(hearthInn('Refuge Pointe', 'A', pins, places, maps)).toBeNull()
  expect(hearthInn('Tarren Mill', 'A', pins, places, maps)).toBeNull()
  expect(hearthInn('Nowhere', 'A', pins, places, maps)).toBeNull()
  expect(hearthInn(undefined, 'A', pins, places, maps)).toBeNull()
})

test("the sheet's word on travelling, checked; a flight master at a node not learned", () => {
  expect(travellingOf({ flights: [2, 6, 'x'], travel: { bind: 'Southshore', stone: 1700001800, fast: true } })).toEqual({ flights: [2, 6], bind: 'Southshore', stone: 1700001800, fast: true })
  expect(travellingOf({ travel: { stone: -1 } })).toEqual({ fast: false })
  expect(travellingOf(undefined)).toEqual({ fast: false })
  const nodes = [{ id: 2, continent: 0 as const, x: 100, y: 100, name: 'Stormwind', side: 'A' }, { id: 4, continent: 0 as const, x: 120, y: 100, name: 'Sentinel Hill', side: 'A' }]
  expect(notLearned({ continent: 0, x: 100.1, y: 100.05 }, nodes, [2])).toBe(false)
  expect(notLearned({ continent: 0, x: 120.2, y: 100 }, nodes, [2])).toBe(true)
  expect(notLearned({ continent: 1, x: 120.2, y: 100 }, nodes, [2])).toBe(false)
  expect(notLearned({ continent: 0, x: 110, y: 100 }, nodes, [2])).toBe(false) // at no node
  expect(notLearned({ continent: 0, x: 120.2, y: 100 }, nodes, [])).toBe(false) // none known yet: nothing is told
})
