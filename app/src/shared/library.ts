// The library books of WoW: Forever: 39 books lying about the world, each brought once to a librarian for a quest of its
// own. Where they lie is in the player's QuestieDB (libraryBooks in main/questie.ts); what became of each is in the
// character's sheet: the bags and the bank, and the quests done (Sheet.lua, the piece "library").

/** Who takes the books, by their numbers: Owen Thadd, Garion Wendell, and for the last ones Jennea Cannon and Oran Snakewrithe. */
export const LIBRARIANS: readonly number[] = [211022, 211033, 5497, 7825]

/** The items a character has in the bags or the bank, and the quests of the books it has handed in. */
export interface Library {
  held: Set<number>
  handed: Set<number>
}

/** From the pieces of a sheet, checked: nothing held nor handed in where they do not tell (no character, or an addon from before). */
export function libraryOf(pieces: Record<string, unknown> | undefined): Library {
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
  const items = [...list(pieces?.bags), ...list(pieces?.bank)].flatMap((bag) => list((bag as { s?: unknown } | null)?.s).map((slot) => list(slot)[1]))
  const numbers = (all: unknown[]): Set<number> => new Set(all.filter((n): n is number => typeof n === 'number'))
  return { held: numbers(items), handed: numbers(list(pieces?.library)) }
}
