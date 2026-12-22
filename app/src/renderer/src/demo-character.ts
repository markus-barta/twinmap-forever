// The visitor's own character in the live demo (M32-F4): what our server tells of it (server/src/character.ts), as the
// game's section char and the sheet the panels read. Blizzard gives the talents and the recipes by name, where a sheet has
// the talent's node and the recipe's spell: they are found by name in the game's files beside the page, in English as the
// names are.
import type { Character } from '../../../../server/src/character'
import type { Character as Char } from '../../shared/game'
import type { Sheet } from '../../shared/sheet'
import type { SpellFacts } from '../../shared/spells'
import type { TalentFacts } from '../../shared/talents'
import { tipsFrom, type Tips } from '../../shared/tips'
import { CLASS_IDS } from '../../shared/trainers'
import type { Part } from './own-character.svelte'

export type { Character }

/** The experience each level takes, from level 1 to 59: the column Total of the game's file GameTables/xp.txt (1391661),
 *  build 1.60.1.71542. Level 60 is the last. */
const XP = [
  400, 900, 1400, 2100, 2800, 3600, 4500, 5400, 6500, 7600, 8800, 10100, 11400, 12900, 14400, 16000, 17700, 19400, 21300, 23200,
  25200, 27300, 29400, 31700, 34000, 36400, 38900, 41400, 44300, 47400, 50800, 54500, 58600, 62800, 67100, 71600, 76100, 80800, 85700, 90700,
  95800, 101000, 106300, 111800, 117500, 123200, 129100, 135100, 141200, 147500, 153900, 160400, 167100, 173900, 180800, 187900, 195000, 202300, 209800,
]

const WORD = /^\p{L}{2,24}$/u
/** Name and surname as the server takes them, or null when they are not both there: it would say the same (whoFrom). */
export function nameFrom(name: string, surname: string): string | null {
  const words = `${name} ${surname}`.normalize('NFC').trim().split(/[\s-]+/)
  return words.length === 2 && words.every((word) => WORD.test(word)) ? words.join(' ') : null
}

/** Which text of app.visitor says why there is no character: from the answer's status, 0 when none came, and its error. */
export function refusal(status: number, error?: unknown): 'invalid' | 'none' | 'many' | 'off' {
  if (status === 400) return 'invalid'
  if (status === 404) return 'none'
  return status === 429 || (status === 503 && error === 'try again later') ? 'many' : 'off'
}

/** talents, spells: the game's files, null when they did not come; what needs them is then missing too. */
export function sheetFrom(told: Character, talents: TalentFacts | null, spells: SpellFacts | null, now: number): { char: Char; sheet: Sheet; tips: Tips; missing: Part[] } {
  const { tips, ...rest } = told.pieces
  const pieces: Record<string, unknown> = { ...rest }, missing = new Set(told.missing as Part[])
  if (told.talents && !talents) missing.add('talents')
  if (told.talents && talents) {
    const mask = 1 << ((CLASS_IDS[told.pieces.who.class ?? ''] ?? 0) - 1)
    const nodes = new Map(Object.values(talents.trees).find((tree) => tree.classes & mask)?.talents.map((x) => [x[5], x[0]]))
    pieces.talents = { free: 0, t: told.talents.flatMap(([name, rank, spell]) => (nodes.has(name) ? [[nodes.get(name), rank, spell]] : [])) }
  }
  if (told.recipes && !spells) missing.add('professions')
  if (told.recipes && spells) {
    const known = told.recipes.flatMap(([line, name]) => {
      // The game's files keep other spells of the same name, with far higher numbers: the recipe is the first made.
      const all = (spells.abilities[line] ?? []).filter((a) => a[3] && spells.spells[a[0]]?.[0] === name && name !== spells.lines[line]?.[0]).map((a) => a[0])
      return all.length ? [Math.min(...all)] : []
    })
    pieces.recipes = { known, seen: (told.pieces.skills ?? []).map(([line]) => line), listed: [], cats: [] }
  }
  const max = XP[told.char.level - 1]
  return {
    char: { ...told.char, ...(max && { max }) },
    sheet: { code: 'blizzard', rev: 1, pieces, at: Object.fromEntries(Object.keys(pieces).map((piece) => [piece, now])) },
    tips: tipsFrom(tips),
    missing: [...missing],
  }
}
