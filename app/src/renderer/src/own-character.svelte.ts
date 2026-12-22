// The visitor's own character in the live demo of the site (M32), for the panels that say what Blizzard does not give of it.
// Only demo.ts and Visitor.svelte set this: in the app and on a phone it stays as here, and the panels as they are.

/** What Blizzard may not give of a character (server/src/character.ts, missing). */
export type Part = 'equipment' | 'portrait' | 'statistics' | 'talents' | 'professions' | 'quests' | 'done'

export interface Own {
  /** Name and surname, the key of its sheet, and the name alone. */
  key: string
  first: string
  region: string
  /** "Level 24 Gnome Warlock", and the colour of its class. */
  line: string
  color: string
  /** Blizzard's address of its picture, the whole figure on no ground. */
  portrait?: string
  missing: Part[]
  /** Its quests were found: until then the panel Quests does not say that the log is empty. */
  quests: boolean
}

export const visitor = $state<{
  /** The page is the demo: the name at the start of the top row opens the box where a character's name is written. */
  here: boolean
  /** That box is open (Visitor.svelte). */
  open: boolean
  /** The character on show, null while it is Castor of the recording. */
  own: Own | null
  /** The recorded session on show (demo-run.ts), null for Castor's: a new one begins in another zone, and the map goes there. */
  run: string | null
}>({ here: false, open: false, own: null, run: null })
