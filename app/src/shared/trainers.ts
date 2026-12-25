// What the trainers teach and at what cost, for the trainer panel (M10-F11).
// Class trainers: the spells of each class with the level they come at, from the player's own game
// (trainers.json, made beside the map by tiles-worker.ts): the abilities of the class's skill lines
// (SkillLineAbility), their level (SpellLevels), name and rank (SpellName, Spell), picture
// (SpellMisc), less the talents (Talent). The game has no costs: those come from a trainer seen in
// the game. Profession trainers: who teaches which rank and recipe and at what cost, from
// CMaNGOS classic-db by way of One for All (profession-trainers.ts).
// What the addon read at a trainer (its sheet piece "trainers", Sheet.lua) wins over both: what
// that trainer teaches, and the costs and levels of every trainer of the same class or profession.
// After the player's own reads, those of the participation programme (trainers-seen.ts): every
// trainer someone saw, the costs before any discount.
import { CLASS_QUESTS } from './class-quests'
import { t } from './i18n'
import { PROFESSION_TRAINERS } from './profession-trainers'
import type { Sheets } from './sheet'
import { TRAINERS_SEEN } from './trainers-seen'
import { readTable, type Table } from './wdc5'

export const TRAINERS_FILE = 'trainers.json'
/** A file of another format was made by another app: made again. One more also when trainers-seen.ts brings a new spell: its name is in the file. */
export const TRAINERS_FORMAT = 6

const SKILL_LINE_ABILITY = 1266278, SPELL_LEVELS = 1140079, SPELL_NAME = 1990283, SPELL = 1140089, SPELL_MISC = 1003144
const SKILL_RACE_CLASS = 1240406, TALENT = 1369062, SPELL_EFFECT = 1140088, SPELL_REAGENTS = 841946, SKILL_LINE = 1240935
// SkillLineAbility: skill line, spell, classes, how it is learned (0 at a trainer), races; SpellLevels: the level;
// SkillRaceClassInfo: the classes of a line and its flags (2: a pet's, as Beast Training); Talent: the spells of each rank;
// Spell: the rank ("Rank 2", "Passive"); SpellMisc: the picture.
const SLA_LINE = 3, SLA_SPELL = 4, SLA_CLASSES = 6, SLA_HOW = 8, SLA_RACES = 17, LEVEL = 4
const SRC_CLASSES = 1, SRC_FLAGS = 2, PET_LINE = 2, TALENT_RANKS = 11, RANK = 0, ICON = 10
// SpellEffect, by spell: what the effect does (24: makes an item) and the item.
const EFFECT_KIND = 3, EFFECT_ITEM = 10, MAKES_ITEM = 24
// SpellEffect: how many it makes, a float (Rough Dynamite 2, Crafted Light Shot 200). SpellReagents, by spell: up to 8 items and
// how many of each (found by a scan of the client's tables: Iron Strut, 3958, takes 2 Iron Bar). SkillLine: the line's name.
const EFFECT_COUNT = 22, REAGENT_SPELL = 0, REAGENT_ITEM = 1, REAGENT_N = 2, LINE_NAME = 0
// Riding: its skill line, and the skill each of its ranks gives.
const RIDING = 762, RIDING_MOST: Record<string, number> = { Apprentice: 75, Journeyman: 150 }
const float = (bits: number): number => {
  const v = new DataView(new ArrayBuffer(4))
  v.setInt32(0, bits)
  return v.getFloat32(0)
}

/** The class's number in the game by its token. */
export const CLASS_IDS: Record<string, number> = { WARRIOR: 1, PALADIN: 2, HUNTER: 3, ROGUE: 4, PRIEST: 5, SHAMAN: 7, MAGE: 8, WARLOCK: 9, DRUID: 11 }

/** A spell of a class: number, level, name, rank (0 none), races (0 all), 1 when a talent must be taken first, picture. */
type ClassSpell = [number, number, string, number, number, 0 | 1, number]

export interface TrainerFacts {
  format: number
  /** By the class's number, by level. */
  classes: Record<string, ClassSpell[]>
  /** Name and picture of the recipes and ranks the profession trainers teach, and of every spell seen at a trainer; then its rank and level where the game has them (0 none). */
  spells: Record<string, [name: string, icon: number, rank?: number, level?: number]>
  /** The spells seen at a trainer that come down to a skill (weapons, armour, riding): its line, the classes that can have it (as bits, 0 all), the most skill the spell gives (0 any). */
  skills?: Record<string, [line: number, classes: number, most: number]>
  /** The item each spell of `spells` makes, if it makes one: a recipe's picture and quality are its item's. */
  makes: Record<string, number>
  /** Every recipe of the game that makes an item from others (the shopping list, M10-F4), by spell: its skill line, the item, how many
   * it makes, then each item it takes and how many. */
  crafts: Record<string, number[]>
  /** The names of the skill lines of `crafts`, in the game's language. */
  lines: Record<string, string>
}

type Files = { read(id: number, skipHidden?: boolean): Buffer | null; opens(keyName: string): boolean }

/** What the player's game says of the trainers; null without its tables. */
export function trainerFacts(files: Files): TrainerFacts | null {
  const opens = (keyName: string): boolean => files.opens(keyName)
  const read = (id: number, texts: number[] = []): Table | null => {
    const b = files.read(id, true)
    return b && readTable(b, opens, texts)
  }
  const [sla, levels, names, spell, misc, lineClasses, talents, effects, reagents, skillLines] = [
    read(SKILL_LINE_ABILITY), read(SPELL_LEVELS), read(SPELL_NAME), read(SPELL, [0, 1, 2]), read(SPELL_MISC), read(SKILL_RACE_CLASS), read(TALENT), read(SPELL_EFFECT),
    read(SPELL_REAGENTS), read(SKILL_LINE, [LINE_NAME]),
  ]
  if (!sla || !levels || !names || !spell || !misc || !lineClasses || !talents || !effects || !reagents || !skillLines) return null
  const name = new Map(names.rows.map((r) => [r.id, r.text(0)]))
  const rank = new Map(spell.rows.map((r) => [r.id, r.text(RANK)]))
  const level = new Map(levels.rows.map((r) => [r.parent, r.int(LEVEL)]))
  const icon = new Map(misc.rows.map((r) => [r.parent, r.int(ICON)]))
  const talent = new Set<number>()
  for (const r of talents.rows) for (let k = 0; k < 9; k++) if (r.int(TALENT_RANKS, k) > 0) talent.add(r.int(TALENT_RANKS, k))
  const talentNames = new Set([...talent].map((s) => name.get(s)))
  // A line of one class only, not its pet's: a line of several (Engraving) is no trainer's.
  const classOfLine = new Map<number, number>()
  for (const r of lineClasses.rows) {
    const id = Object.values(CLASS_IDS).find((c) => r.int(SRC_CLASSES) === 1 << (c - 1))
    if (r.parent !== undefined && id && !(r.int(SRC_FLAGS) & PET_LINE)) classOfLine.set(r.parent, id)
  }

  const classes: TrainerFacts['classes'] = {}, spells: TrainerFacts['spells'] = {}
  const named = (id: number): void => {
    const n = name.get(id)
    if (!n) return
    const at = Number(/^Rank (\d+)$/.exec(rank.get(id) ?? '')?.[1] ?? 0), from = level.get(id) ?? 0
    spells[id] = at || from ? [n, icon.get(id) ?? 0, at, from] : [n, icon.get(id) ?? 0]
  }
  const professionLines = new Set(Object.values(PROFESSIONS).map((p) => p.skill))
  for (const r of sla.rows) {
    const cls = classOfLine.get(r.int(SLA_LINE)), id = r.int(SLA_SPELL), mask = r.int(SLA_CLASSES)
    // A name for every spell a trainer may show, also those left out of the lists below (a talent's rank, a recipe new on Forever).
    if (r.int(SLA_HOW) === 0 && (cls || professionLines.has(r.int(SLA_LINE)))) named(id)
    if (!cls || (mask !== 0 && !(mask & (1 << (cls - 1)))) || r.int(SLA_HOW) !== 0 || talent.has(id)) continue
    const n = name.get(id), lv = level.get(id), sub = rank.get(id) ?? ''
    // What comes with another spell or with a form is no trainer's: passives and effects.
    if (!n || !lv || sub === 'Passive' || / Effect$|\(Passive\)$/.test(n)) continue
    // A spell the game lists twice for a class (Consecration, Immolate 7) is one line.
    if (classes[cls]?.some((s) => s[0] === id)) continue
    // ponytail: the low 32 bits of the races only; Forever's Skyborne (bits 32 and 33) see the spells of every race.
    ;(classes[cls] ??= []).push([id, lv, n, Number(/^Rank (\d+)$/.exec(sub)?.[1] ?? 0), r.int(SLA_RACES) >>> 0, talentNames.has(n) ? 1 : 0, icon.get(id) ?? 0])
  }
  for (const list of Object.values(classes)) list.sort((a, b) => a[1] - b[1] || a[2].localeCompare(b[2]) || a[3] - b[3])

  for (const p of Object.values(PROFESSIONS)) for (const id of [...p.ranks.map((r) => r[1]), ...p.teach.flatMap((t) => t[1])]) named(id)
  // What players saw at trainers and no list above has: a pet's skills, weapons, armour, riding.
  const taught = new Set(TRAINERS_SEEN.flatMap((t) => t.s.map((l) => l[0])))
  for (const id of taught) named(id)
  const skills: NonNullable<TrainerFacts['skills']> = {}
  for (const r of sla.rows) {
    const id = r.int(SLA_SPELL), line = r.int(SLA_LINE)
    if (taught.has(id) && !professionLines.has(line) && (r.int(SLA_HOW) !== 0 || line === RIDING)) skills[id] = [line, r.int(SLA_CLASSES), RIDING_MOST[rank.get(id) ?? ''] ?? 0]
  }
  const makes: TrainerFacts['makes'] = {}
  const made = new Map<number, [number, number]>()
  for (const r of effects.rows) {
    if (r.parent === undefined || r.int(EFFECT_KIND) !== MAKES_ITEM || r.int(EFFECT_ITEM) <= 0 || made.has(r.parent)) continue
    made.set(r.parent, [r.int(EFFECT_ITEM), Math.max(1, Math.round(float(r.int(EFFECT_COUNT))))])
    if (spells[r.parent]) makes[r.parent] = r.int(EFFECT_ITEM)
  }
  // The recipes: a spell of a skill line that takes items and makes one.
  const lineOf = new Map<number, number>()
  for (const r of sla.rows) if (!lineOf.has(r.int(SLA_SPELL))) lineOf.set(r.int(SLA_SPELL), r.int(SLA_LINE))
  const lineName = new Map(skillLines.rows.map((r) => [r.id, r.text(LINE_NAME)]))
  const crafts: TrainerFacts['crafts'] = {}, lines: TrainerFacts['lines'] = {}
  for (const r of reagents.rows) {
    const id = r.int(REAGENT_SPELL), line = lineOf.get(id), out = made.get(id)
    if (!line || !out) continue
    const takes: number[] = []
    for (let k = 0; k < 8; k++) if (r.int(REAGENT_ITEM, k) > 0 && r.int(REAGENT_N, k) > 0) takes.push(r.int(REAGENT_ITEM, k), r.int(REAGENT_N, k))
    if (!takes.length) continue
    crafts[id] = [line, ...out, ...takes]
    lines[line] ??= lineName.get(line) ?? ''
  }
  return { format: TRAINERS_FORMAT, classes, spells, skills, makes, crafts, lines }
}

/** By profession: its skill line, its ranks (name, spell, most skill, cost, skill needed, level needed), which
 * ranks each trainer teaches (1 Apprentice, 2 Journeyman, 4 Expert, 8 Artisan), who teaches which recipes, and
 * each recipe's cost and the skill it needs. */
export type ProfessionTrainers = Record<
  string,
  {
    skill: number
    ranks: [string, number, number, number, number, number][]
    trainers: Record<string, number>
    teach: [number[], number[]][]
    fees: Record<string, number[]>
  }
>

// The gathering professions, which the list of One for All leaves out: their ranks and recipes, the same at every trainer players saw
// (trainers-seen.ts), who say who teaches what and at what cost. No trainer gives the last two ranks of Fishing.
const gathering = (skill: number, ranks: ProfessionTrainers[string]['ranks'], recipes: number[]): ProfessionTrainers[string] => ({ skill, ranks, trainers: {}, teach: [[[], recipes]], fees: {} })
/** Every profession with trainers. */
export const PROFESSIONS: ProfessionTrainers = {
  ...PROFESSION_TRAINERS,
  Fishing: gathering(356, [['Apprentice', 7620, 75, 100, 0, 1], ['Journeyman', 7731, 150, 500, 50, 10]], [1229745]),
  Herbalism: gathering(182, [['Apprentice', 2366, 75, 10, 0, 5], ['Journeyman', 2368, 150, 500, 50, 10], ['Expert', 3570, 225, 5000, 125, 20], ['Artisan', 11993, 300, 50000, 200, 35]], [1229705]),
  Mining: gathering(186, [['Apprentice', 2575, 75, 10, 0, 0], ['Journeyman', 2576, 150, 500, 50, 0], ['Expert', 3564, 225, 5000, 125, 0], ['Artisan', 10248, 300, 50000, 200, 0]], [2658, 2659, 3304, 3307, 3308, 3569, 10097, 10098, 16153, 1230161, 1249637, 1306126]),
  Skinning: gathering(393, [['Apprentice', 8613, 75, 10, 0, 0], ['Journeyman', 8617, 150, 500, 50, 0], ['Expert', 8618, 225, 5000, 125, 0], ['Artisan', 10768, 300, 50000, 200, 0]], [1229517]),
}

/** A line as the addon read it at a trainer: spell, cost in copper, level needed, skill needed. */
export type ReadLine = [number, number, number, number]
/** What was read at one trainer: its NPC, the class token for a class trainer, its lines. */
export interface TrainerRead {
  n: number
  c?: string
  s: ReadLine[]
}

/** What the addon read at trainers, from every character's sheet, the newest first, then `seen` (trainers-seen.ts): by NPC, and each spell's line. */
export function trainerReads(sheets: Sheets, seen: TrainerRead[] = []): { trainers: Map<number, TrainerRead>; lines: Map<number, ReadLine> } {
  const trainers = new Map<number, TrainerRead>(), lines = new Map<number, ReadLine>()
  const sorted = Object.values(sheets).sort((a, b) => (b.at.trainers ?? 0) - (a.at.trainers ?? 0))
  for (const piece of [...sorted.map((sheet) => sheet.pieces.trainers), seen]) {
    for (const t of Array.isArray(piece) ? (piece as TrainerRead[]) : []) {
      if (!t || !Number.isInteger(t.n) || !Array.isArray(t.s)) continue
      const s = t.s.filter((l): l is ReadLine => Array.isArray(l) && Number.isInteger(l[0]) && Number.isInteger(l[1]))
      if (!trainers.has(t.n)) trainers.set(t.n, { n: t.n, ...(typeof t.c === 'string' && { c: t.c }), s })
      for (const l of s) if (!lines.has(l[0])) lines.set(l[0], l)
    }
  }
  return { trainers, lines }
}

export interface TrainerRow {
  spell: number
  name: string
  rank: number
  /** Level needed. */
  level: number
  /** Skill needed, for a recipe. */
  skill: number
  /** In copper; null when no trainer of it was seen and no list has it. */
  cost: number | null
  /** A talent must be taken first. */
  talent: boolean
  /** Taught by a quest, not the trainer: the quest's name, "" when it has none known (One for All's Data/TrainerSpells.lua). */
  quest?: string
  /** 0 all races; otherwise the game's bits of the races (Human 0, Orc 1, Dwarf 2, ...). */
  races: number
  icon: number
  /** The same spell under other numbers (Charge 100 and 1240287): the game shows a character one of them, and who knows one knows it. */
  also?: number[]
}

type Reads = ReturnType<typeof trainerReads>

/** What a class trainer teaches, by level: what the trainer itself showed when one was seen, the game's list otherwise. */
export function classTrainer(npc: number, cls: string, facts: TrainerFacts, reads: Reads): TrainerRow[] {
  const id = CLASS_IDS[cls]
  const list = (id && facts.classes[id]) || []
  const byId = new Map(list.map((s) => [s[0], s]))
  const called = (name: string, rank: number): string => `${name} ${rank}`
  const byName = new Map(list.map((s) => [called(s[2], s[3]), s]))
  const also = new Map<ClassSpell, number[]>()
  for (const [id, [name, , rank]] of Object.entries(facts.spells)) {
    const s = byId.has(+id) ? undefined : byName.get(called(name, rank ?? 0))
    if (s) also.set(s, [...(also.get(s) ?? []), +id])
  }
  const row = (s: ClassSpell): TrainerRow => {
    const others = also.get(s)
    const l = [s[0], ...(others ?? [])].map((id) => reads.lines.get(id)).find((l) => l)
    const quest = CLASS_QUESTS[s[0]]
    return { spell: s[0], name: s[2], rank: s[3], level: l?.[2] || s[1], skill: 0, cost: l ? l[1] : null, talent: s[5] === 1, races: s[4], icon: s[6], ...(quest !== undefined && { quest }), ...(others && { also: others }) }
  }
  const seen = reads.trainers.get(npc)
  if (!seen) return list.map(row)
  const listed = new Set<ClassSpell>()
  return seen.s
    .flatMap((l): TrainerRow[] => {
      const [name, icon, rank = 0, level = 0] = facts.spells[l[0]] ?? [t('items.unknownSpell', { id: l[0] }), 0]
      const s = byId.get(l[0]) ?? byName.get(called(name, rank))
      if (!s) return [{ spell: l[0], name, rank, level: l[2] || level, skill: 0, cost: l[1], talent: false, races: 0, icon }]
      if (listed.has(s)) return []
      listed.add(s)
      return [row(s)]
    })
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name) || a.rank - b.rank)
}

/** What a trainer of no class teaches (a weapon master, a riding trainer), of a character's class: only what its class can have; null when nobody saw it. */
export function openTrainer(npc: number, cls: string | undefined, facts: TrainerFacts, reads: Reads): TrainerRow[] | null {
  if (!reads.trainers.has(npc)) return null
  const bit = cls && CLASS_IDS[cls] ? 1 << (CLASS_IDS[cls] - 1) : 0
  return classTrainer(npc, '', facts, reads).filter((r) => {
    const classes = facts.skills?.[r.spell]?.[1] ?? 0
    return !bit || !classes || (classes & bit) !== 0
  })
}

export interface ProfessionRank {
  name: string
  spell: number
  /** The most skill it allows. */
  most: number
  cost: number | null
  skill: number
  level: number
}

// The kinds of trainer the map's filter tells apart: the classes by the game's token, the professions by their English name
// with their skill line, and those any character goes to (Riding by the game's name of the skill too). icon: the game's own picture. told: the kind by what is written
// under the trainer's name, in English.
interface TrainerKind {
  part: 'classes' | 'professions' | 'rest'
  icon: number
  told: RegExp
  line?: number
}
export const TRAINER_KINDS: Record<string, TrainerKind> = {
  DRUID: { part: 'classes', icon: 625999, told: /Druid/ },
  HUNTER: { part: 'classes', icon: 626000, told: /Hunter|^Pet Trainer/ },
  MAGE: { part: 'classes', icon: 626001, told: /Mage|^Portal Trainer/ },
  PALADIN: { part: 'classes', icon: 626003, told: /Paladin|^Church of the Holy Light/ }, // Katherine the Pure: a paladin trainer by her title in the other languages
  PRIEST: { part: 'classes', icon: 626004, told: /Priest/ },
  ROGUE: { part: 'classes', icon: 626005, told: /Rogue/ },
  SHAMAN: { part: 'classes', icon: 626006, told: /Shaman/ },
  WARLOCK: { part: 'classes', icon: 626007, told: /Warlock/ },
  WARRIOR: { part: 'classes', icon: 626008, told: /Warrior/ },
  Alchemy: { part: 'professions', icon: 136240, line: 171, told: /Alchem/ },
  Blacksmithing: { part: 'professions', icon: 136241, line: 164, told: /Blacksmith|Armorsmith|Weaponsmith|(Armor|Weapon) Crafter/ },
  Cooking: { part: 'professions', icon: 133971, line: 185, told: /Cook/ },
  Enchanting: { part: 'professions', icon: 136244, line: 333, told: /Enchant/ },
  Engineering: { part: 'professions', icon: 136243, line: 202, told: /Engineer/ },
  'First Aid': { part: 'professions', icon: 135966, line: 129, told: /First Aid|Physician|Trauma Surgeon|Medic/ },
  Fishing: { part: 'professions', icon: 136245, line: 356, told: /Fish/ },
  Herbalism: { part: 'professions', icon: 136246, line: 182, told: /Herbal/ },
  Leatherworking: { part: 'professions', icon: 133611, line: 165, told: /Leather/ },
  Mining: { part: 'professions', icon: 136248, line: 186, told: /Mining|Miner/ },
  Skinning: { part: 'professions', icon: 134366, line: 393, told: /Skinn/ },
  Tailoring: { part: 'professions', icon: 136249, line: 197, told: /Tailor/ },
  weapons: { part: 'rest', icon: 135328, told: /^Weapon Master/ },
  Riding: { part: 'rest', icon: 132261, told: /Riding|Mechanostrider Pilot/ },
}

/** The kind of a trainer (a key of TRAINER_KINDS) by its title in English, or by what it is known to teach where the title does not say; none for the few neither tells. */
export const trainerKind = (npc: number, title: string): string | undefined =>
  Object.keys(TRAINER_KINDS).find((kind) => TRAINER_KINDS[kind]!.told.test(title)) ?? Object.keys(TRAINER_KINDS).find((kind) => professionWords(npc).startsWith(kind))

/** Whether a kind of trainer is for a character: its class, a profession it has learned, or one for everyone. While its class or its skills are not read, every one is. */
export function trainsFor(kind: string, cls: string | undefined, skills: unknown): boolean {
  if (CLASS_IDS[kind]) return !cls || kind === cls
  const line = TRAINER_KINDS[kind]?.line
  return !line || !Array.isArray(skills) || skills.some((s) => Array.isArray(s) && s[0] === line && Number(s[1]) > 0)
}

/** What an NPC teaches of the professions: each with the ranks it gives (as bits) and its recipes. From the lists; of one they do not have, from what was read at it. */
function teaches(npc: number, read?: TrainerRead): [string, number, number[]][] {
  const all = Object.entries(PROFESSIONS), some = ([, gives, recipes]: [string, number, number[]]): boolean => gives > 0 || recipes.length > 0
  const listed = all.map(([name, p]): [string, number, number[]] => [name, p.trainers[npc] ?? 0, p.teach.filter(([who]) => who.includes(npc)).flatMap(([, spells]) => spells)]).filter(some)
  if (listed.length || !read || read.c) return listed
  const spells = new Set(read.s.map((l) => l[0]))
  return all.map(([name, p]): [string, number, number[]] => [name, p.ranks.reduce((bits, r, i) => (spells.has(r[1]) ? bits | (1 << i) : bits), 0), p.teach.flatMap(([, s]) => s).filter((s) => spells.has(s))]).filter(some)
}

const SEEN = new Map(TRAINERS_SEEN.map((t) => [t.n, t]))

/** The words a profession trainer is searched by, in English as the game's own: its profession, and each rank it teaches ("enchanting artisan"). */
export function professionWords(npc: number): string {
  return teaches(npc, SEEN.get(npc))
    .flatMap(([profession, gives]) => [profession, ...PROFESSIONS[profession]!.ranks.filter((_, i) => gives & (1 << i)).map(([rank]) => rank)])
    .join(' ')
}

/** What a profession trainer teaches: its profession, the ranks it gives and its recipes by skill needed; null for an NPC that is none. */
export function professionTrainer(npc: number, facts: TrainerFacts, reads: Reads): { profession: string; skill: number; ranks: ProfessionRank[]; rows: TrainerRow[] } | null {
  const seen = reads.trainers.get(npc)
  for (const [profession, gives, recipes] of teaches(npc, seen)) {
    const p = PROFESSIONS[profession]!
    const ranks = p.ranks
      .filter((_, i) => gives & (1 << i))
      .map(([name, spell, most, cost, skill, level]) => ({ name, spell, most, cost: reads.lines.get(spell)?.[1] ?? cost, skill, level }))
    const rankSpells = new Set(p.ranks.map((r) => r[1]))
    const taught = seen ? seen.s.map((l) => l[0]).filter((s) => !rankSpells.has(s)) : recipes
    const rows = taught.map((spell): TrainerRow => {
      const l = reads.lines.get(spell), fee = p.fees[spell]
      return {
        spell,
        name: facts.spells[spell]?.[0] ?? t('items.unknownSpell', { id: spell }),
        rank: 0,
        level: l?.[2] ?? 0,
        skill: l?.[3] ?? fee?.[1] ?? 0,
        cost: l?.[1] ?? fee?.[0] ?? null,
        talent: false,
        races: 0,
        icon: facts.spells[spell]?.[1] ?? 0,
      }
    })
    rows.sort((a, b) => a.skill - b.skill || a.name.localeCompare(b.name))
    return { profession, skill: p.skill, ranks, rows }
  }
  return null
}
