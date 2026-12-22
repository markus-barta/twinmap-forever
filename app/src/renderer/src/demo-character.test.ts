import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { characterFrom } from '../../../../server/src/character'
import { experience } from '../../shared/link'
import { professionsOf } from '../../shared/professions'
import type { SpellFacts } from '../../shared/spells'
import { treeOf, type TalentFacts } from '../../shared/talents'
import { nameFrom, refusal, sheetFrom } from './demo-character'

// The answers of Blizzard the server is tried with (a character that does not exist), as the server tells them.
const PAGES = JSON.parse(readFileSync(new URL('../../../../server/src/character.fixture.json', import.meta.url), 'utf8'))
const told = (without: string[] = []) => {
  const parts = { equipment: '/equipment', portrait: '/character-media', statistics: '/statistics', talents: '/specializations', professions: '/professions', quests: '/quests', done: '/quests/completed' }
  return characterFrom('eu', PAGES[''], Object.fromEntries(Object.entries(parts).filter(([part]) => !without.includes(part)).map(([part, page]) => [part, PAGES[page]])))
}
// Two trees with a talent of the same name: the class's is the one. Two spells of one name: the first is the recipe.
const TALENTS: TalentFacts = {
  format: 1,
  trees: {
    1: { classes: 1 << 7, tabs: [['Arcane', 1]], talents: [[10, 0, 0, 0, 5, 'Suppression', 1]], arrows: [] },
    2: { classes: 1 << 8, tabs: [['Affliction', 1]], talents: [[20, 0, 0, 0, 5, 'Suppression', 1], [21, 0, 0, 1, 5, 'Improved Corruption', 1], [22, 0, 1, 1, 5, 'Improved Imp', 1]], arrows: [] },
  },
}
const SPELLS: SpellFacts = {
  format: 1,
  spells: { 1239001: ['Smelt Tin', '', 0, 0], 3304: ['Smelt Tin', '', 0, 0], 2575: ['Mining', '', 0, 0], 2538: ['Charred Wolf Meat', '', 0, 0], 2539: ['Spiced Wolf Meat', '', 0, 0], 2540: ['Roasted Boar Meat', '', 0, 0] },
  lines: { 186: ['Mining', 1, 11, 0], 185: ['Cooking', 1, 9, 0] },
  abilities: { 186: [[1239001, 65, 85, 2946, 0], [3304, 65, 85, 2946, 0], [2575, 0, 0, 2946, 0]], 185: [[2538, 45, 85, 2939, 0], [2539, 45, 85, 2939, 0], [2540, 45, 85, 2939, 0]] },
  makes: {},
}

test('talents, recipes and experience: found in the files of the game by their names', () => {
  const { char, sheet, tips, missing } = sheetFrom(told(), TALENTS, SPELLS, 5)
  expect(char).toEqual({ name: 'Castor Twinmap', level: 31, xp: 40868, max: 50800, side: 'A', region: 'EU', rs: 'Normal' })
  expect(Math.round(experience(char)?.percent ?? 0)).toBe(80)
  expect(sheet.pieces.talents).toEqual({ free: 0, t: [[20, 5, 18174], [21, 5, 17810]] })
  expect(treeOf(sheet.pieces.talents, 9, TALENTS)).toMatchObject({ spent: 10, free: 0 })
  expect(sheet.pieces.recipes).toEqual({ known: [3304, 2538, 2539], seen: [186, 185], listed: [], cats: [] })
  expect(professionsOf(sheet.pieces, SPELLS).map((p) => [p.name, p.rank, p.seen, p.known.length, p.unknown.length])).toEqual([['Mining', 120, true, 1, 0], ['Cooking', 76, true, 2, 0]])
  expect(sheet.pieces.tips).toBeUndefined()
  expect(tips['item:7050']?.[0]).toEqual(['Silk Headband', '1eff00'])
  expect(sheet.at.gear).toBe(5)
  expect(missing).toEqual([])
})

test('a part that did not come is missing, with the files of the game or without them', () => {
  expect(sheetFrom(told(['talents', 'professions']), TALENTS, SPELLS, 0).missing.sort()).toEqual(['professions', 'talents'])
  expect(sheetFrom(told(), null, null, 0).missing).toEqual(['talents', 'professions'])
  expect(sheetFrom(told(['talents']), TALENTS, SPELLS, 0).sheet.pieces.talents).toBeUndefined()
})

test('at the last level there is no bar', () => {
  const last = told()
  last.char.level = 60
  expect(sheetFrom(last, null, null, 0).char.max).toBeUndefined()
})

test('a name is asked for only with its surname, and an answer that is no character says why', () => {
  expect(nameFrom(' Castor ', 'Twinmap')).toBe('Castor Twinmap')
  expect(nameFrom('castor-twinmap', '')).toBe('castor twinmap')
  for (const [name, surname] of [['Castor', ''], ['', ''], ['Castor', 'T'], ['Castor', 'Twin map'], ['Castor2', 'Twinmap']] as const) expect(nameFrom(name, surname)).toBeNull()
  expect([refusal(400), refusal(404), refusal(429), refusal(503, 'try again later'), refusal(503, 'off'), refusal(502, 'try again later'), refusal(0), refusal(500)]).toEqual(['invalid', 'none', 'many', 'many', 'off', 'off', 'off', 'off'])
})
