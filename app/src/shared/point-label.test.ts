import { expect, test } from 'vitest'
import { unitsOfPlace, unitsOfWorld } from './geo'
import { layersFrom } from './layers'
import type { GameMap } from './maps'
import { knowLand, labelPlace, placeOfUnits, wayTo, zoneAt } from './point-label'

const DUN_MOROGH = { minX: -7160.4, minY: -3122.9, maxX: -3877.1, maxY: 1802.1 }
const IRONFORGE = { minX: -5096.8, minY: -1504.2, maxX: -4569.2, maxY: -713.6 }
const zone = (id: number, name: string, rect: typeof IRONFORGE): GameMap => ({ id, name, parent: 1415, level: 'zone', continent: 0, rect }) as GameMap
const MAPS = [zone(1426, 'Dun Morogh', DUN_MOROGH), zone(1455, 'Ironforge', IRONFORGE)]

test('a point of the map reads back as the coordinates the game shows', () => {
  const back = placeOfUnits(DUN_MOROGH, unitsOfPlace(DUN_MOROGH, 46.6, 52.2))
  expect(back.x).toBeCloseTo(46.6)
  expect(back.y).toBeCloseTo(52.2)
})

test('a point is in the smallest zone that holds it: the city, not the zone around it', () => {
  expect(zoneAt(MAPS, 0, unitsOfPlace(IRONFORGE, 55.8, 48.4))?.zone.name).toBe('Ironforge')
  const kharanos = zoneAt(MAPS, 0, unitsOfPlace(DUN_MOROGH, 46.6, 52.2))!
  expect(kharanos.zone.name).toBe('Dun Morogh')
  expect(kharanos.place.x).toBeCloseTo(46.6)
  expect(zoneAt(MAPS, 1, unitsOfPlace(DUN_MOROGH, 46.6, 52.2))).toBeUndefined()
  expect(zoneAt(MAPS, 0, { x: 1, y: 1 })).toBeUndefined()
})

test('on land whose zone is known, the zone of the land: not a smaller map that reaches over it, but still a city under a mountain', () => {
  // Mulgore's map reaches into Feralas, over the doors of the wings of Dire Maul.
  const FERALAS = { minX: -7000, minY: -1508.3, maxX: -2366.7, maxY: 5441.7 }, MULGORE = { minX: -3835.4, minY: -3675, maxX: 266.7, maxY: 2479.2 }
  const kalimdor = [{ ...zone(1412, 'Mulgore', MULGORE), continent: 1 }, { ...zone(1444, 'Feralas', FERALAS), continent: 1 }] as GameMap[]
  const door = unitsOfWorld(-3520, 1078), chunk = (p: { x: number; y: number }): number => Math.floor(p.y * 4) * 1024 + Math.floor(p.x * 4)
  expect(zoneAt(kalimdor, 1, door)?.zone.name).toBe('Mulgore')
  const land = new Uint16Array(1024 * 1024)
  land[chunk(door)] = 1444
  land[chunk(unitsOfPlace(MULGORE, 50, 50))] = 1412 // Mulgore has land of its own, not here
  knowLand(1, land)
  const found = zoneAt(kalimdor, 1, door)!
  expect(found.zone.name).toBe('Feralas')
  expect(found.place).toEqual(placeOfUnits(FERALAS, door))
  expect(found.place.x).toBeCloseTo(62.8, 0)
  // Water, no zone's: the maps decide as before.
  expect(zoneAt(kalimdor, 1, unitsOfWorld(-3520, 1200))?.zone.name).toBe('Mulgore')
  // Ironforge's land is Dun Morogh's: the city has none of its own, and still wins where its map is.
  const ironforge = unitsOfPlace(IRONFORGE, 55.8, 48.4), azeroth = new Uint16Array(1024 * 1024)
  azeroth[chunk(ironforge)] = 1426
  knowLand(0, azeroth)
  expect(zoneAt(MAPS, 0, ironforge)?.zone.name).toBe('Ironforge')
})

test('distance, direction in words and time on foot', () => {
  // A map unit is 133.33 yards; y grows to the south.
  expect(wayTo({ x: 100, y: 100 }, { x: 100, y: 97 })).toEqual({ far: '400 yd north', time: '0:57 on foot' })
  expect(wayTo({ x: 100, y: 100 }, { x: 102, y: 102 }).far).toBe('377 yd south-east')
  expect(wayTo({ x: 100, y: 100 }, { x: 90, y: 100.5 })).toEqual({ far: '1,335 yd west', time: '3:11 on foot' })
  expect(wayTo({ x: 100, y: 100 }, { x: 99, y: 99 }).far).toContain('north-west')
  // With a way on foot known the yards and the time are its own; the direction stays where the point lies.
  expect(wayTo({ x: 100, y: 100 }, { x: 100, y: 97 }, 700)).toEqual({ far: '700 yd north', time: '1:40 on foot' })
  // At the speed the game tells: faster on a mount, and said so.
  expect(wayTo({ x: 100, y: 100 }, { x: 100, y: 97 }, 700, { speed: 14, mount: true }).time).toBe('0:50 mounted')
  expect(wayTo({ x: 100, y: 100 }, { x: 100, y: 97 }, 700, { speed: 9.8 }).time, 'a travel form is no mount').toBe('1:11 on foot')
})

test('the label opens on the side with the most room, at each of the four edges', () => {
  const map = { width: 930, height: 750 }, label = { width: 280, height: 140 }
  expect(labelPlace({ x: 30, y: 375 }, map, label)).toEqual({ side: 'right', left: 44, top: 305 })
  expect(labelPlace({ x: 900, y: 375 }, map, label)).toEqual({ side: 'left', left: 606, top: 305 })
  expect(labelPlace({ x: 465, y: 30 }, map, label)).toEqual({ side: 'below', left: 325, top: 44 })
  expect(labelPlace({ x: 465, y: 720 }, map, label)).toEqual({ side: 'above', left: 325, top: 566 })
})

test('in a corner the label slides to stay whole inside the frame', () => {
  const map = { width: 930, height: 750 }, label = { width: 280, height: 140 }
  expect(labelPlace({ x: 20, y: 20 }, map, label)).toEqual({ side: 'right', left: 34, top: 18 })
  expect(labelPlace({ x: 915, y: 740 }, map, label)).toEqual({ side: 'left', left: 621, top: 592 })
})

test('on a narrow map the label goes where it fits, never under the frame', () => {
  const map = { width: 380, height: 434 }, label = { width: 300, height: 125 }
  expect(labelPlace({ x: 330, y: 250 }, map, label)).toEqual({ side: 'above', left: 62, top: 111 })
})

test('saved layer choices: off stays off, everything else is on, rubbish is ignored', () => {
  expect(layersFrom(null).zones).toBe(true)
  expect(layersFrom('not json').arrow).toBe(true)
  const kept = layersFrom(JSON.stringify({ zones: false, arrow: true, gone: false }))
  expect([kept.zones, kept.arrow, kept.bosses]).toEqual([false, true, true])
  expect('gone' in kept).toBe(false)
  // A layer marked off starts unticked, and keeps what the player chose.
  expect([layersFrom(null).levels, layersFrom(JSON.stringify({ levels: true })).levels]).toEqual([false, true])
  // The flight routes too, and once also for who has them saved on from when they started ticked.
  const saved = JSON.stringify({ routes: true, zones: false })
  expect([layersFrom(null).routes, layersFrom(saved).routes, layersFrom(saved, ['routes']).routes, layersFrom(saved, ['routes']).zones]).toEqual([false, true, false, false])
})
