// The rested experience of every character the app has seen, for the picker (Picker.svelte): what the game told when it
// was last in game, and what it gained since, logged out. The game tells no addon about a character that is not in game.
import type { Character } from './game'

export interface Rest {
  level: number
  xp: number
  /** Experience its level takes. */
  max: number
  rested: number
  /** In an inn or a city when last heard of: it gains four times as much there. */
  resting: boolean
  /** When it was last heard of, in milliseconds. */
  at: number
}
/** By the character's full name, as the sheets. */
export type Rests = Record<string, Rest>

// The rules of Forever, as in Classic: of a level, in eight hours logged out in an inn or a city; a quarter of it anywhere
// else; at most a level and a half.
// ponytail: the Legacy talent Well Rested (4% more a rank, up to 5) is not counted, so who has it gains a little more than
// told; the game's own number comes back at its next login. Read its rank in the sheet if players ask.
const EIGHT_HOURS = 8 * 3_600_000
const GAINED = 0.05
const AWAY = 0.25
const MOST = 1.5

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

/** What to keep of a character in game; null at the level cap, where the game tells no experience. */
export function restOf(char: Partial<Character>, now: number): Rest | null {
  const { level, xp, max, rested } = char
  if (!isNumber(level) || !isNumber(xp) || !isNumber(max) || !max) return null
  return { level, xp, max, rested: isNumber(rested) ? rested : 0, resting: char.resting === true, at: now }
}

/** The file as it was read, checked. */
export function restsFrom(read: unknown): Rests {
  if (typeof read !== 'object' || read === null || Array.isArray(read)) return {}
  return Object.fromEntries(Object.entries(read as Record<string, Partial<Rest> | null>).flatMap(([key, r]) => {
    const rest = r && isNumber(r.at) ? restOf(r, r.at) : null
    return rest ? [[key, rest]] : []
  }))
}

/** How much of a level is rested by now, from 0 to 1.5. live: it is in game, where nothing is gained. */
export function restedNow(r: Rest, now: number, live: boolean): number {
  const had = r.rested / r.max
  if (live) return had
  const gained = (Math.max(0, now - r.at) / EIGHT_HOURS) * GAINED * (r.resting ? 1 : AWAY)
  return Math.max(had, Math.min(MOST, had + gained)) // never less than the game told
}
