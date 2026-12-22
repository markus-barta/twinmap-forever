// The quests of a character known only by what Blizzard tells of it (the live demo's visitor, M32-F5): those in its log
// with what they ask for, and those it may take. In the app the second are Questie's own knowledge (shownFrom); here
// there is no Questie, so its rules are kept over QuestieDB's fields. What Blizzard does not tell (reputation, spells,
// specialisations) is not guessed: a quest that asks for one is not shown.
import { at, ITEM, list, NPC, QUEST, questLog, questPins, shownFromLog, withSteps, type Questie } from './questie'
import type { GameQuest, QuestIcon, QuestsStatus } from '../shared/quests'
import { greyLevel } from '../shared/zone-levels'

/** What is known of the character, as the server's answer has it (server/src/character.ts). A part Blizzard did not give is missing. */
export interface Told {
  level: number
  side?: 'A' | 'H'
  /** The game's names: "NightElf", "WARLOCK". */
  race?: string
  class?: string
  /** Its professions: the line of skills, the points, the most. */
  skills?: [number, number, number][]
  /** The quests in its log, and those it has handed in, by number. */
  quests?: number[]
  done?: number[]
}

// More field numbers of QuestieDB's src/meta/questMeta.lua, beside those of QUEST.
const F = {
  races: 6, classes: 7, preGroup: 12, preSingle: 13, exclusiveTo: 16, skill: 18, minRep: 19, maxRep: 20, sourceItems: 21, next: 22, flags: 24, parent: 25,
  breadcrumbFor: 27, breadcrumbs: 28, extra: 29, spell: 30, specialization: 31, maxLevel: 32, untilCompleted: 33, startingWith: 34, ranks: 35, disabledBy: 36,
} as const
const RACES: Record<string, number> = { Human: 1, Orc: 2, Dwarf: 4, NightElf: 8, Scourge: 16, Tauren: 32, Gnome: 64, Troll: 128 }
const SKYBORNE = { A: 2 ** 32, H: 2 ** 33 } // one people on each side: the side tells them, whatever Blizzard calls them
const CLASSES: Record<string, number> = { WARRIOR: 1, PALADIN: 2, HUNTER: 4, ROGUE: 8, PRIEST: 16, SHAMAN: 64, MAGE: 128, WARLOCK: 256, DRUID: 1024 }
const EVENT = 2 // of the flags: done by something that happens, not by what the quest lists
const ICONS_A_QUEST = 30, SPREAD = 4 // as Questie's own limit, and percent of a zone's map, as shownFromLog thins its places

const number = (v: unknown): number => (typeof v === 'number' ? v : 0)
const numbers = (t: unknown): number[] => list(t).filter((n): n is number => typeof n === 'number')
/** Whether a mask of QuestieDB has a bit; none at all is for everyone. The Skyborne's are past the 32 bits of &. */
const allows = (mask: unknown, bit: number): boolean => !number(mask) || (bit > 0 && Math.floor(number(mask) / bit) % 2 === 1)

/** The quests the character may take, by number, by the rules of Questie (its IsDoable and its level range, as it is set at first). hidden: those Questie never shows. */
export function toTake(db: Questie, told: Told, hidden: ReadonlySet<number>): number[] {
  const { side, level } = told
  if (!side || !told.done || !told.quests) return [] // what it did, or has, is not known: any of them may be one it did
  const done = new Set(told.done), active = new Set(told.quests)
  const begun = (id: number): boolean => done.has(id) || active.has(id)
  const race = RACES[told.race ?? ''] ?? SKYBORNE[side], cls = CLASSES[told.class ?? ''] ?? 0
  const get = (id: number, field: number): unknown => db.get('Quest', id, field)
  const ids = new Set(db.ids.Quest)
  const mine = (id: number): boolean => allows(get(id, F.races), race) && allows(get(id, F.classes), cls)
  // The next of its chain; where that is another class's or people's, the one like it that is the character's.
  const next = (id: number): number => {
    const after = number(get(id, F.next))
    if (!after || mine(after)) return after
    return numbers(get(after, F.exclusiveTo)).find((other) => ids.has(other) && !hidden.has(other) && mine(other)) ?? after
  }
  // One of a group is done, or one that shuts it out is; a number under 0 is that very quest.
  const inGroup = (id: number): boolean => done.has(Math.abs(id)) || (id > 0 && numbers(get(id, F.exclusiveTo)).some((other) => done.has(other)))

  const mayTake = (id: number): boolean => {
    if (begun(id) || hidden.has(id) || !mine(id)) return false
    const parent = number(get(id, F.parent))
    if (parent && !active.has(parent)) return false
    if (!parent) {
      // A quest of level -1 is of the character's own level.
      const own = number(get(id, QUEST.level)), asks = number(get(id, QUEST.reqLevel)) || own, most = number(get(id, F.maxLevel))
      if (!asks || asks > level || (own > 0 && own <= greyLevel(level)) || (most && level > most)) return false
    }
    if (get(id, F.minRep) || get(id, F.maxRep) || get(id, F.spell) || get(id, F.specialization) || get(id, F.ranks)) return false
    const skill = numbers(get(id, F.skill))
    if (skill.length && !told.skills?.some(([line, points]) => line === skill[0] && points >= (skill[1] ?? 0))) return false
    const single = numbers(get(id, F.preSingle))
    if (single.length ? !single.some((before) => done.has(before)) : !numbers(get(id, F.preGroup)).every(inGroup)) return false
    if (begun(next(id)) || numbers(get(id, F.exclusiveTo)).some(begun)) return false
    if (begun(number(get(id, F.breadcrumbFor))) || numbers(get(id, F.breadcrumbs)).some((to) => active.has(to))) return false
    if (active.has(number(get(id, F.disabledBy))) || done.has(number(get(id, F.untilCompleted)))) return false
    const starting = number(get(id, F.startingWith))
    return !starting || begun(starting)
  }
  return db.ids.Quest.filter(mayTake)
}

/** Where a quest is taken: who and what gives it, and who drops or holds the thing that starts it. Not a giver of the other side. */
function givers(db: Questie, quest: number, side: 'A' | 'H'): QuestIcon[] {
  const by = db.get('Quest', quest, QUEST.startedBy), items = numbers(at(by, 3)), icons: QuestIcon[] = []
  const npcs = [...numbers(at(by, 1)).filter((id) => db.get('Npc', id, NPC.friendly) !== (side === 'A' ? 'H' : 'A')), ...items.flatMap((item) => numbers(db.get('Item', item, ITEM.npcDrops)))]
  const objects = [...numbers(at(by, 2)), ...items.flatMap((item) => numbers(db.get('Item', item, ITEM.objectDrops)))]
  for (const [kind, those] of [['Npc', npcs], ['Object', objects]] as const)
    for (const id of those)
      for (const [zone, spots] of Object.entries(db.places(kind, id)))
        for (const [x, y] of spots) if (icons.length < ICONS_A_QUEST && !icons.some((i) => i.area === +zone && Math.hypot(i.x - x, i.y - y) < SPREAD)) icons.push({ quest, area: +zone, x, y })
  return icons
}

/** Nothing to do but to hand it in: the game has such a quest done as soon as it is taken. */
function nothingAsked(db: Questie, id: number): boolean {
  const get = (field: number): unknown => db.get('Quest', id, field)
  return !!get(QUEST.name) && list(get(QUEST.objectives)).every((group) => !list(group).length) && ![QUEST.triggerEnd, F.sourceItems, F.extra].some((field) => list(get(field)).length) && Math.floor(number(get(F.flags)) / EVENT) % 2 === 0
}

/** What the quest asks for, as the game's log would tell it with nothing done yet: a kill credit is a creature (shownFromLog). */
function asked(db: Questie, id: number): GameQuest['objectives'] {
  const groups = db.get('Quest', id, QUEST.objectives), many = (group: number): number => list(at(groups, group)).length
  return [[1, many(1) + many(5)], [2, many(2)], [3, many(3)]].flatMap(([kind, n]) => Array.from({ length: n! }, () => ({ kind: kind!, done: false })))
}

/**
 * The quests of the character as the app tells its window: the pins and the log, without the services (fixed). How far a
 * quest is Blizzard does not tell: everything it asks for is shown, and no count. hidden: null where Questie's list did
 * not come; then no quest to take is shown, since hundreds in QuestieDB are not in the game.
 */
export function ownQuests(db: Questie, told: Told, hidden: ReadonlySet<number> | null): QuestsStatus {
  const log = (told.quests ?? []).map((id): GameQuest => ({ id, done: nothingAsked(db, id), objectives: asked(db, id) }))
  const shown = withSteps(shownFromLog(db, log))
  if (hidden && told.side) shown.icons.available = toTake(db, told, hidden).flatMap((id) => givers(db, id, told.side!))
  return { questie: db.version, pins: questPins(db, shown), log: questLog(db, shown) }
}
