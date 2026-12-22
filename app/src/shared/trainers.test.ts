import { expect, test } from 'vitest'
import { gameFolderFrom, openClientFiles, registryInstallPath } from '../main/client-files'
import { sentKeys } from '../main/keys'
import type { Sheet } from './sheet'
import { MORE_DOORS } from './dungeon-doors'
import { DUNGEON_PINS } from './dungeon-pins'
import { DUNGEON_TRAINERS } from './dungeon-trainers'
import { classTrainer, professionTrainer, professionWords, TRAINER_KINDS, trainerFacts, trainerKind, trainerReads, trainsFor, type TrainerFacts, type TrainerRead } from './trainers'

const FACTS: TrainerFacts = {
  format: 1,
  classes: {
    9: [
      [348, 1, 'Immolate', 1, 0, 0, 135817],
      [695, 6, 'Shadow Bolt', 2, 0, 0, 136197],
      [697, 10, 'Summon Voidwalker', 0, 0, 0, 136221],
      [18867, 24, 'Shadowburn', 2, 0, 1, 136191],
    ],
  },
  spells: { 4037: ['Journeyman', 136243], 3922: ['Handful of Copper Bolts', 133588], 3958: ['Iron Strut', 133608] },
  makes: { 3922: 4359 },
  crafts: {},
  lines: {},
}
const NONE = trainerReads({})
const sheet = (trainers: TrainerRead[], at: number): Sheet => ({ code: 'c', rev: 1, pieces: { trainers }, at: { trainers: at } })

test("before any trainer is seen, a class trainer teaches the game's list, by level, with no costs", () => {
  expect(classTrainer(5172, 'WARLOCK', FACTS, NONE).map((r) => [r.level, r.name, r.rank, r.cost, r.talent])).toEqual([
    [1, 'Immolate', 1, null, false],
    [6, 'Shadow Bolt', 2, null, false],
    [10, 'Summon Voidwalker', 0, null, false],
    [24, 'Shadowburn', 2, null, true],
  ])
  expect(classTrainer(5172, 'DEATHKNIGHT', FACTS, NONE)).toEqual([])
})

test('a spell a quest teaches says which quest, as One for All lists them', () => {
  expect(classTrainer(5172, 'WARLOCK', FACTS, NONE).map((r) => r.quest)).toEqual([undefined, undefined, 'The Binding', undefined])
})

test('a trainer seen in the game says what it teaches; its costs go to every trainer of the class; the newest reading wins', () => {
  // Catubbio saw Briarthorn: the voidwalker is a quest's, not the trainer's; a spell the game's list lacks has its number. Another character saw him before, at other prices.
  const reads = trainerReads({
    old: sheet([{ n: 5172, c: 'WARLOCK', s: [[695, 90, 6, 0]] }], 1),
    catubbio: sheet([{ n: 5172, c: 'WARLOCK', s: [[348, 10, 1, 0], [695, 100, 6, 0], [18867, 1800, 24, 0], [1225228, 0, 1, 0]] }], 2),
  })
  expect(classTrainer(5172, 'WARLOCK', FACTS, reads).map((r) => [r.level, r.name, r.cost])).toEqual([
    [1, 'Immolate', 10],
    [1, 'Spell 1225228', 0],
    [6, 'Shadow Bolt', 100],
    [24, 'Shadowburn', 1800],
  ])
  // Another warlock trainer, never seen: the game's list, with the costs read at Briarthorn.
  expect(classTrainer(906, 'WARLOCK', FACTS, reads).map((r) => r.cost)).toEqual([10, 100, null, 1800])
})

test('a profession trainer gives the ranks it teaches and its recipes by skill, at the costs it asked when seen', () => {
  const p = professionTrainer(5174, FACTS, NONE)!
  expect(p.profession).toBe('Engineering')
  expect(p.skill).toBe(202)
  expect(p.ranks.map((r) => [r.name, r.most, r.cost, r.skill, r.level])).toEqual([
    ['Apprentice', 75, 10, 0, 5],
    ['Journeyman', 150, 450, 50, 10],
    ['Expert', 225, 4500, 125, 20],
  ])
  expect(p.rows[0]).toMatchObject({ name: 'Handful of Copper Bolts', skill: 30, cost: 115 })
  // Seen in the game: what it teaches, and its prices.
  const reads = trainerReads({ c: sheet([{ n: 5174, s: [[4038, 5000, 20, 125], [3958, 999, 0, 190]] }], 1) })
  const seen = professionTrainer(5174, FACTS, reads)!
  expect(seen.ranks.find((r) => r.name === 'Expert')!.cost).toBe(5000)
  expect(seen.rows.map((r) => [r.name, r.skill, r.cost])).toEqual([['Iron Strut', 190, 999]])
  expect(professionTrainer(5172, FACTS, NONE), 'a class trainer').toBeNull()
  // In no list: the profession its recipes are of, and nothing for one of a class.
  const hermit = professionTrainer(251684, FACTS, trainerReads({}, [{ n: 251684, s: [[4038, 5000, 20, 125], [3958, 999, 0, 190]] }]))!
  expect([hermit.profession, hermit.ranks.map((r) => r.name), hermit.rows.map((r) => r.name)]).toEqual(['Engineering', ['Expert'], ['Iron Strut']])
  expect(professionTrainer(251684, FACTS, trainerReads({}, [{ n: 251684, c: 'ROGUE', s: [[3958, 999, 0, 190]] }]))).toBeNull()
})

test("the trainers of the participation programme come after the player's own: a trainer never seen here, and costs read nowhere else", () => {
  const seen: TrainerRead[] = [{ n: 906, c: 'WARLOCK', s: [[348, 9, 1, 0], [697, 400, 10, 0]] }, { n: 5172, c: 'WARLOCK', s: [[348, 1, 1, 0]] }]
  const reads = trainerReads({ catubbio: sheet([{ n: 5172, c: 'WARLOCK', s: [[348, 10, 1, 0]] }], 2) }, seen)
  expect(reads.trainers.get(5172)!.s).toEqual([[348, 10, 1, 0]])
  expect(classTrainer(906, 'WARLOCK', FACTS, reads).map((r) => [r.name, r.cost])).toEqual([['Immolate', 10], ['Summon Voidwalker', 400]])
})

test('a reading the app cannot use is left out', () => {
  const bad = { c: { code: 'c', rev: 1, pieces: { trainers: [null, { n: 'x', s: [] }, { n: 1, s: [[1, 'free'], 'line', [2, 30, 1, 0]] }] }, at: {} } } as unknown as Record<string, Sheet>
  const reads = trainerReads(bad)
  expect([...reads.trainers.keys()]).toEqual([1])
  expect([...reads.lines.keys()]).toEqual([2])
})

// The player's game: the warlock's spells up to level 30, as One for All lists them (its Data/TrainerSpells.lua),
// with two more the game lists and One for All does not: Bane of Havoc (Forever's, at 1) and the first rank of
// Conflagrate (a talent of Forever's trees, which are not in the table Talent). The summons come by quests in the
// game: the trainer's own list leaves them out once seen. And the engineering trainer of Ironforge.
const real = gameFolderFrom([registryInstallPath()])
test.skipIf(!real)("the real game lists the warlock's spells by level, and Springspindle Fizzlegear teaches engineering", () => {
  const facts = trainerFacts(openClientFiles(real!, sentKeys(real!)))!
  const warlock = classTrainer(5172, 'WARLOCK', facts, NONE).filter((r) => r.level <= 30)
  expect(warlock.map((r) => `${r.level} ${r.name}${r.rank ? ' ' + r.rank : ''}${r.talent ? ' T' : ''}`).join(' | ')).toBe(
    '1 Bane of Havoc | 1 Immolate 1 | 1 Summon Imp | 4 Corruption 1 | 4 Curse of Weakness 1 | 6 Life Tap 1 | 6 Shadow Bolt 2 | 8 Bane of Agony 1 | 8 Fear 1 | ' +
      '10 Create Healthstone 1 | 10 Demon Skin 2 | 10 Drain Soul 1 | 10 Immolate 2 | 10 Summon Voidwalker | 12 Curse of Weakness 2 | 12 Health Funnel 1 | ' +
      '12 Shadow Bolt 3 | 14 Corruption 2 | 14 Curse of Recklessness 1 | 14 Drain Life 1 | 16 Life Tap 2 | 16 Unending Breath | 18 Bane of Agony 2 | ' +
      '18 Create Soulstone 1 | 18 Searing Pain 1 | 20 Curse of the Elements 1 | 20 Demon Armor 1 | 20 Health Funnel 2 | 20 Immolate 3 | 20 Rain of Fire 1 | ' +
      '20 Ritual of Summoning | 20 Shadow Bolt 4 | 20 Summon Incubus | 20 Summon Succubus | 22 Create Healthstone 2 | 22 Curse of Weakness 3 | ' +
      '22 Drain Life 2 | 22 Eye of Kilrogg | 24 Corruption 3 | 24 Drain Mana 1 | 24 Drain Soul 2 | 24 Sense Demons | 24 Shadowburn 2 T | 25 Conflagrate 1 T | ' +
      '26 Curse of Tongues 1 | 26 Detect Invisibility 1 | 26 Life Tap 3 | 26 Searing Pain 2 | 28 Bane of Agony 3 | 28 Banish 1 | 28 Create Firestone 1 | ' +
      '28 Curse of Recklessness 2 | 28 Health Funnel 3 | 28 Shadow Bolt 5 | 30 Create Soulstone 2 | 30 Curse of the Elements 2 | 30 Demon Armor 2 | ' +
      '30 Drain Life 3 | 30 Hellfire 1 | 30 Immolate 4 | 30 Subjugate Demon 1 | 30 Summon Felhunter',
  )
  expect(warlock.every((r) => r.icon > 0)).toBe(true)
  // Every class has its list.
  for (const cls of [1, 2, 3, 4, 5, 7, 8, 9, 11]) {
    expect(facts.classes[cls]!.length, `class ${cls}`).toBeGreaterThan(100)
    // Each spell once: the panel lists them by number.
    expect(new Set(facts.classes[cls]!.map((s) => s[0])).size, `class ${cls} once`).toBe(facts.classes[cls]!.length)
  }
  // The quests' spells, as One for All lists them.
  expect(classTrainer(906, 'WARLOCK', facts, NONE).filter((r) => r.quest !== undefined).map((r) => `${r.name} ${r.quest}`)).toEqual([
    'Summon Voidwalker The Binding', 'Summon Incubus The Binding', 'Summon Succubus The Binding', 'Summon Felhunter The Binding', 'Inferno ', 'Ritual of Doom ',
  ])

  const engineering = professionTrainer(5174, facts, NONE)!
  expect(engineering.ranks.map((r) => r.name)).toEqual(['Apprentice', 'Journeyman', 'Expert'])
  expect(engineering.rows).toHaveLength(49)
  expect(engineering.rows.every((r) => !r.name.startsWith('Spell ') && r.cost !== null)).toBe(true)
  expect(engineering.rows.find((r) => r.name === 'Arclight Spanner')).toMatchObject({ skill: 50, cost: 150 })
  // Shown in game by Briarthorn and Springspindle, on 17 November 2026, though in neither list: their names still come.
  expect([17962, 1230656, 1249634].map((s) => facts.spells[s]?.[0])).toEqual(['Conflagrate', 'Reagent Bot', 'Sandpaper'])
  // A recipe makes its item: Copper Tube.
  expect(facts.makes[3924]).toBe(4361)
  // What recipes take (M10-F4), from the game's own table: Iron Strut 2 Iron Bar; Bolt of Silk Cloth 4 Silk Cloth; Rough Dynamite makes 2;
  // Smelt Silver is Mining's. As One for All lists them (its Data/Professions), all of its 2176 recipes there.
  expect(facts.crafts[3958]).toEqual([202, 4387, 1, 3575, 2])
  expect(facts.crafts[3839]).toEqual([197, 4305, 1, 4306, 4])
  expect(facts.crafts[3919]?.slice(0, 3)).toEqual([202, 4358, 2])
  expect(facts.crafts[2658]?.slice(0, 2)).toEqual([186, 2842])
  expect([197, 186].map((l) => facts.lines[l])).toEqual(['Tailoring', 'Mining'])
  expect(Object.keys(facts.crafts).length).toBeGreaterThan(2000)
}, 60_000)

test('a profession trainer is searched by its profession and the ranks it teaches', () => {
  expect(professionWords(11073)).toBe('Enchanting Apprentice Journeyman Expert Artisan') // Annora gives every rank
  expect(professionWords(8696)).toBe('Cooking') // Henry Stern: a recipe, no rank
  expect(professionWords(1)).toBe('')
  expect(professionWords(249235)).toMatch(/^Engineering/) // Kaylaena Springwhisper: in no list, as players saw her
})

test('the kind of a trainer comes from its English title, then from what it is known to teach', () => {
  const titles: [string, string | undefined][] = [
    ['Paladin Trainer', 'PALADIN'], ['Pet Trainer', 'HUNTER'], ['Portal Trainer', 'MAGE'], ['Grand Master Rogue', 'ROGUE'], ['High Priest', 'PRIEST'], ['Church of the Holy Light', 'PALADIN'],
    ['Journeyman Blacksmith', 'Blacksmithing'], ['Special Weapon Crafter', 'Blacksmithing'], ['Weapon Master', 'weapons'], ['Trauma Surgeon', 'First Aid'], ['Fishing Trainer & Supplies', 'Fishing'],
    ['Master Tribal Leatherworker', 'Leatherworking'], ['Mechanostrider Pilot', 'Riding'], ['Stablemaster and Riding Trainer', 'Riding'], ['Cenarion Circle', undefined], ['', undefined],
  ]
  for (const [title, kind] of titles) expect(trainerKind(0, title), title).toBe(kind)
  expect(trainerKind(8696, ''), 'Henry Stern has no title').toBe('Cooking')
  expect(trainerKind(2818, 'Superior Butcher')).toBe('Cooking')
  // In no list, and the title does not say: by the recipes players saw them teach.
  expect([[249235, 'Cenarion Circle'], [251684, ''], [249968, ''], [259585, 'Emerald Circle']].map(([npc, title]) => trainerKind(npc as number, title as string))).toEqual(['Engineering', 'Engineering', 'Cooking', 'Alchemy'])
})

test('Only mine: the class, the professions learned and what is for everyone; all while nothing is read', () => {
  const skills = [[164, 95, 150], [185, 80, 150], [356, 60, 75], [171, 0, 0]]
  expect(Object.keys(TRAINER_KINDS).filter((kind) => trainsFor(kind, 'PALADIN', skills))).toEqual(['PALADIN', 'Blacksmithing', 'Cooking', 'Fishing', 'weapons', 'Riding'])
  expect(Object.keys(TRAINER_KINDS).every((kind) => trainsFor(kind, undefined, undefined))).toBe(true)
  expect(trainsFor('Alchemy', 'PALADIN', undefined), 'skills not read yet').toBe(true)
})

test('each trainer inside a dungeon teaches a profession and stands within the map of its dungeon', () => {
  const within = (map: number, u: number, v: number): boolean => DUNGEON_PINS.some((d) => d.map === map && u >= d.bounds[0] && u <= d.bounds[2] && v >= d.bounds[1] && v <= d.bounds[3])
  for (const [npc, { map, u, v, door }] of Object.entries(DUNGEON_TRAINERS)) {
    expect(professionWords(+npc)).not.toBe('')
    expect(within(map, u, v)).toBe(true)
    // The door it is reached by: one the map of the dungeon shows inside.
    if (door) {
      const inside = MORE_DOORS.find((d) => d.map === map && d.entrance === door)?.inside
      expect(inside && within(map, ...inside)).toBe(true)
    }
  }
})
