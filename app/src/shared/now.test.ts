import { expect, test } from 'vitest'
import { unitsOfPlace } from './geo'
import type { GameMap } from './maps'
import { availableRows, lowestFirst, nearbyRows, nearest, questGroups, questListed, questListFrom, questRows, REORDER_EVERY, steady, wayOf, whereIs, type NowRow } from './now'
import type { QuestPin } from './quests'
import type { FixedPin } from './services'

// Two zones side by side on the Eastern Kingdoms and one on Kalimdor, each 1000 yards a side: a percent is 10 yards.
const zone = (id: number, area: number, continent: 0 | 1, minY: number): GameMap => ({ id, name: `Zone ${id}`, parent: 0, level: 'zone', continent, area, rect: { minX: 0, maxX: 1000, minY, maxY: minY + 1000 } })
const MAPS = [zone(1, 12, 0, 0), zone(2, 40, 0, 1000), zone(3, 17, 1, 0)]
const quest = (type: QuestPin['type'], area: number, x: number, y: number, name: string, ...quests: string[]): QuestPin => ({ type, area, x, y, name, quests })
const service = (area: number, x: number, y: number, name: string, layers: FixedPin['layers'], side = 'A'): FixedPin => ({ area, x, y, name, layers, side })
const at = (id: number, x: number, y: number) => whereIs(MAPS, { map: id, x, y })!

test('the character is placed on the map from its zone and a percent of it', () => {
  expect(at(1, 50, 50)).toMatchObject({ continent: 0, at: unitsOfPlace(MAPS[0]!.rect!, 50, 50) })
  expect(whereIs(MAPS, { map: 99, x: 1, y: 1 }), 'a map the app does not have').toBeNull()
  expect(whereIs(MAPS, { map: 1 }), 'the game tells no place').toBeNull()
  expect(whereIs(MAPS, undefined)).toBeNull()
})

test('how far and which way: yards, and degrees clockwise from north', () => {
  const me = at(1, 50, 50).at, place = (x: number, y: number) => unitsOfPlace(MAPS[0]!.rect!, x, y)
  // A percent of this zone is ten yards. North is up on the map: a smaller y.
  expect(wayOf(me, place(50, 40)).yards).toBeCloseTo(100)
  expect(wayOf(me, place(50, 40)).turn).toBeCloseTo(0)
  expect(wayOf(me, place(60, 50)).turn).toBeCloseTo(90)
  expect(wayOf(me, place(50, 60)).turn).toBeCloseTo(180)
  expect(wayOf(me, place(40, 50)).turn).toBeCloseTo(270)
  expect(wayOf(me, place(53, 46)).yards).toBeCloseTo(50)
  expect(wayOf(me, place(50.5, 50)).yards, 'walking up to someone').toBeLessThan(10)
})

test('every quest of the log, however far, each on its nearest pin: the nearest first', () => {
  const pins = [
    quest('objective', 12, 80, 50, 'Cellar Rat', 'Rats in the Cellar'),
    quest('objective', 12, 55, 50, 'Cellar Rat', 'Rats in the Cellar', 'A Second Quest'),
    quest('turnin', 12, 10, 10, 'Miller Odo', 'A Parcel for the Miller'),
    quest('objective', 40, 50, 50, 'Road Warden', 'Elsewhere'), // another zone of this continent
    quest('objective', 17, 50, 50, 'Far Shore Crab', 'Overseas'), // the other continent
    quest('objective', 17, 50, 50, 'Far Shore Crab', 'Rats in the Cellar'), // nearer pins are on this continent
    quest('objective', 999, 50, 50, 'Deep Rat', 'In a Dungeon'), // a map the app does not have
    quest('available', 12, 50, 51, 'Smith Hale', '[5] Not Taken Yet'), // not in the log
  ]
  const me = at(1, 50, 50)
  const log = ['Overseas', 'Elsewhere', 'A Parcel for the Miller', 'Rats in the Cellar', 'In a Dungeon', 'No Pin, Done', 'A Second Quest'].map((name) => ({ name, done: name.endsWith('Done') }))
  const rows = questRows(log, pins, MAPS, me.continent, me.at)
  // On this continent by distance, whatever the zone; then the other continent; a hand-in is not put first.
  expect(rows.placed.map((r) => `${r.name} | ${r.kind} | ${r.continent === me.continent ? Math.round(wayOf(me.at, r.at).yards) : 'away'}`)).toEqual([
    'Rats in the Cellar | Objective | 50',
    'A Second Quest | Objective | 50',
    'A Parcel for the Miller | Hand in | 566',
    'Elsewhere | Objective | 1000',
    'Overseas | Objective | away',
  ])
  // In the log with no pin on a map: still told, as the journal has them.
  expect(rows.placeless.map((r) => `${r.name} | ${r.kind}`)).toEqual(['In a Dungeon | Objective', 'No Pin, Done | Hand in'])
  // A pin of a quest that is not in the log makes no row.
  expect(questRows([], pins, MAPS, me.continent, me.at)).toEqual({ placed: [], placeless: [] })
})

test("the log in groups, as the game's log heads them: the zone the character is in first, then by the nearest quest", () => {
  const pins = [
    quest('objective', 12, 60, 50, 'Cellar Rat', 'Rats in the Cellar'),
    quest('objective', 40, 50, 50, 'Road Warden', 'Elsewhere'),
    quest('objective', 12, 90, 50, 'Kobold', 'A Class Quest'),
  ]
  const me = at(1, 50, 50)
  const log = [
    { name: 'Rats in the Cellar', done: false, zone: 12, level: 5, xp: 300, objectives: [{ text: 'Cellar Rat: 3/8', done: false }] }, // no header told: named by its zone in QuestieDB
    { name: 'Elsewhere', done: false, head: 'Zone 2' },
    { name: 'A Class Quest', done: false, head: 'Warlock', zone: 12 }, // the header wins over the zone
    { name: 'In a Dungeon', done: true, head: 'Zone 2' }, // with no place: in its group all the same
    { name: 'Nowhere', done: false }, // neither: in no group
  ]
  const rows = questRows(log, pins, MAPS, me.continent, me.at)
  expect(rows.placed.find((r) => r.name === 'Rats in the Cellar')).toMatchObject({ group: 'Zone 1', level: 5, reward: { level: 5, xp: 300 }, objectives: [{ text: 'Cellar Rat: 3/8', done: false }] })
  const groups = questGroups([...rows.placed, ...rows.placeless], me.zone.name)
  expect(groups.map((g) => `${g.name}: ${g.rows.map((r) => r.name).join(', ')}`)).toEqual([
    'Zone 1: Rats in the Cellar',
    'Warlock: A Class Quest',
    'Zone 2: Elsewhere, In a Dungeon',
    'null: Nowhere',
  ])
  // Somewhere else, the zone of the character comes first, the others as they were.
  expect(questGroups([...rows.placed, ...rows.placeless], 'Zone 2').map((g) => g.name)).toEqual(['Zone 2', 'Zone 1', 'Warlock', null])
})

test('available here: the quests to take in the zone the character is in, each once on its nearest giver, with its XP', () => {
  const pins = [
    { ...quest('available', 12, 60, 50, 'Smith Hale', '[5] A Job', '[7] Two Jobs'), rewards: { '[5] A Job': { level: 5, xp: 250 }, '[7] Two Jobs': { copper: 50 } } },
    quest('available', 12, 52, 50, 'Hale Junior', '[5] A Job'), // the same quest, nearer
    quest('available', 40, 50, 50, 'Road Warden', '[9] Next Zone'),
    quest('turnin', 12, 50, 50, 'Miller Odo', 'A Parcel'),
  ]
  const me = at(1, 50, 50), rows = availableRows(pins, MAPS, 12, me.at)
  expect(rows.map((r) => `${r.key} ${r.name} ${r.level} ${r.kind} ${Math.round(wayOf(me.at, r.at).yards)} ${r.reward?.xp ?? '-'}`).sort()).toEqual(['q:[5] A Job A Job 5 Quest 20 -', 'q:[7] Two Jobs Two Jobs 7 Quest 100 -'])
  expect(availableRows(pins, MAPS, 99, me.at), 'a zone the app has no map of').toEqual([])
})

test('the lowest level first, the nearest first within a level, and last those whose level is not known', () => {
  const pins = [quest('available', 12, 80, 50, 'Far', '[12] Far Twelve'), quest('available', 12, 60, 50, 'Near', '[12] Near Twelve'), quest('available', 12, 52, 50, 'Next', 'No Level', '[20] Twenty'), quest('available', 12, 95, 50, 'Edge', '[9] Nine')]
  const me = at(1, 50, 50).at, rows = availableRows(pins, MAPS, 12, me).sort((a, b) => wayOf(me, a.at).yards - wayOf(me, b.at).yards), before = rows.map((r) => r.name)
  expect(before).toEqual(['No Level', 'Twenty', 'Near Twelve', 'Far Twelve', 'Nine'])
  expect(lowestFirst(rows).map((r) => r.name)).toEqual(['Nine', 'Near Twelve', 'Far Twelve', 'Twenty', 'No Level'])
  expect(rows.map((r) => r.name), 'the rows given stay as they were').toEqual(before)
})

test('each box takes away its own quests, with a place on the map or without', () => {
  const pins = [quest('objective', 12, 60, 50, 'Cellar Rat', 'Rats'), quest('turnin', 12, 55, 50, 'Miller Odo', 'Parcel')]
  const { placed, placeless } = questRows([{ name: 'Rats', done: false }, { name: 'Parcel', done: true }, { name: 'In a Dungeon', done: false }, { name: 'Done There', done: true }], pins, MAPS, 0, at(1, 50, 50).at)
  const names = (saved: object): string[] => [...placed, ...placeless].filter((r) => questListed(questListFrom(JSON.stringify(saved)), r)).map((r) => r.name)
  expect(names({})).toEqual(['Parcel', 'Rats', 'In a Dungeon', 'Done There'])
  expect(names({ todo: false })).toEqual(['Parcel', 'Done There'])
  expect(names({ handIn: false })).toEqual(['Rats', 'In a Dungeon'])
})

test('the choices of the list as saved, and as they start', () => {
  const start = { byLevel: false, todo: true, handIn: true, available: true, xp: true, onBar: true }
  for (const saved of [null, 'nonsense', 'null', '[]', '{"todo":"no"}']) expect(questListFrom(saved)).toEqual(start)
  const chosen = { ...start, byLevel: true, xp: false }
  expect(questListFrom(JSON.stringify(chosen))).toEqual(chosen)
})

test('who is near: givers of quests and services of the character\'s side, each once, the nearest first', () => {
  const quests = [quest('available', 12, 52, 50, 'Smith Hale', '[5] A Job'), quest('turnin', 12, 50, 50.1, 'Miller Odo', 'A Parcel')]
  const fixed: FixedPin[] = [
    service(12, 51, 50, 'Innkeeper Bree', ['vendors', 'inn']),
    service(12, 90, 50, 'Guard Tor', ['repair', 'vendors']),
    service(12, 54, 50, 'Guard Tor', ['repair', 'vendors']), // the same one, nearer
    service(12, 50, 50.2, 'Grunt Zak', ['vendors'], 'H'),
    service(40, 99, 50, 'Wing Master', ['flight']), // the next zone to the west, just across its edge
    service(17, 50, 50, 'Far Away', ['bank']), // the other continent
    { area: 12, x: 50, y: 50, name: 'Copper Vein', layers: ['ore'] } satisfies FixedPin,
  ]
  const me = at(1, 50, 50)
  const told = (side: string | undefined, most = 8): string[] => nearest(nearbyRows(MAPS, quests, fixed, side), me.continent, me.at, most).map((r) => `${r.name} ${r.kind} ${Math.round(wayOf(me.at, r.at).yards)}`)
  expect(told('A')).toEqual(['Innkeeper Bree Inn 10', 'Smith Hale Quest 20', 'Guard Tor Repair 40', 'Wing Master Flight 510'])
  expect(told('A', 2)).toEqual(['Innkeeper Bree Inn 10', 'Smith Hale Quest 20'])
  // Until the addon tells the side, nobody is left out.
  expect(told(undefined)[0]).toBe('Grunt Zak Vendor 2')
})

test('the rows keep their order for five seconds, then take the fresh one', () => {
  const row = (key: string, x: number): NowRow => ({ key, name: key, kind: 'Quest', tone: 'quest', continent: 0, at: { x, y: 0 } })
  const first = steady(null, [row('a', 1), row('b', 2)], 1000)
  expect(first.rows.map((r) => r.key)).toEqual(['a', 'b'])
  // b is now the nearer, c is new, a moved: the order holds, a row carries its new place.
  const soon = steady(first, [row('b', 2), row('a', 3), row('c', 4)], 1000 + REORDER_EVERY - 1)
  expect(soon.rows.map((r) => `${r.key}${r.at.x}`)).toEqual(['a3', 'b2'])
  // A row that is gone leaves at once.
  expect(steady(first, [row('b', 2)], 2000).rows.map((r) => r.key)).toEqual(['b'])
  const later = steady(soon, [row('b', 2), row('a', 3), row('c', 4)], 1000 + REORDER_EVERY)
  expect(later.rows.map((r) => r.key)).toEqual(['b', 'a', 'c'])
  expect(later.at).toBe(1000 + REORDER_EVERY)
})
