import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { logFrom, progressFrom, shownFrom } from '../shared/quests'
import { gameItemRows, itemFacts, shopRows } from '../shared/items'
import { gameFolderFrom, openClientFiles, registryInstallPath } from './client-files'
import { sentKeys } from './keys'
import type { GameMap } from '../shared/maps'
import { CATCHES, POOL_GROUPS, POOLS } from '../shared/fishing'
import { GATHER_PLACES } from '../shared/gather-places'
import { LOCK_PLACES } from '../shared/lock-places'
import { resourceOf, type FixedPin } from '../shared/services'
import { cbor, doerIndex, fixedPins, libraryBooks, ITEM, metWhereQuestieSays, morePlaces, NPC, npcSpots, OBJECT, openQuestie, placed, QUEST, questLog, questMoney, questPins, search, searchIndex, shops, shownFromLog, withLog, withSteps, type Questie } from './questie'

// Writes a value the way QuestieDB does: CBOR, then base64. Only what these tests need.
function enc(v: unknown): Buffer {
  const head = (major: number, n: number): Buffer => (n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]))
  if (v === null) return Buffer.from([0xf6])
  if (typeof v === 'boolean') return Buffer.from([v ? 0xf5 : 0xf4])
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return v >= 0 ? head(0, v) : head(1, -1 - v)
    const b = Buffer.alloc(9)
    b[0] = 0xfb
    b.writeDoubleBE(v, 1)
    return b
  }
  if (typeof v === 'string') return Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)])
  if (Array.isArray(v)) return Buffer.concat([head(4, v.length), ...v.map(enc)])
  const entries = Object.entries(v as object)
  return Buffer.concat([head(5, entries.length), ...entries.flatMap(([k, x]) => [enc(+k), enc(x)])])
}
const b64 = (v: unknown): string => enc(v).toString('base64')

// A game folder with a QuestieDB of two quests, three NPCs and an object, all invented.
function game(lines: string[]): string {
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-questie-'))
  const db = join(folder, '_forever_', 'Interface', 'AddOns', 'QuestieDB')
  mkdirSync(db, { recursive: true })
  writeFileSync(join(db, 'QuestieDB_Forever.toc'), ['## Interface: 16001', '## Version: 1.2.3', ...lines, 'src\\config.lua'].join('\r\n'))
  return folder
}
const long = b64({ 12: Array.from({ length: 40 }, (_, i) => [10.5 + i, 20.25]) })
const LINES = [
  `## X-Quest-7-S: ${b64({ [QUEST.name]: 'A Parcel for the Miller', [QUEST.level]: 12, [QUEST.reqLevel]: 9 })}`,
  `## X-Quest-7-${QUEST.startedBy}: ${b64([[101]])}`,
  `## X-Quest-7-${QUEST.finishedBy}: ${b64([[102], [900]])}`,
  `## X-Quest-8-S: ${b64({ [QUEST.name]: 'Rats in the Cellar', [QUEST.level]: 3 })}`,
  // An NPC standing in two zones; one place is inside an instance, which QuestieDB writes as -1.
  `## X-Npc-101-S: ${b64({ [NPC.name]: 'Miller Odo', [NPC.friendly]: 'A', [NPC.flags]: 4 })}`,
  `## X-Npc-101-${NPC.spawns}: ${b64({ 12: [[42.5, 65.25], [-1, -1]], 40: [[10, 20]] })}`,
  // A long value, cut in two pieces.
  `## X-Npc-102-S: ${b64({ [NPC.name]: 'Cellar Rat' })}`,
  `## X-Npc-102-${NPC.spawns}: ~2~`,
  `## X-Npc-102-${NPC.spawns}-1: ${long.slice(0, 200)}`,
  `## X-Npc-102-${NPC.spawns}-2: ${long.slice(200)}`,
  // A patrol: no spawn, only the path it walks.
  `## X-Npc-103-S: ${b64({ [NPC.name]: 'Road Warden' })}`,
  `## X-Npc-103-${NPC.waypoints}: ${b64({ 40: [[[33.5, 44.5], [34, 45]]] })}`,
  `## X-Object-900-S: ${b64({ [OBJECT.name]: 'Mill Notice Board' })}`,
  `## X-Object-900-${OBJECT.spawns}: ${b64({ 12: [[50, 50]] })}`,
  `## X-Item-55-${ITEM.npcDrops}: ${b64([102])}`,
  // A quest that starts from a thing the rats drop, and one to do at a place.
  `## X-Quest-9-S: ${b64({ [QUEST.name]: 'The Strange Key', [QUEST.level]: 5 })}`,
  `## X-Quest-9-${QUEST.startedBy}: ${b64([null, null, [55]])}`,
  `## X-Quest-10-S: ${b64({ [QUEST.name]: 'Scout the Ford' })}`,
]

// What the pins of one kind say, shortest first to read.
const told = (pins: ReturnType<typeof questPins>, type: string): string[] => pins.filter((p) => p.type === type).map((p) => `${p.area} ${p.x},${p.y} ${p.name}: ${p.quests.join(' + ')}`).sort()
// What Questie shows: icons as quest, area, x, y.
type Icon = [number, number, number, number]
const shown = (icons: { available?: Icon[]; turnin?: Icon[]; objective?: Icon[] }, active: { id: number; targets: string[] }[] = []): Parameters<typeof questPins>[1] => {
  const of = (list: Icon[] = []) => list.map(([quest, area, x, y]) => ({ quest, area, x, y }))
  return { icons: { available: of(icons.available), turnin: of(icons.turnin), objective: of(icons.objective) }, active: active.map((q) => ({ ...q, done: false })) }
}

test("a quest pin carries what each quest gives: XP from QuestieDB's own files, money from the game's cache of quests", () => {
  // The .toc lists the files of XP, Forever's traces after the classic table: a quest in both takes the traces.
  const folder = game([...LINES, `## X-Quest-7-${QUEST.zoneOrSort}: ${b64(12)}`, `## X-Quest-8-${QUEST.zoneOrSort}: ${b64(-61)}`, 'support\\Forever\\QuestXP\\xpDB-classic.lua', 'support\\Forever\\QuestXP\\xpDB-traces.lua'])
  const xp = join(folder, '_forever_', 'Interface', 'AddOns', 'QuestieDB', 'support', 'Forever', 'QuestXP')
  mkdirSync(xp, { recursive: true })
  writeFileSync(join(xp, 'xpDB-classic.lua'), 'QuestXP.db = {\n  [7] = {12, 600}, -- Classic: 12: 600\n  [8] = {3, 100},\n}\n')
  writeFileSync(join(xp, 'xpDB-traces.lua'), 'QuestXP.db[7] = {12, 650}\n')
  // The game's cache: its header, then each quest, the size of its record and the record, whose 13th number is the money.
  const record = (id: number, copper: number): Buffer => {
    const b = Buffer.alloc(8 + 64)
    b.writeUInt32LE(id, 0)
    b.writeUInt32LE(64, 4)
    b.writeUInt32LE(id, 8)
    b.writeInt32LE(copper, 8 + 48)
    return b
  }
  const head = Buffer.alloc(24)
  head.write('TSQW', 0, 'latin1')
  mkdirSync(join(folder, '_forever_', 'Cache', 'WDB', 'enUS'), { recursive: true })
  writeFileSync(join(folder, '_forever_', 'Cache', 'WDB', 'enUS', 'questcache.wdb'), Buffer.concat([head, record(7, 320), record(8, 0)]))
  const db = openQuestie(folder)!
  const pins = questPins(db, shown({ available: [[7, 12, 42.5, 65.25], [8, 40, 10, 20], [10, 40, 61.5, 30]] }), questMoney(folder))
  expect(pins.map((p) => p.rewards)).toEqual([{ '[12] A Parcel for the Miller': { level: 12, xp: 650, copper: 320 } }, { '[3] Rats in the Cellar': { level: 3, xp: 100 } }, undefined])
  // Without the game's cache, the XP alone.
  expect(questPins(db, shown({ available: [[7, 12, 42.5, 65.25]] }))[0]!.rewards).toEqual({ '[12] A Parcel for the Miller': { level: 12, xp: 650 } })
  // The log: each quest with its XP, its header in the game's log where the addon told it, and its zone in QuestieDB
  // (none for a class's quest, -61).
  const log = { ...shown({}, [{ id: 7, targets: [] }, { id: 8, targets: [] }]), heads: { 8: 'Warlock' } }
  expect(questLog(db, log)).toEqual([
    { name: 'A Parcel for the Miller', done: false, zone: 12, level: 12, xp: 650 },
    { name: 'Rats in the Cellar', done: false, head: 'Warlock', level: 3, xp: 100 },
  ])
  // How far each is, as the game words it: not of one ready to hand in.
  const rats = [{ text: 'Cellar Rat: 3/8', done: false }], all = shown({}, [{ id: 7, targets: [] }, { id: 8, targets: [] }]), quests = { ...all, active: all.active.map((q) => ({ ...q, done: q.id === 7 })) }
  expect(questLog(db, quests, { 7: [{ text: 'Parcel: 1/1', done: true }], 8: rats }).map((q) => q.objectives)).toEqual([undefined, rats])
})

test('a pin tells which of its quests are of a dungeon or a raid, and an objective never does', () => {
  const db = openQuestie(game(LINES))!
  const quests = shownFrom({ icons: { a: [7, 12, 4250, 6525, 8, 12, 4250, 6525, 8, 40, 1000, 2000], t: [7, 12, 1000, 1000], o: [7, 12, 2000, 2000] }, d: [7, 'x'] })
  expect(questPins(db, quests).map((p) => [p.type, p.quests.length, p.dungeons])).toEqual([
    ['available', 2, ['[12] A Parcel for the Miller']],
    ['available', 1, undefined],
    ['turnin', 1, ['A Parcel for the Miller']],
    ['objective', 1, undefined],
  ])
  expect(shownFrom({ icons: {} }).dungeons, 'an addon older than this').toBeUndefined()
})

test('an NPC in the places of npc-places.ts stands only there, in that zone, whatever QuestieDB says', () => {
  // The miller moved to zone 99, the warden with no path left; the rat, not in the places, as QuestieDB has it.
  const db = openQuestie(game(LINES), 'enUS', { 101: [99, 12.5, 34.25], 103: [40, 70, 80] })!
  expect(db.places('Npc', 101)).toEqual({ 99: [[12.5, 34.25]] })
  expect(npcSpots(db, 101)).toEqual({ 99: [[12.5, 34.25]] })
  expect(db.get('Npc', 101, NPC.zone)).toBe(99)
  expect(npcSpots(db, 103)).toEqual({ 40: [[70, 80]] })
  expect(db.zoneIndex.Npc.get('12')).toEqual([102])
  expect(db.zoneIndex.Npc.get('99')).toEqual([101])
  expect(db.get('Npc', 101, NPC.name)).toBe('Miller Odo')
  expect(Object.keys(db.places('Npc', 102))).toEqual(['12'])
  // Without them, QuestieDB's own.
  expect(openQuestie(game(LINES), 'enUS', {})!.places('Npc', 101)).toEqual({ 12: [[42.5, 65.25]], 40: [[10, 20]] })
})

test('an NPC with another place in npc-places.ts stands there too, after the places QuestieDB has', () => {
  // The miller in a zone QuestieDB has and in one it lacks; the warden beside the start of the path; the rat untouched.
  const db = openQuestie(game(LINES), 'enUS', {}, { 101: [[12, 70, 71], [99, 12.5, 34.25]], 103: [[40, 70, 80]] })!
  expect(db.places('Npc', 101)).toEqual({ 12: [[42.5, 65.25], [70, 71]], 40: [[10, 20]], 99: [[12.5, 34.25]] })
  expect(db.places('Npc', 103)).toEqual({ 40: [[33.5, 44.5], [70, 80]] })
  expect(npcSpots(db, 103)).toEqual({ 40: [[33.5, 44.5], [70, 80], [33.5, 44.5], [34, 45]] })
  expect(db.zoneIndex.Npc.get('99')).toEqual([101])
  expect(db.places('Npc', 102)[12]).toHaveLength(40)
})

test('an icon of a quest on offer is a pin on the same spot, named after who stands there', () => {
  const db = openQuestie(game(LINES))!
  // Questie shows the miller in one of the two zones he stands in: so does the app, and no more.
  expect(told(questPins(db, shown({ available: [[7, 12, 42.5, 65.25]] })), 'available')).toEqual(['12 42.5,65.25 Miller Odo: [12] A Parcel for the Miller'])
  // One that starts from a thing forty rats drop: Questie draws three, and the app draws those three.
  const key = questPins(db, shown({ available: [[9, 12, 10.5, 20.25], [9, 12, 11.5, 20.25], [9, 12, 12.5, 20.25]] }))
  expect(told(key, 'available')).toEqual(['12 10.5,20.25 Cellar Rat: [5] The Strange Key', '12 11.5,20.25 Cellar Rat: [5] The Strange Key', '12 12.5,20.25 Cellar Rat: [5] The Strange Key'])
  // Nothing of its own: with no icon there is no pin.
  expect(questPins(db, shown({}))).toEqual([])
})

test('an icon Questie moved keeps its place, and is named only when there is no doubt', () => {
  const db = openQuestie(game(LINES))!
  // The miller drawn at the door of a dungeon, in a zone he does not stand in: he is the only giver.
  expect(told(questPins(db, shown({ available: [[7, 1497, 72.41, 11.37]] })), 'available')).toEqual(['1497 72.41,11.37 Miller Odo: [12] A Parcel for the Miller'])
  // Handed in to a creature or to an object, and the icon on neither: the quest names the pin.
  expect(told(questPins(db, shown({ turnin: [[7, 1497, 72.41, 11.37]] })), 'turnin')).toEqual(['1497 72.41,11.37 A Parcel for the Miller: A Parcel for the Miller'])
  expect(told(questPins(db, shown({ turnin: [[7, 12, 50, 50]] })), 'turnin')).toEqual(['12 50,50 Mill Notice Board: A Parcel for the Miller'])
  // A quest QuestieDB does not know still has its pin.
  expect(told(questPins(db, shown({ available: [[9999, 12, 1, 2]] })), 'available')).toEqual(['12 1,2 Quest 9999: Quest 9999'])
})

test('a pin of a quest says which NPC stands on it, for its look in the 3D view', () => {
  const db = openQuestie(game(LINES))!
  const who = (icons: Parameters<typeof shown>[0], active?: Parameters<typeof shown>[1]): (number | undefined)[] => questPins(db, shown(icons, active)).map((p) => p.who)
  expect(who({ available: [[7, 12, 42.5, 65.25]] })).toEqual([101])
  // Moved to the door of a dungeon, the giver is not there; a notice board is nobody; what is to find is not shown so.
  expect(who({ available: [[7, 1497, 72.41, 11.37]] })).toEqual([undefined])
  expect(who({ turnin: [[7, 12, 50, 50]] })).toEqual([undefined])
  expect(who({ objective: [[8, 40, 33, 44]] }, [{ id: 8, targets: ['m_103'] }])).toEqual([undefined])
})

test('an icon of what is still to find is named after the nearest of the things to find', () => {
  const db = openQuestie(game(LINES))!
  const active = [{ id: 8, targets: ['m_103', 'o_900', 'x_1', 'm_99999'] }, { id: 10, targets: [] }]
  // Questie gathers a few places into one icon in their middle: not on anyone, but near someone.
  const pins = questPins(db, shown({ objective: [[8, 12, 49, 51], [8, 40, 33, 44], [10, 40, 61.5, 30]] }, active))
  expect(told(pins, 'objective')).toEqual(['12 49,51 Mill Notice Board: Rats in the Cellar', '40 33,44 Road Warden: Rats in the Cellar', '40 61.5,30 Scout the Ford: Scout the Ford'])
  // Two quests with an icon on the same spot are one pin that names both.
  const two = questPins(db, shown({ objective: [[8, 40, 33, 44], [10, 40, 33, 44]] }, [{ id: 8, targets: ['m_103'] }, { id: 10, targets: ['m_103'] }]))
  expect(told(two, 'objective')).toEqual(['40 33,44 Road Warden: Rats in the Cellar + Scout the Ford'])
  // Their page on Wowhead (M28-F3): what stands there for what is to find; the quest for a giver or a hand-in of one quest,
  // who stands there for one of more; nothing for a place with no one named.
  expect(pins.map((p) => p.wowhead)).toEqual([{ kind: 'object', id: 900 }, { kind: 'npc', id: 103 }, undefined])
  expect(two[0]!.wowhead).toEqual({ kind: 'npc', id: 103 })
  expect(questPins(db, shown({ available: [[7, 12, 42.5, 65.25]] }))[0]!.wowhead).toEqual({ kind: 'quest', id: 7 })
  expect(questPins(db, shown({ turnin: [[7, 12, 50, 50], [10, 12, 50, 50]] }))[0]!.wowhead).toEqual({ kind: 'object', id: 900 })
})

test('who offers a service is pinned where they stand, and so are ore and herbs', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Npc-105-S: ${b64({ [NPC.name]: 'Smith Hale', [NPC.friendly]: 'AH', [NPC.sub]: 'Armorer', [NPC.flags]: 4 + 16384 })}`,
    `## X-Npc-105-${NPC.spawns}: ${b64({ 40: [[55, 45]] })}`,
    // With a service, but friendly to no side: not for a player.
    `## X-Npc-106-S: ${b64({ [NPC.name]: 'Bandit Fence', [NPC.flags]: 4 })}`,
    `## X-Npc-106-${NPC.spawns}: ${b64({ 40: [[1, 1]] })}`,
    `## X-Object-901-S: ${b64({ [OBJECT.name]: 'Copper Vein' })}`,
    `## X-Object-901-${OBJECT.spawns}: ${b64({ 12: [[30, 30], [31, 32]] })}`,
    `## X-Object-902-S: ${b64({ [OBJECT.name]: 'Peacebloom' })}`,
    `## X-Object-902-${OBJECT.spawns}: ${b64({ 40: [[70, 70]] })}`,
    `## X-Item-60-S: ${b64({ [ITEM.name]: 'Copper Shortsword' })}`,
    `## X-Item-60-${ITEM.vendors}: ${b64([105])}`,
  ]))!
  // A vendor or a trainer carries its number for its panel, and a vendor what it sells. Fishing and the new zones have their own tests.
  expect(fixedPins(db).filter((p) => !p.layers.includes('fishing') && (p.area === 12 || p.area === 40))).toEqual([
    // Miller Odo sells (flags 4) in the two zones he stands in; the place inside an instance is left out.
    { area: 12, x: 42.5, y: 65.25, name: 'Miller Odo', layers: ['vendors'], side: 'A', who: 101, npc: 101 },
    { area: 40, x: 10, y: 20, name: 'Miller Odo', layers: ['vendors'], side: 'A', who: 101, npc: 101 },
    { area: 40, x: 55, y: 45, name: 'Smith Hale', sub: 'Armorer', layers: ['vendors', 'repair'], side: 'AH', who: 105, npc: 105, sells: [60] },
    { area: 12, x: 30, y: 30, name: 'Copper Vein', layers: ['ore'], kind: 'copper', need: 1 },
    { area: 12, x: 31, y: 32, name: 'Copper Vein', layers: ['ore'], kind: 'copper', need: 1 },
    { area: 40, x: 70, y: 70, name: 'Peacebloom', layers: ['herbs'], kind: 'Peacebloom', need: 1 },
  ])
})

test('one the players saw selling is a vendor with what they saw, whatever flags QuestieDB gives it', () => {
  const db = openQuestie(game([
    ...LINES,
    // 4224: an inn and an auction house, as QuestieDB has Captain Dirgehammer.
    `## X-Npc-107-S: ${b64({ [NPC.name]: 'Captain Vane', [NPC.friendly]: 'A', [NPC.flags]: 4224 })}`,
    `## X-Npc-107-${NPC.spawns}: ${b64({ 40: [[5, 5]] })}`,
    `## X-Item-60-S: ${b64({ [ITEM.name]: 'Copper Shortsword' })}`,
    `## X-Item-60-${ITEM.vendors}: ${b64([107])}`,
  ]))!
  const vane = (seen: Record<number, number[]>): unknown => fixedPins(db, seen).find((p) => p.name === 'Captain Vane')
  expect(vane({ 107: [61] })).toEqual({ area: 40, x: 5, y: 5, name: 'Captain Vane', layers: ['vendors'], side: 'A', who: 107, npc: 107, sells: [60, 61] })
  expect(vane({})).toEqual({ area: 40, x: 5, y: 5, name: 'Captain Vane', layers: ['inn', 'auction'], side: 'A', who: 107, sells: [60] })
})

test('one whose trainer window the players saw is a trainer too, beside what QuestieDB says; not one friendly to no side', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Npc-3191-S: ${b64({ [NPC.name]: 'Cook Torka', [NPC.friendly]: 'H', [NPC.flags]: 2 })}`,
    `## X-Npc-3191-${NPC.spawns}: ${b64({ 14: [[51, 42]] })}`,
    `## X-Npc-244512-S: ${b64({ [NPC.name]: 'Ortak Lomgok', [NPC.friendly]: 'H', [NPC.sub]: 'Innkeeper', [NPC.flags]: 132 })}`,
    `## X-Npc-244512-${NPC.spawns}: ${b64({ 616: [[13, 53]] })}`,
    `## X-Npc-11557-S: ${b64({ [NPC.name]: 'Meilosh', [NPC.flags]: 23 })}`,
    `## X-Npc-11557-${NPC.spawns}: ${b64({ 361: [[66, 3]] })}`,
  ]))!
  const pins = fixedPins(db)
  expect(pins.find((p) => p.npc === 3191)).toMatchObject({ area: 14, layers: ['trainers'], trains: 'Cooking' })
  expect(pins.find((p) => p.npc === 244512)).toMatchObject({ layers: ['vendors', 'inn', 'trainers'], trains: 'Cooking' })
  expect(pins.some((p) => p.npc === 11557)).toBe(false)
  expect(search(db, searchIndex(db), 'cooking apprentice', 12, doerIndex(db)).map((f) => f.name)).toEqual(expect.arrayContaining(['Cook Torka', 'Ortak Lomgok']))
})

test('fishing pools and catches are pinned from GatherLite, named by QuestieDB where it has them', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Object-${POOL_GROUPS.oily.objects[0]}-S: ${b64({ [OBJECT.name]: 'Banc de Bouche-noire huileux' })}`,
    `## X-Item-6358-S: ${b64({ [ITEM.name]: 'Bouche-noire huileux' })}`,
  ]))!
  const pins = fixedPins(db).filter((p) => p.layers.includes('fishing')), pools = pins.filter((p) => p.kind), catches = pins.filter((p) => p.caught)
  expect(pools.length).toBe(POOLS.length)
  expect(pools.find((p) => p.kind === 'oily')!.name).toBe('Banc de Bouche-noire huileux')
  // QuestieDB without the object: the English name.
  expect(pools.find((p) => p.kind === 'wreckage')!.name).toBe('Floating Wreckage')
  // Every catch is on a pin, its fish named as QuestieDB has it, else in English.
  expect(catches.reduce((n, p) => n + p.caught!.reduce((m, [, , count]) => m + count, 0), 0)).toBe(CATCHES.reduce((n, c) => n + c.slice(3).reduce((m, v, i) => m + (i % 2 ? v : 0), 0), 0))
  const oily = catches.find((p) => p.caught!.some(([item]) => item === 6358))!
  expect(oily.caught!.find(([item]) => item === 6358)![1]).toBe('Bouche-noire huileux')
  expect(catches.flatMap((p) => p.caught!).find(([item]) => item === 6291)![1]).toBe('Raw Brilliant Smallfish')
  // The pools of a place: wreckage and debris first, so that a school is drawn over them.
  const first = (group: string): number => pools.findIndex((p) => p.kind === group)
  expect(first('wreckage')).toBeLessThan(first('oily'))
  expect(first('debris')).toBeLessThan(first('firefin'))
  // What GatherLite calls a battered chest is a school of Firefin Snapper.
  expect(pools.find((p) => p.kind === 'firefin')!.name).toBe('Firefin Snapper School')
})

test('ore and herbs of the new zones that QuestieDB lacks are pinned beside those it has, none twice', () => {
  const table = [[1735, 'Iron Deposit', 40, 10, 10, 20, 20, 30, 30], [2046, 'Goldthorn', 40, 10, 10], [1, 'Mill Sack', 40, 5, 5]] as const
  const has: FixedPin[] = [
    { area: 40, x: 10.2, y: 10.1, name: 'Eisenvorkommen', layers: ['ore'], kind: 'iron', need: 125 },
    { area: 40, x: 20.3, y: 20, name: 'Goldader', layers: ['ore'], kind: 'gold', need: 155 },
    { area: 12, x: 30, y: 30, name: 'Eisenvorkommen', layers: ['ore'], kind: 'iron', need: 125 },
  ]
  expect(morePlaces(has, (id, english) => (id === 1735 ? 'Eisenvorkommen' : english), table)).toEqual([
    // The first place is QuestieDB's own; the second is that of its gold vein, to be one pin with it.
    { area: 40, x: 20.3, y: 20, name: 'Eisenvorkommen', layers: ['ore'], kind: 'iron', need: 125 },
    { area: 40, x: 30, y: 30, name: 'Eisenvorkommen', layers: ['ore'], kind: 'iron', need: 125 },
    { area: 40, x: 10, y: 10, name: 'Goldthorn', layers: ['herbs'], kind: 'Goldthorn', need: 170 },
  ])
})

test('the table of the new zones holds only ore and herbs the map knows, in Riverglades too', () => {
  const pins = morePlaces([], (_, english) => english)
  expect(GATHER_PLACES.every(([, english, , ...at]) => resourceOf(english)?.kind && at.length % 2 === 0 && at.every((v) => v >= 0 && v <= 100))).toBe(true)
  expect([...new Set(pins.map((p) => p.area))].sort()).toEqual([16591, 16593, 16651, 616])
  for (const layer of ['ore', 'herbs']) expect(pins.filter((p) => p.area === 16591 && p.layers[0] === layer).length).toBeGreaterThan(100)
})

test('the footlockers a rogue opens are pinned once each, named by QuestieDB where it has them, with the skill where it is known', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Object-179498-S: ${b64({ [OBJECT.name]: 'Scharlachrote Truhe' })}`,
    `## X-Object-179498-${OBJECT.spawns}: ${b64({ 139: [[67.4, 71.55]] })}`,
  ]))!
  const pins = fixedPins(db).filter((p) => p.layers.includes('lockpicking'))
  expect([...new Set(pins.map((p) => p.kind))].sort()).toEqual(['Battered Footlocker', "Buccaneer's Strongbox", 'Dented Footlocker', 'Mossy Footlocker', 'Practice Lockbox', 'Scarlet Footlocker', 'Waterlogged Footlocker'])
  expect(pins.length).toBe(LOCK_PLACES.reduce((n, [, , , , ...at]) => n + at.length / 2, 0))
  expect(new Set(pins.map((p) => `${p.kind} ${p.area} ${p.x} ${p.y}`)).size).toBe(pins.length)
  expect(pins.find((p) => p.kind === 'Scarlet Footlocker')).toEqual({ area: 139, x: 67.4, y: 71.55, name: 'Scharlachrote Truhe', layers: ['lockpicking'], kind: 'Scarlet Footlocker', need: 250 })
  expect(pins.find((p) => p.kind === 'Practice Lockbox')).toMatchObject({ area: 44, name: 'Practice Lockbox', need: 1 })
  expect(pins.some((p) => 'need' in p && !p.need)).toBe(false)
  expect(LOCK_PLACES.every(([, , , , ...at]) => at.length % 2 === 0 && at.every((v) => v >= 0 && v <= 100))).toBe(true)
})

test('with the game in another language, ore and herbs are still told by their English names and shown by the translated ones', () => {
  const zipped = (v: unknown): string => deflateSync(enc(v)).toString('base64')
  const db = openQuestie(
    game([
      ...LINES,
      `## X-Object-901-S: ${b64({ [OBJECT.name]: 'Copper Vein' })}`,
      `## X-Object-901-${OBJECT.spawns}: ${b64({ 12: [[30, 30]] })}`,
      `## X-Object-902-S: ${b64({ [OBJECT.name]: 'Peacebloom' })}`,
      `## X-Object-902-${OBJECT.spawns}: ${b64({ 40: [[70, 70]] })}`,
      `## X-Object-IDS: ${zipped([901, 902])}`,
      `## X-l10n-frFR-Object: ${zipped([['Filon de cuivre', 'Pacifique']])}`,
    ]),
    'frFR',
  )!
  expect(fixedPins(db).filter((p) => (p.layers[0] === 'ore' || p.layers[0] === 'herbs') && (p.area === 12 || p.area === 40))).toEqual([
    { area: 12, x: 30, y: 30, name: 'Filon de cuivre', layers: ['ore'], kind: 'copper', need: 1 },
    { area: 40, x: 70, y: 70, name: 'Pacifique', layers: ['herbs'], kind: 'Peacebloom', need: 1 },
  ])
})

test('what a trainer teaches and a vendor sells is told by its English title, also with the game in another language', () => {
  const zipped = (v: unknown): string => deflateSync(enc(v)).toString('base64')
  const db = openQuestie(
    game([
      ...LINES,
      `## X-Npc-108-S: ${b64({ [NPC.name]: 'Brother Hale', [NPC.friendly]: 'A', [NPC.sub]: 'Paladin Trainer', [NPC.flags]: 16 })}`,
      `## X-Npc-108-${NPC.spawns}: ${b64({ 40: [[5, 5]] })}`,
      `## X-Npc-109-S: ${b64({ [NPC.name]: 'Baker Hale', [NPC.friendly]: 'A', [NPC.sub]: 'Baker', [NPC.flags]: 4 })}`,
      `## X-Npc-109-${NPC.spawns}: ${b64({ 40: [[6, 6]] })}`,
      `## X-Npc-IDS: ${zipped([108, 109])}`,
      `## X-l10n-frFR-Npc: ${zipped([['Frère Hale', 'Hale'], ['Maître des paladins', 'Boulanger']])}`,
    ]),
    'frFR',
  )!
  expect(fixedPins(db).find((p) => p.npc === 108)).toEqual({ area: 40, x: 5, y: 5, name: 'Frère Hale', sub: 'Maître des paladins', layers: ['trainers'], side: 'A', who: 108, npc: 108, trains: 'PALADIN' })
  expect(fixedPins(db).find((p) => p.npc === 109)).toEqual({ area: 40, x: 6, y: 6, name: 'Hale', sub: 'Boulanger', layers: ['vendors'], side: 'A', who: 109, npc: 109, goods: 'food' })
})

test('the search finds NPCs, quests and items by name, each on a place of the map', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Npc-105-S: ${b64({ [NPC.name]: 'Smith Hale', [NPC.sub]: 'Armorer', [NPC.zone]: 40 })}`,
    `## X-Npc-105-${NPC.spawns}: ${b64({ 12: [[1, 2]], 40: [[55, 45]] })}`,
    // The same name twice: the first has no place, the second has.
    `## X-Npc-106-S: ${b64({ [NPC.name]: 'Cellar Ghost' })}`,
    `## X-Npc-107-S: ${b64({ [NPC.name]: 'Cellar Ghost' })}`,
    `## X-Npc-107-${NPC.spawns}: ${b64({ 12: [[9, 9]] })}`,
    `## X-Item-55-S: ${b64({ [ITEM.name]: 'Strange Key' })}`,
    `## X-Item-56-S: ${b64({ [ITEM.name]: 'Smithing Hammer' })}`,
    `## X-Item-56-${ITEM.vendors}: ${b64([105])}`,
    `## X-Item-56-${ITEM.npcDrops}: ${b64([102])}`,
    `## X-Item-57-S: ${b64({ [ITEM.name]: 'Mill Notice' })}`,
    `## X-Item-57-${ITEM.objectDrops}: ${b64([900])}`,
    `## X-Item-58-S: ${b64({ [ITEM.name]: 'Key to Nowhere' })}`,
    // Sold by two, one of whom has no place: three have it on the list.
    `## X-Npc-108-S: ${b64({ [NPC.name]: 'Fletcher Ann', [NPC.friendly]: 'H' })}`,
    `## X-Npc-108-${NPC.spawns}: ${b64({ 40: [[70, 30]] })}`,
    `## X-Item-59-S: ${b64({ [ITEM.name]: 'Rough Arrow' })}`,
    `## X-Item-59-${ITEM.vendors}: ${b64([105, 106, 108])}`,
  ]))!
  const index = searchIndex(db)
  const told = (typed: string): string[] => search(db, index, typed).map((f) => `${f.kind} ${f.name} (${f.note}) ${f.area} ${f.x},${f.y}`)
  // An NPC in the zone that is its own, whatever the case of what was typed.
  expect(told('smith h')).toEqual(['npc Smith Hale (Armorer) 40 55,45'])
  // Names that start with what was typed first, then the ones with a word that does. No place, no result.
  expect(told('cellar'), 'the quest of that name is taken from nobody: it has no place').toEqual(['npc Cellar Rat (NPC) 12 10.5,20.25', 'npc Cellar Ghost (NPC) 12 9,9'])
  // A quest where it is taken.
  expect(told('parcel')).toEqual(['quest A Parcel for the Miller (Quest, level 12, from Miller Odo) 12 42.5,65.25'])
  // An item on who sells it before who drops it; on what holds it; one nobody has is not found.
  expect(told('smithing')).toEqual(['item Smithing Hammer (Sold by Smith Hale) 40 55,45'])
  expect(told('strange key')).toEqual(['item Strange Key (Dropped by Cellar Rat) 12 10.5,20.25'])
  expect(told('mill n')).toEqual(['item Mill Notice (Found in Mill Notice Board) 12 50,50'])
  // An item with more than one seller is on each of them, for the window to show the nearest that serve the character.
  expect(search(db, index, 'rough').map((f) => `${f.name} (${f.note}) ${f.does} ${f.side} ${f.area} ${f.x},${f.y}`)).toEqual(['Rough Arrow (Sold by Smith Hale) true undefined 40 55,45', 'Rough Arrow (Sold by Fletcher Ann) true H 40 70,30'])
  expect(told('nowhere')).toEqual([])
  // Each with its page on Wowhead (M28-F3).
  expect(['smith h', 'parcel', 'smithing'].map((typed) => search(db, index, typed)[0]!.wowhead)).toEqual([{ kind: 'npc', id: 105 }, { kind: 'quest', id: 7 }, { kind: 'item', id: 56 }])
  expect(told('  ')).toEqual([])
  expect(search(db, index, 'e', 3)).toHaveLength(3)
})

test('a pin of what is still to find carries how far its quests are, as the game words them; one to take or hand in does not', () => {
  const db = openQuestie(game(LINES))!
  const far = progressFrom({ q: [[8, 'Cellar Rat slain: 3/10', 0, 'Rat Tail: 5/5', 1], [7, '', 0], ['x', 'nonsense', 0], [10]] })
  expect(far).toEqual({ 8: [{ text: 'Cellar Rat slain: 3/10', done: false }, { text: 'Rat Tail: 5/5', done: true }] })
  const pins = questPins(db, shown({ objective: [[8, 40, 33, 44], [10, 40, 61.5, 30]], turnin: [[8, 12, 42.5, 65.25]] }, [{ id: 8, targets: ['m_103'] }, { id: 10, targets: [] }]), new Map(), far)
  expect(pins.find((p) => p.name === 'Road Warden')!.objectives).toEqual({ 'Rats in the Cellar': far[8] })
  expect(pins.filter((p) => p.objectives).length).toBe(1)
  // An addon older than this sends none: the pins are as before.
  expect(progressFrom(undefined)).toEqual({})
})

test('what comes off the strip is checked before it is used', () => {
  const told = shownFrom({
    icons: { a: [6, 12, 2423, 7446, 64, 40, 5650, 4725], t: [12, 12, 4210, 'x'], o: [102, 40, 4400] },
    active: [{ id: 12, done: true, targets: ['m_5', 7] }, { id: 'no' }, null],
  })
  expect(told).toEqual({
    icons: { available: [{ quest: 6, area: 12, x: 24.23, y: 74.46 }, { quest: 64, area: 40, x: 56.5, y: 47.25 }], turnin: [], objective: [] },
    active: [{ id: 12, done: true, targets: ['m_5'] }],
  })
  const nothing = { icons: { available: [], turnin: [], objective: [] }, active: [] }
  expect(shownFrom(undefined)).toEqual(nothing)
  expect(shownFrom('nonsense')).toEqual(nothing)
  // What an addon older than the icons sent: no pins, and no fault.
  expect(shownFrom({ available: [6, 64], items: true, active: [] })).toEqual(nothing)
  // What each objective asks for: a letter each, in their order. A letter not known, or none, leaves the icon without.
  expect(shownFrom({ icons: { o: [1, 40, 100, 200, 2, 40, 300, 400, 3, 40, 500, 600, 4, 40, 700, 800], k: 'sl?' } }).icons.objective.map((i) => i.kind)).toEqual(['slay', 'loot', undefined, undefined])
})

test('values come back as QuestieDB wrote them', () => {
  const value = { 1: 'Zoë', 2: [1, 23, 24, 300, -5], 3: [42.5, null, true, false], 4: { 7: [[1.25, 2]] } }
  expect(cbor(enc(value))).toEqual(value)
  expect(cbor(Buffer.from('gYEZAzc=', 'base64'))).toEqual([[823]])
  expect(cbor(Buffer.from([0xf9, 0x3e, 0x00]))).toBe(1.5) // a half-size float
  // A Lua string comes as bytes, and they are UTF-8: Хоггер.
  const bytes = Buffer.from('Хоггер')
  expect(cbor(Buffer.concat([Buffer.from([0x40 + bytes.length]), bytes]))).toBe('Хоггер')
  expect(() => cbor(Buffer.from([0x82, 0x01]))).toThrow()
})

test('with QuestieDB in the game folder, quests, NPCs and objects are read with their places', () => {
  const db = openQuestie(game(LINES))!
  expect(db.version).toBe('1.2.3')
  expect(db.ids).toEqual({ Quest: [7, 8, 9, 10], Npc: [101, 102, 103], Object: [900], Item: [] })
  // A scalar from the row of scalars, a table from its own line, a field that is not there.
  expect(db.get('Quest', 7, QUEST.name)).toBe('A Parcel for the Miller')
  expect(db.get('Quest', 7, QUEST.finishedBy)).toEqual([[102], [900]])
  expect(db.get('Quest', 8, QUEST.startedBy)).toBeUndefined()
  expect(db.get('Item', 55, ITEM.npcDrops)).toEqual([102])

  expect(db.places('Npc', 101)).toEqual({ 12: [[42.5, 65.25]], 40: [[10, 20]] })
  expect(db.places('Npc', 102)[12]).toHaveLength(40)
  expect(db.places('Npc', 103)).toEqual({ 40: [[33.5, 44.5]] })
  expect(db.places('Object', 900)).toEqual({ 12: [[50, 50]] })
  expect(db.zoneIndex.Npc.get('12')).toEqual([101, 102])
  expect(db.zoneIndex.Npc.get('40')).toEqual([101, 103])
  expect(db.zoneIndex.Object.get('12')).toEqual([900])
})

// Zone 1 is Dun Morogh. A Lua table whose keys are 1, or 1 and 2, is written as a list, not as a map.
test('a place in zone 1 is read in zone 1, though QuestieDB writes its zones as a list there', () => {
  const db = openQuestie(
    game([
      ...LINES,
      `## X-Npc-110-S: ${b64({ [NPC.name]: 'Innkeeper Belm', [NPC.friendly]: 'A', [NPC.flags]: 128 })}`,
      `## X-Npc-110-${NPC.spawns}: ${b64([[[47.38, 52.52]]])}`,
      `## X-Npc-111-S: ${b64({ [NPC.name]: 'Border Guard' })}`,
      `## X-Npc-111-${NPC.spawns}: ${b64([[[80, 50]], [[5, 50]]])}`,
      `## X-Npc-112-S: ${b64({ [NPC.name]: 'Mountaineer' })}`,
      `## X-Npc-112-${NPC.waypoints}: ${b64([[[[30.5, 40.5], [31, 41]]]])}`,
      `## X-Object-910-S: ${b64({ [OBJECT.name]: 'Copper Vein' })}`,
      `## X-Object-910-${OBJECT.spawns}: ${b64([[[60, 61]]])}`,
      `## X-Quest-10-${QUEST.triggerEnd}: ${b64(['Scout the pass', [[[70, 71]]]])}`,
    ]),
  )!
  expect(db.places('Npc', 110)).toEqual({ 1: [[47.38, 52.52]] })
  expect(db.places('Npc', 111)).toEqual({ 1: [[80, 50]], 2: [[5, 50]] })
  expect(db.places('Npc', 112)).toEqual({ 1: [[30.5, 40.5]] })
  expect(db.places('Object', 910)).toEqual({ 1: [[60, 61]] })
  expect(db.zoneIndex.Npc.get('1')).toEqual([110, 111, 112])
  expect(db.zoneIndex.Npc.has('0')).toBe(false)
  expect(fixedPins(db).filter((p) => p.area < 100 && (p.name === 'Innkeeper Belm' || p.name === 'Copper Vein')).map((p) => p.area)).toEqual([1, 1])
  expect(shownFromLog(db, [{ id: 10, done: false, objectives: [] }]).icons.objective).toEqual([{ quest: 10, area: 1, x: 70, y: 71, kind: 'event' }])
})

test('who sells an item, turned round: what each NPC sells', () => {
  const sells = (id: number, name: string, npcs: number[]): string[] => [`## X-Item-${id}-S: ${b64({ [ITEM.name]: name })}`, `## X-Item-${id}-${ITEM.vendors}: ${b64(npcs)}`]
  const db = openQuestie(game([...LINES, ...sells(56, 'Fresh Bread', [101, 103]), ...sells(57, 'Mild Spices', [101]), `## X-Item-58-S: ${b64({ [ITEM.name]: 'Rat Tail' })}`]))!
  expect(shops(db, {})).toEqual(new Map([[101, [56, 57]], [103, [56]]]))
  // What the players saw a vendor sell is added: once, to one QuestieDB knows as a vendor or not.
  expect(shops(db, { 101: [57, 58], 104: [58] })).toEqual(new Map([[101, [56, 57, 58]], [103, [56]], [104, [58]]]))
})

test('without QuestieDB there is nothing to read, and that is not a fault', () => {
  expect(openQuestie(mkdtempSync(join(tmpdir(), 'twinmap-no-questie-')))).toBeNull()
  expect(openQuestie(game(['## X-Mode: baked'])), 'a QuestieDB with no quests in it').toBeNull()
})

test('a value that cannot be read is a value that is not there', () => {
  const db = openQuestie(game([...LINES, '## X-Npc-104-S: !!!not base64 cbor', `## X-Npc-104-${NPC.spawns}: /w==`]))!
  expect(db.get('Npc', 104, NPC.name)).toBeUndefined()
  expect(db.places('Npc', 104)).toEqual({})
  expect(db.get('Quest', 7, QUEST.level)).toBe(12)
})

// The player's own QuestieDB, when TWINMAP_QUESTIE names a game folder: how long it takes to open.
test.skipIf(!process.env.TWINMAP_QUESTIE)('the real QuestieDB opens in under two seconds', () => {
  const started = performance.now()
  const db = openQuestie(process.env.TWINMAP_QUESTIE!)!
  const ms = performance.now() - started
  console.log(`QuestieDB ${db.version}: ${db.ids.Quest.length} quests, ${db.ids.Npc.length} NPCs, ${db.ids.Object.length} objects, ${db.zoneIndex.Npc.size} zones, ${Math.round(ms)} ms`)
  expect(db.get('Quest', db.ids.Quest[0]!, QUEST.name)).toBeTypeOf('string')
  expect(ms).toBeLessThan(2000)
})

test('the search finds who does what was typed, whatever they are called', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Npc-201-S: ${b64({ [NPC.name]: 'Shaina Fuller', [NPC.sub]: 'First Aid Trainer', [NPC.friendly]: 'A', [NPC.flags]: 16 })}`,
    `## X-Npc-201-${NPC.spawns}: ${b64({ 12: [[43, 66]] })}`,
    `## X-Npc-202-S: ${b64({ [NPC.name]: 'Arnok', [NPC.sub]: 'First Aid Trainer', [NPC.friendly]: 'H', [NPC.flags]: 16 })}`,
    `## X-Npc-202-${NPC.spawns}: ${b64({ 40: [[5, 6]] })}`,
    // No title under the name: found by the service alone.
    `## X-Npc-203-S: ${b64({ [NPC.name]: 'Dungar Longdrink', [NPC.friendly]: 'A', [NPC.flags]: 8 })}`,
    `## X-Npc-203-${NPC.spawns}: ${b64({ 12: [[71, 72]] })}`,
    // Friendly to nobody, and one that does nothing: neither is found so.
    `## X-Npc-204-S: ${b64({ [NPC.name]: 'Defias Medic', [NPC.sub]: 'First Aid Trainer', [NPC.flags]: 16 })}`,
    `## X-Npc-204-${NPC.spawns}: ${b64({ 12: [[1, 1]] })}`,
    `## X-Npc-205-S: ${b64({ [NPC.name]: 'First Mate Aid', [NPC.friendly]: 'A' })}`,
    `## X-Npc-205-${NPC.spawns}: ${b64({ 12: [[2, 2]] })}`,
  ]))!
  const index = searchIndex(db), doers = doerIndex(db)
  const told = (typed: string): string[] => search(db, index, typed, 12, doers).filter((f) => f.does).map((f) => `${f.name} (${f.note}) ${f.side} ${f.area} ${f.x},${f.y}`)
  expect(told('first aid')).toEqual(['Shaina Fuller (First Aid Trainer) A 12 43,66', 'Arnok (First Aid Trainer) H 40 5,6'])
  expect(told('Trainer FIRST')).toHaveLength(2)
  expect(told('flight')).toEqual(['Dungar Longdrink (flight) A 12 71,72'])
  // Too little typed to mean a trade.
  expect(told('fi')).toEqual([])
  // By name it is still found as before.
  expect(search(db, index, 'first mate', 12, doers).map((f) => f.name)).toEqual(['First Mate Aid'])
})

test('without Questie the pins of the log are made here: where to hand in what is done, where to find what is still asked for', () => {
  const db = openQuestie(game([
    ...LINES,
    // A quest that asks for a creature, an object and an item the rats drop; and one to do at a place.
    `## X-Quest-20-S: ${b64({ [QUEST.name]: 'Three Things' })}`,
    `## X-Quest-20-${QUEST.objectives}: ${b64([[[103, null, 0]], [[900, null, 0]], [[55, null, 0]]])}`,
    `## X-Quest-10-${QUEST.triggerEnd}: ${b64(['Scout the ford', { 40: [[61.5, 53.25]] }])}`,
  ]))!
  // As the addon sends it: the creature is done, the object and the item are not.
  const log = logFrom({ log: [{ id: 7, done: true, o: [1, 1] }, { id: 10, done: false, o: [0, 0] }, { id: 20, done: false, o: [1, 1, 2, 0, 3, 0] }] })!
  const shown = shownFromLog(db, log)
  expect(shown.icons.available).toEqual([])
  // Handed in to the rats or at the board: the rats stand in forty places a unit apart, shown four units apart.
  expect(shown.icons.turnin.filter((i) => i.x === 50)).toEqual([{ quest: 7, area: 12, x: 50, y: 50 }])
  expect(shown.icons.turnin.map((i) => i.x).slice(0, 3)).toEqual([10.5, 14.5, 18.5])
  expect(shown.icons.turnin.length).toBe(11)
  // The place to scout; the board and the rats that drop the key, not the creature already done.
  expect(shown.icons.objective.filter((i) => i.quest === 10)).toEqual([{ quest: 10, area: 40, x: 61.5, y: 53.25, kind: 'event' }])
  expect(shown.active.find((q) => q.id === 20)).toEqual({ id: 20, done: false, targets: ['o_900', 'm_102'] })
  const pins = questPins(db, shown)
  expect(pins.find((p) => p.type === 'objective' && p.x === 50)).toMatchObject({ area: 12, kind: 'object', name: 'Mill Notice Board', quests: ['Three Things'] })
  expect(pins.some((p) => p.type === 'objective' && p.name === 'Road Warden'), 'the creature is done').toBe(false)
  expect(questLog(db, shown)).toEqual([{ name: 'A Parcel for the Miller', done: true }, { name: 'Scout the Ford', done: false }, { name: 'Three Things', done: false }])
  // The objectives off in Questie: the addon sends the log beside its icons, and they are placed as without it. Its other icons stay.
  const off = shownFrom({ icons: { a: [7, 12, 100, 200], t: [], o: [20, 12, 300, 400] }, active: [{ id: 20, done: false, targets: ['o_900', 'm_102'] }], log: [{ id: 20, done: false, o: [1, 1, 2, 0, 3, 0] }] })
  expect(withLog(db, off).icons).toEqual({ available: [{ quest: 7, area: 12, x: 1, y: 2 }], turnin: [], objective: shown.icons.objective.filter((i) => i.quest === 20) })
  expect(withLog(db, shownFrom({ icons: { o: [20, 12, 300, 400] }, active: [] })).icons.objective, 'on in Questie: its own icons').toEqual([{ quest: 20, area: 12, x: 3, y: 4 }])
  // A game that tells no objectives: everything the quest asks for is shown. No section at all: Questie is running.
  expect(shownFromLog(db, logFrom({ log: [{ id: 20, done: false, o: [] }] })!).active[0]!.targets).toEqual(['m_103', 'o_900', 'm_102'])
  expect(logFrom(undefined)).toBeNull()
  expect(logFrom({ log: {} })).toEqual([])
})

// The player's game and its QuestieDB: what a vendor sells at what price, the server's rows of
// ItemSparse over the game's own. Prices as the trial of 17 November 2026 read them (design/vendors).
const real = gameFolderFrom([registryInstallPath()])
// The names are the game's, where QuestieDB has some of its own (Flagon of Mead).
test.skipIf(!real)('the innkeeper of Ironforge sells his 17 goods at the prices of the game, and an item only the server knows has its price', () => {
  const db = openQuestie(real!)!
  const caches = join(real!, '_forever_', 'Cache', 'ADB')
  const sent = readdirSync(caches).map((language) => join(caches, language, 'DBCache.bin')).filter((f) => existsSync(f)).map((f) => readFileSync(f))
  const files = openClientFiles(real!, sentKeys(real!))
  const facts = itemFacts(gameItemRows(files, sent)!)
  const sold = shops(db)
  const firebrew = shopRows(sold.get(5111)!, facts).map((r) => `${r.name} ${r.buy}/${r.perBuy}`)
  expect(firebrew).toEqual([
    'Bottle of Dalaran Noir 50/1', 'Cured Ham Steak 2000/5', 'Flagon of Dwarven Honeymead 1500/1', 'Flask of Stormwind Tawny 150/1', 'Haunch of Meat 125/5', 'Ice Cold Milk 125/5',
    'Jug of Badlands Bourbon 2000/1', 'Melon Juice 500/5', 'Moonberry Juice 2000/5', 'Morning Glory Dew 4000/5', 'Mutton Chop 500/5', 'Refreshing Spring Water 25/5',
    'Roasted Quail 4000/5', 'Skin of Dwarven Stout 120/1', 'Sweet Nectar 1000/5', 'Tough Jerky 25/5', 'Wild Hog Shank 1000/5',
  ])
  // Thunderfury: item level, level asked for, worn in one hand, one to a stack. Linen Cloth: 20 to a stack.
  expect(facts[19019]!.slice(8)).toEqual([80, 60, 13, 1])
  expect(facts[2589]![11]).toBe(20)
  // Pristine Scorpid Leggings and Pylon Poker, whose rows have no price: the game works it out (item-price.ts), as Wowhead has it.
  expect([facts[252606]![2], facts[287046]![2]]).toEqual([42548, 67773])
  // Toxic Skullcap, from Tawny Grisette: the game has no row of it, the server sent one.
  expect(itemFacts(gameItemRows(files, [])!)[281246]).toBeUndefined()
  expect(shopRows(sold.get(4554)!, facts).find((r) => r.id === 281246)).toEqual({ id: 281246, name: 'Toxic Skullcap', quality: expect.any(Number), buy: 150, perBuy: 1 })
  // A game in Russian with the cache of English only: the game's own names in Russian, and the server's English row for
  // the item only it knows, rather than nothing. (Skipped where the PC holds no Russian.)
  const russian = itemFacts(gameItemRows(openClientFiles(real!, sentKeys(real!), 'ruRU'), [], sent)!)
  if (russian[2589]![0] !== 'Linen Cloth') {
    expect(russian[2589]![0]).toBe('Льняной материал')
    expect(russian[281246]![0]).toBe('Toxic Skullcap')
  }
}, 120_000)

// The names QuestieDB keeps in other languages, for a game in one of them. (Needs the player's QuestieDB.)
test.skipIf(!real)('quests, NPCs, objects and items are named in the language of the game, English where QuestieDB has none', () => {
  const english = openQuestie(real!, 'enUS')!, russian = openQuestie(real!, 'ruRU')!, korean = openQuestie(real!, 'koKR')!
  expect(english.get('Npc', 448, NPC.name)).toBe('Hogger')
  expect(russian.get('Npc', 448, NPC.name)).toMatch(/^[А-Яа-я ]+$/)
  expect(korean.get('Npc', 448, NPC.name)).toMatch(/[가-힣]/)
  // Every quest named in English has a name in Russian, its own or failing that the English one; most have their own.
  const quests = english.ids.Quest.filter((id) => typeof english.get('Quest', id, QUEST.name) === 'string')
  const named = quests.map((id) => russian.get('Quest', id, QUEST.name))
  expect(named.every((n) => typeof n === 'string' && n.length > 0)).toBe(true)
  expect(named.filter((n) => /[А-Яа-я]/.test(n as string)).length / named.length).toBeGreaterThan(0.8)
  // What is not a name stays as it is.
  expect(russian.get('Npc', 448, NPC.spawns)).toEqual(english.get('Npc', 448, NPC.spawns))
}, 120_000)

test('a library book lies where the object it is taken from stands; what else the librarians ask for is no book', () => {
  const db = openQuestie(game([
    ...LINES,
    // Two spots a step apart are one book; the same book in another zone is a sign more.
    `## X-Quest-31-S: ${b64({ [QUEST.name]: 'Goaz Scrolls' })}`,
    `## X-Quest-31-${QUEST.startedBy}: ${b64([[5497, 7825], [911]])}`,
    `## X-Quest-31-${QUEST.finishedBy}: ${b64([[5497, 7825]])}`,
    `## X-Quest-31-${QUEST.objectives}: ${b64({ 3: [[71, null, 0]] })}`,
    `## X-Item-71-S: ${b64({ [ITEM.name]: 'Goaz Scrolls' })}`,
    `## X-Item-71-${ITEM.objectDrops}: ${b64([911])}`,
    `## X-Object-911-S: ${b64({ [OBJECT.name]: 'Scrolls' })}`,
    `## X-Object-911-${OBJECT.spawns}: ${b64({ 12: [[34.4, 40.1], [34.5, 40.1]], 40: [[52.7, 53.8]] })}`,
    // Asked by a librarian, but nothing in the world begins the quest.
    `## X-Quest-32-S: ${b64({ [QUEST.name]: 'Water Samples' })}`,
    `## X-Quest-32-${QUEST.startedBy}: ${b64([[5497]])}`,
    `## X-Quest-32-${QUEST.finishedBy}: ${b64([[5497]])}`,
    `## X-Quest-32-${QUEST.objectives}: ${b64({ 3: [[72, null, 0]] })}`,
    `## X-Item-72-S: ${b64({ [ITEM.name]: 'Water Sample' })}`,
    `## X-Item-72-${ITEM.objectDrops}: ${b64([911])}`,
  ]))!
  expect(libraryBooks(db)).toEqual([
    { area: 12, x: 34.4, y: 40.1, name: 'Goaz Scrolls', layers: [], book: { item: 71, quest: 31 } },
    { area: 40, x: 52.7, y: 53.8, name: 'Goaz Scrolls', layers: [], book: { item: 71, quest: 31 } },
  ])
})

// The player's QuestieDB. The addon asks the game about the quests of the books (Sheet.lua): the same ones.
test.skipIf(!real)('the 38 library books are in QuestieDB, and the addon knows the quest of each', () => {
  const books = libraryBooks(openQuestie(real!)!), quests = [...new Set(books.map((p) => p.book!.quest))].sort((a, b) => a - b)
  expect(quests).toHaveLength(38)
  const lua = readFileSync(join(__dirname, '../../../addon/TwinmapForever/Sheet.lua'), 'utf8')
  expect(/local LIBRARY = \{([^}]*)\}/.exec(lua)![1]!.split(',').map(Number)).toEqual(quests)
}, 120_000)

test('a kill credit is a creature objective, after those of its own: any of its creatures counts', () => {
  const db = openQuestie(game([
    ...LINES,
    `## X-Quest-21-S: ${b64({ [QUEST.name]: 'Wardens and Rats' })}`,
    `## X-Quest-21-${QUEST.objectives}: ${b64({ 1: [[103, null, 0]], 5: [[[102, 101], 102, null, 1]] })}`,
  ]))!
  const targets = (o: number[]): string[] => shownFromLog(db, logFrom({ log: [{ id: 21, done: false, o }] })!).active[0]!.targets
  expect(targets([1, 0, 1, 0])).toEqual(['m_103', 'm_102', 'm_101'])
  expect(targets([1, 1, 1, 0]), 'the creature done').toEqual(['m_102', 'm_101'])
  expect(targets([1, 0, 1, 1]), 'the credit done').toEqual(['m_103'])
  expect(targets([]), 'no objectives told').toEqual(['m_103', 'm_102', 'm_101'])
  expect(placed(db, 'quest', 21)).toBe(true)
})

test("what the addon's log need not send: a creature, an object or a quest QuestieDB has with a place", () => {
  const db = openQuestie(game([...LINES, `## X-Quest-11-S: ${b64({ [QUEST.name]: 'Cull the Rats' })}`, `## X-Quest-11-${QUEST.objectives}: ${b64([[[102]]])}`]))!
  expect(['npc 101', 'npc 103', 'npc 104', 'object 900', 'object 901'].map((k) => placed(db, k.split(' ')[0]!, +k.split(' ')[1]!))).toEqual([true, true, false, true, false])
  // A quest whose rats stand somewhere; one that asks for nothing with a place; one QuestieDB has not.
  expect([11, 8, 12345].map((id) => placed(db, 'quest', id))).toEqual([true, false, false])
})

test('ore and herbs are sent from a zone QuestieDB has none of their kind in; any other object only when it has no place at all', () => {
  const zone = (id: number, area: number, level: GameMap['level'] = 'zone'): GameMap => ({ id, name: '', parent: 1415, level, continent: 0, rect: null, area })
  const elwynn = zone(1429, 12), riverglades = zone(2548, 16591)
  const db = openQuestie(game([...LINES,
    `## X-Object-911-S: ${b64({ [OBJECT.name]: 'Copper Vein' })}`,
    `## X-Object-911-${OBJECT.spawns}: ${b64({ 12: [[30, 30]] })}`,
    `## X-Object-912-S: ${b64({ [OBJECT.name]: 'Peacebloom' })}`,
    `## X-Object-912-${OBJECT.spawns}: ${b64({ 12: [[40, 40]] })}`,
  ]))!
  expect([911, 912, 900].map((id) => placed(db, 'object', id, elwynn))).toEqual([true, true, true])
  expect([911, 912, 900].map((id) => placed(db, 'object', id, riverglades))).toEqual([false, false, true])
  // The zone not told, or a continent's map: anywhere will do, as before.
  expect([placed(db, 'object', 911), placed(db, 'object', 911, zone(1415, 0, 'continent'))]).toEqual([true, true])
})

test('an NPC met where QuestieDB has it is not sent, one met elsewhere or that QuestieDB lacks is (M15-F24)', () => {
  const db = openQuestie(game(LINES))!
  const maps: GameMap[] = [
    { id: 1429, name: 'Elwynn Forest', parent: 1415, level: 'zone', continent: 0, rect: { minX: -10000, minY: -1000, maxX: -8000, maxY: 1000 }, area: 12 },
    { id: 1436, name: 'Westfall', parent: 1415, level: 'zone', continent: 0, rect: { minX: -12000, minY: -3000, maxX: -10000, maxY: -1000 }, area: 40 },
  ]
  // Miller Odo at 42.5, 65.25 of Elwynn: north -9305, west 150 in the world's yards.
  const met = (id: number, north: number, west: number): boolean => metWhereQuestieSays(db, id, [1429, 0.5, 0.5, 0, north, west], maps)
  expect([met(101, -9305, 150), met(101, -9285, 150), met(101, -9265, 150), met(101, -9305, 190)]).toEqual([true, true, false, false])
  // Without the world's yards, from the map: the same place.
  expect(metWhereQuestieSays(db, 101, [1429, 0.425, 0.6525], maps)).toBe(true)
  // A patrol: any point of its path counts. Its second point, 34, 45 of Westfall: north -10900, west -1680.
  expect([met(103, -10900, -1680), met(103, -10900, -1600)]).toEqual([true, false])
  // QuestieDB lacks it: sent. No maps, or a place they cannot put in the world: not sent.
  expect([met(104, -9305, 150), metWhereQuestieSays(db, 101, [1429, 0.5, 0.5, 0, -9000, 0], null), metWhereQuestieSays(db, 101, [9999, 0.5, 0.5], maps)]).toEqual([false, true, true])
})

test('the steps the players placed: an objective icon for a quest of the log Questie shows none for, until the game tells it done', () => {
  const steps: Record<string, [number, number, number]> = { '20.1': [616, 60.61, 61.18], '20.2': [616, 60.57, 61.37], '30.1': [616, 10, 10], '40.1': [616, 50, 50] }
  const active = [20, 30, 40].map((id) => ({ id, done: id === 40, targets: [] }))
  const own = { quest: 30, area: 616, x: 12, y: 12 }
  const shown = { icons: { available: [], turnin: [], objective: [own] }, active }
  // 20 has none of Questie's: both its steps, the first done already left out; 30 has Questie's own; 40 is ready to hand in.
  expect(withSteps(shown, { 20: [{ text: 'Siege Tank: 1/1', done: true }, { text: 'Bombs: 0/3', done: false }] }, steps).icons.objective).toEqual([own, { quest: 20, area: 616, x: 60.57, y: 61.37 }])
  expect(withSteps(shown, {}, steps).icons.objective).toEqual([own, { quest: 20, area: 616, x: 60.61, y: 61.18 }, { quest: 20, area: 616, x: 60.57, y: 61.37 }])
  // Nothing to add: the same, untouched.
  const none = { ...shown, active: active.slice(1) }
  expect(withSteps(none, {}, steps)).toBe(none)
})

test('an item that a boss drops is found by its name, told by its boss, unless someone sells it', () => {
  // Cruel Barb, of VanCleef; Bonechill Hammer, which no creature drops by QuestieDB; Linen Cloth, of no boss and with no place.
  const names: Record<number, string> = { 5191: 'Cruel Barb', 14487: 'Bonechill Hammer', 2589: 'Linen Cloth' }
  const db = { ids: { Npc: [], Quest: [], Item: [5191, 14487, 2589] }, get: (kind: string, id: number, field: number) => (kind === 'Item' && field === ITEM.name ? names[id] : null), places: () => ({}) } as unknown as Questie
  const index = searchIndex(db)
  expect(search(db, index, 'cruel barb')).toEqual([expect.objectContaining({ item: 5191, area: 0, boss: expect.objectContaining({ map: 36, boss: 'Edwin VanCleef' }) })])
  expect(search(db, index, 'bonechill')[0]!.boss).toMatchObject({ map: 289, boss: 'Ras Frostwhisper' })
  expect(search(db, index, 'linen')).toEqual([])
})
