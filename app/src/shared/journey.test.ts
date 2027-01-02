import { expect, test } from 'vitest'
import { unitsOfPlace, unitsOfWorld } from './geo'
import type { GameMap } from './maps'
import { guidesIn, journeyFrom, legsOn, span, startedBy } from './journey'

test('a journey reads off the strip with its legs; what is none reads as none', () => {
  const told = { owner: 'AdventureGuideForever', name: 'Three Corners', m: 1415, x: 43.55, y: 68.7, left: 265, legs: [{ mode: 'walk', text: 'Walk to Deeprun Tram', s: 68 }, { mode: 'tram', text: 'Ride the tram', s: 202 }] }
  expect(journeyFrom(told)).toEqual({ name: 'Three Corners', owner: 'AdventureGuideForever', left: 265, legs: [{ mode: 'walk', text: 'Walk to Deeprun Tram', seconds: 68 }, { mode: 'tram', text: 'Ride the tram', seconds: 202 }], goal: { m: 1415, x: 43.55, y: 68.7, name: 'Three Corners' } })
  expect(journeyFrom({ loading: true })).toEqual({ loading: true })
  expect(journeyFrom([]), 'the addon says there is none').toBeNull()
  expect(journeyFrom(undefined), 'no Shortest Path').toBeNull()
  expect(journeyFrom({ name: 'No legs' })).toBeNull()
})

test('what the strip tells is not trusted: odd legs are left out, odd numbers are zero, text is plain', () => {
  const read = journeyFrom({ name: 'A\u0007B', left: -4, legs: [7, { text: '' }, { mode: 3, text: 'Fly to Ironforge', s: 'long' }] })
  expect(read).toEqual({ name: 'A B', owner: '', left: 0, legs: [{ mode: '', text: 'Fly to Ironforge', seconds: 0 }], goal: null })
})

test('who started a journey is named only when it is another addon', () => {
  expect(startedBy('AdventureGuideForever')).toBe('Adventure Guide')
  expect(startedBy('Twinmap')).toBe('')
  expect(startedBy('')).toBe('')
})

test('a time is told in the unit that fits it', () => {
  expect([span(45), span(265), span(4320)]).toEqual(['45 s', '4 min', '1 h 12 min'])
})

test('the legs lie on the map when every one tells where it starts and ends', () => {
  const maps = [{ id: 1415, name: 'Eastern Kingdoms', parent: 0, level: 'continent', continent: 0, rect: { minX: -16000, maxX: 4000, minY: -6000, maxY: 6000 }, area: 0 }] as unknown as GameMap[]
  const leg = (mode: string, p?: unknown[]) => ({ mode, text: 'Go', s: 5, p })
  const journey = (...legs: unknown[]) => journeyFrom({ name: 'Menethil', m: 1415, x: 50, y: 35, left: 10, legs })
  const way = legsOn(journey(leg('walk', [1415, 45.12, 80, 1415, 46, 78]), leg('flight', [1415, 46, 78, 1415, 47, 59])), maps)!
  expect(way.map((l) => l.mode)).toEqual(['walk', 'flight'])
  expect(way[1]!.points).toEqual([{ continent: 0, at: unitsOfPlace(maps[0]!.rect!, 46, 78) }, { continent: 0, at: unitsOfPlace(maps[0]!.rect!, 47, 59) }])
  expect(legsOn(journey(leg('walk', [1415, 45, 80, 1415, 46, 78]), leg('hearth')), maps), 'a leg with no ends').toBeNull()
  expect(legsOn(journey(leg('walk', [1415, 45, 80, 1415, 'x', 78])), maps), 'an end that does not read').toBeNull()
  expect(legsOn(journey(leg('walk', [9999, 45, 80, 1415, 46, 78])), maps), 'an end on a map Twinmap does not draw').toBeNull()
  expect(legsOn({ loading: true }, maps)).toBeNull()
})

test('the height of the ends of a leg is read when Shortest Path tells it', () => {
  const leg = { mode: 'walk', text: 'Walk to the bank', s: 40, p: [1455, 30, 60, 1455, 35, 65] }
  const read = (more: object): unknown => { const j = journeyFrom({ name: 'Bank', legs: [{ ...leg, ...more }] }); return j && !j.loading ? j.legs[0]!.heights : null }
  expect(read({ fz: 502, tz: 497 })).toEqual([502, 497])
  expect(read({ tz: -12 }), 'one end alone').toEqual([null, -12])
  expect(read({}), 'an older Shortest Path').toBeUndefined()
  expect(read({ fz: 'high', tz: 1e9 }), 'not heights').toBeUndefined()
})

// As PathLab.lua tells them: the sections of addon/tests/pathlab.test.js.
const PATHLAB = { way: 101, owner: 'Twinmap', name: 'North Gate', m: 1429, x: 50, y: 25, left: 800, legs: [
  { mode: 'walk', s: 20, to: 'Stormwind, Elwynn' }, { mode: 'flight', s: 200, to: 'Booty Bay, Stranglethorn' }, { mode: 'walk', s: 30, to: 'Deeprun Tram' }, { mode: 'tram', s: 90, wait: 60 },
  { mode: 'teleport', s: 10, text: 'Hearthstone' }, { mode: 'zeppelin', s: 500, wait: 125, to: 'Orgrimmar, Durotar' }, { mode: 'walk', s: 50 }] }
const LINE = { way: 101, legs: [{ m: 'walk', c: 0, p: [0, 0, 300, 0, 0, 100] }, { m: 'zeppelin', c: 0, d: 1, p: [950, -500, 350, -4100] }] }

test('the legs of PathLab are told in our words, its spell in its own', () => {
  const journey = journeyFrom(PATHLAB, LINE)
  expect(journey && !journey.loading && journey.legs.map((l) => `${l.text}: ${l.seconds}`)).toEqual([
    'Walk to Stormwind, Elwynn: 20', 'Fly to Booty Bay, Stranglethorn: 200', 'Walk: 30', 'Deeprun Tram, wait about 1 min: 90', 'Hearthstone: 10', 'Zeppelin to Orgrimmar, Durotar, wait about 2 min: 500', 'Walk to North Gate: 50'])
})

test('PathLab with no way to the goal says so: no journey of its own, and the map plans one', () => {
  expect([guidesIn({ free: true }), guidesIn([]), guidesIn(PATHLAB), guidesIn(undefined)]).toEqual([false, true, true, true])
  expect(journeyFrom({ free: true })).toBeNull()
})

test('the line of PathLab lies on the map as it draws it; one not come yet, or of another goal, is none', () => {
  expect(legsOn(journeyFrom(PATHLAB, LINE), [])).toEqual([
    { mode: 'walk', points: [{ continent: 0, at: unitsOfWorld(0, 0) }, { continent: 0, at: unitsOfWorld(300, 0) }, { continent: 0, at: unitsOfWorld(300, 100) }] },
    { mode: 'zeppelin', points: [{ continent: 0, at: unitsOfWorld(950, -500) }, { continent: 1, at: unitsOfWorld(1300, -4600) }] },
  ])
  for (const line of [undefined, { ...LINE, way: 100 }, []]) {
    const journey = journeyFrom(PATHLAB, line)
    expect(journey && !journey.loading && journey.line, 'told, and not here').toBeNull()
    expect(legsOn(journey, [])).toBeNull()
  }
  // What does not read is left out: an odd number of numbers, a fraction, a map the app does not draw.
  const odd = { way: 101, legs: [7, { m: 'walk', c: 0, p: [0, 0, 3] }, { m: 'walk', c: 0, p: [0, 0, 1.5, 2] }, { m: 'walk', c: 30, p: [0, 0, 5, 5] }, LINE.legs[0]] }
  expect(legsOn(journeyFrom(PATHLAB, odd), [])).toHaveLength(1)
  // Shortest Path tells no line, and its journey has none to wait for.
  const other = journeyFrom({ name: 'Three Corners', legs: [{ mode: 'walk', text: 'Walk', s: 5 }] }, LINE)
  expect(other && !other.loading && 'line' in other).toBe(false)
})
