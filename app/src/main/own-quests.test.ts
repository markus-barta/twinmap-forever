import { expect, test } from 'vitest'
import { ownQuests, toTake, type Told } from './own-quests'
import { ITEM, NPC, OBJECT, QUEST, type Kind, type Places, type Questie } from './questie'

// A QuestieDB of invented quests: each stands at its own giver, NPC 1000 + its number, unless it says otherwise.
type Fields = Record<number, unknown>
const HUMANS = 1, ALLIANCE = 2 ** 32 + 77, HORDE = 2 ** 33 + 178
const QUESTS: Record<number, Fields> = {
  1: { [QUEST.name]: 'For Everyone', 4: 8, 5: 10 },
  2: { [QUEST.name]: 'For the Alliance', 4: 8, 5: 10, 6: ALLIANCE },
  3: { [QUEST.name]: 'For the Horde', 4: 8, 5: 10, 6: HORDE },
  4: { [QUEST.name]: 'For Humans', 4: 8, 5: 10, 6: HUMANS },
  5: { [QUEST.name]: 'For Mages', 4: 8, 5: 10, 7: 128 },
  6: { [QUEST.name]: 'Too Early', 4: 11, 5: 12 },
  7: { [QUEST.name]: 'Long Past', 4: 1, 5: 4 },
  8: { [QUEST.name]: 'Of Any Level', 4: 5, 5: -1 },
  9: { [QUEST.name]: 'For the Young', 4: 8, 5: 10, 32: 9 },
  // A chain, one of two starts, and a group of two of which one may be done as another.
  20: { [QUEST.name]: 'Chain I', 4: 8, 5: 10, 22: 21 },
  21: { [QUEST.name]: 'Chain II', 4: 8, 5: 10, 13: [20], 22: 22 },
  22: { [QUEST.name]: 'Chain III', 4: 8, 5: 10, 13: [21] },
  23: { [QUEST.name]: 'Either', 4: 8, 5: 10, 13: [20, 1] },
  24: { [QUEST.name]: 'Both', 4: 8, 5: 10, 12: [1, 25] },
  25: { [QUEST.name]: 'One Way', 4: 8, 5: 10, 16: [26] },
  26: { [QUEST.name]: 'Another Way', 4: 8, 5: 10, 16: [25] },
  27: { [QUEST.name]: 'This Very One', 4: 8, 5: 10, 12: [1, -25] },
  // Bound to another quest.
  30: { [QUEST.name]: 'While Chain I Is On', 4: 8, 5: 10, 25: 20 },
  31: { [QUEST.name]: 'The Way to Everyone', 4: 8, 5: 10, 27: 1 },
  32: { [QUEST.name]: 'Until Chain I', 4: 8, 5: 10, 33: 20 },
  33: { [QUEST.name]: 'From Chain I On', 4: 8, 5: 10, 34: 20 },
  34: { [QUEST.name]: 'Not During Chain I', 4: 8, 5: 10, 36: 20 },
  // What the character must have.
  40: { [QUEST.name]: 'For Miners', 4: 8, 5: 10, 18: [186, 50] },
  41: { [QUEST.name]: 'For Friends', 4: 8, 5: 10, 19: [72, 3000] },
  42: { [QUEST.name]: 'For Riders', 4: 8, 5: 10, 30: 33388 },
  43: { [QUEST.name]: 'Not in the Game', 4: 8, 5: 10 },
  // Of the log.
  50: { [QUEST.name]: 'Wolves', 4: 8, 5: 10, 10: [[[7]]], 3: [[1001]], 17: 12 },
  51: { [QUEST.name]: 'A Letter', 4: 8, 5: 10, 3: [[1001]], 17: 12 },
  52: { [QUEST.name]: 'Seen From Afar', 4: 8, 5: 10, 3: [[1001]], 24: 2 },
  // Given by both sides' own, by a thing on the ground, and by what a wolf drops.
  60: { [QUEST.name]: 'Two Heralds', 4: 8, 5: 10, 2: [[8, 9]] },
  61: { [QUEST.name]: 'A Poster', 4: 8, 5: 10, 2: { 2: [70] } },
  62: { [QUEST.name]: 'A Torn Page', 4: 8, 5: 10, 2: { 3: [80] } },
}
const NPCS: Record<number, Fields> = { 7: { [NPC.name]: 'Wolf' }, 8: { [NPC.name]: 'Herald of Stormwind', [NPC.friendly]: 'A' }, 9: { [NPC.name]: 'Herald of Orgrimmar', [NPC.friendly]: 'H' } }
const SPOTS: Record<string, Places> = { Npc7: { 12: [[30, 30], [31, 30], [60, 60]] }, Npc8: { 12: [[10, 10]] }, Npc9: { 14: [[20, 20]] }, Object70: { 12: [[40, 41]] } }
const FIELDS: Record<Kind, Record<number, Fields>> = { Quest: QUESTS, Npc: NPCS, Object: { 70: { [OBJECT.name]: 'Poster' } }, Item: { 80: { [ITEM.npcDrops]: [7] } } }
const db: Questie = {
  version: '1.0',
  ids: { Quest: Object.keys(QUESTS).map(Number), Npc: [], Object: [], Item: [] },
  get: (kind, id, field) => FIELDS[kind][id]?.[field] ?? (kind === 'Quest' && QUESTS[id] && field === QUEST.startedBy ? [[1000 + id]] : undefined),
  places: (kind, id) => SPOTS[`${kind}${id}`] ?? (id > 1000 ? { 12: [[id - 1000, 50]] } : {}),
  zoneIndex: { Npc: new Map(), Object: new Map() },
  xp: new Map([[50, [10, 800]]]),
}
const HIDDEN = new Set([43])
const human: Told = { level: 10, side: 'A', race: 'Human', class: 'WARRIOR', skills: [], quests: [], done: [] }
const takes = (told: Partial<Told>): number[] => toTake(db, { ...human, ...told }, HIDDEN)
const free = (told: Partial<Told>, of: number[]): number[] => takes(told).filter((id) => of.includes(id))

test('quests to take: of the level, the side, the people and the class', () => {
  const of = [1, 2, 3, 4, 5, 6, 7, 8, 9, 43]
  expect(free({}, of)).toEqual([1, 2, 4, 8])
  expect(free({ side: 'H', race: 'Orc', class: 'MAGE' }, of)).toEqual([1, 3, 5, 8])
  expect(free({ level: 11, race: 'Dwarf' }, of)).toEqual([1, 2, 6, 8])
  expect(free({ level: 8 }, of)).toEqual([1, 2, 4, 7, 8, 9])
  expect(free({ level: 4 }, of)).toEqual([7]) // nothing is grey yet, and level -1 still asks for level 5
  expect(free({ level: 60 }, of)).toEqual([8])
  expect(free({ class: undefined }, of)).toEqual([1, 2, 4, 8])
})

test("the Skyborne, whatever Blizzard calls them, are of their side", () => {
  expect(free({ race: 'HighOrderSkyborne' }, [1, 2, 3, 4])).toEqual([1, 2])
  expect(free({ race: 'WindshaperSkyborne', side: 'H' }, [1, 2, 3, 4])).toEqual([1, 3])
  expect(takes({ race: 'HighOrderSkyborne', side: undefined })).toEqual([])
})

test('a chain half done goes on where it was left', () => {
  const chain = [20, 21, 22, 23]
  expect(free({}, chain)).toEqual([20])
  expect(free({ quests: [20] }, chain)).toEqual([])
  expect(free({ done: [20] }, chain)).toEqual([21, 23])
  expect(free({ done: [20], quests: [21] }, chain)).toEqual([23])
  expect(free({ done: [20, 21] }, chain)).toEqual([22, 23])
  expect(free({ done: [21] }, chain)).toEqual([22]) // a step the list of Blizzard lacks is not offered again
  expect(free({ done: [1] }, chain)).toEqual([20, 23])
})

test('all of a group, one that shuts another out, and the very quest', () => {
  const group = [24, 25, 26, 27]
  expect(free({ done: [1] }, group)).toEqual([25, 26])
  expect(free({ done: [1, 25] }, group)).toEqual([24, 27])
  expect(free({ done: [1, 26] }, group)).toEqual([24])
  expect(free({ done: [25] }, group)).toEqual([])
  expect(free({ quests: [25] }, group)).toEqual([])
})

test('quests bound to another', () => {
  const bound = [30, 31, 32, 33, 34]
  expect(free({}, bound)).toEqual([31, 32, 34])
  expect(free({ quests: [20] }, bound)).toEqual([30, 31, 32, 33])
  expect(free({ done: [20] }, bound)).toEqual([31, 33, 34])
  expect(free({ quests: [1] }, bound)).toEqual([32, 34])
})

test('what is not known of the character is not guessed', () => {
  const asking = [40, 41, 42]
  expect(free({}, asking)).toEqual([])
  expect(free({ skills: [[186, 49, 75]] }, asking)).toEqual([])
  expect(free({ skills: [[186, 50, 75]] }, asking)).toEqual([40])
  expect(free({ skills: undefined }, asking)).toEqual([])
  expect(takes({ done: undefined })).toEqual([])
  expect(takes({ quests: undefined })).toEqual([])
})

const pins = (told: Partial<Told>, hidden: Set<number> | null = HIDDEN) => ownQuests(db, { ...human, ...told }, hidden)
test('the log: what each quest asks for, with no count; one that asks for nothing is to hand in', () => {
  const { questie, log, pins: all } = pins({ quests: [50, 51, 52, 99999] })
  expect(questie).toBe('1.0')
  expect(log).toEqual([
    { name: 'Wolves', done: false, zone: 12, level: 10, xp: 800 },
    { name: 'A Letter', done: true, zone: 12 },
    { name: 'Seen From Afar', done: false },
    { name: 'Quest 99999', done: false },
  ])
  const own = all.filter((p) => p.type !== 'available')
  expect(own.map((p) => [p.type, p.area, p.x, p.y, p.kind, p.name, p.quests])).toEqual([
    ['turnin', 12, 1, 50, undefined, 'Someone', ['A Letter']],
    ['objective', 12, 30, 30, 'slay', 'Wolf', ['Wolves']],
    ['objective', 12, 60, 60, 'slay', 'Wolf', ['Wolves']],
  ])
  expect(own.every((p) => !p.objectives)).toBe(true)
})

test('where a quest is taken: its own side, a thing, or what drops it', () => {
  const at = (told: Partial<Told>, quest: string) => pins(told).pins.filter((p) => p.quests.includes(`[10] ${quest}`)).map((p) => [p.type, p.area, p.x, p.y, p.name])
  expect(at({}, 'Two Heralds')).toEqual([['available', 12, 10, 10, 'Herald of Stormwind']])
  expect(at({ side: 'H', race: 'Troll' }, 'Two Heralds')).toEqual([['available', 14, 20, 20, 'Herald of Orgrimmar']])
  expect(at({}, 'A Poster')).toEqual([['available', 12, 40, 41, 'Poster']])
  expect(at({}, 'A Torn Page')).toEqual([['available', 12, 30, 30, 'Wolf'], ['available', 12, 60, 60, 'Wolf']])
})

test("a part Blizzard did not give: no quest to take, and the log only where it came", () => {
  const kinds = (told: Partial<Told>, hidden?: null) => [...new Set(pins(told, hidden).pins.map((p) => p.type))]
  expect(kinds({ quests: [50, 51] })).toEqual(['available', 'turnin', 'objective'])
  expect(kinds({ quests: [50, 51], done: undefined })).toEqual(['turnin', 'objective'])
  expect(kinds({ quests: [50, 51] }, null)).toEqual(['turnin', 'objective'])
  expect(pins({ quests: undefined })).toEqual({ questie: '1.0', pins: [], log: [] })
})
