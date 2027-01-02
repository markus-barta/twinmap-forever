// What the app knows about the character and about its link with the game: the one place.
// It is fed the readings of the strip, one after the other, and nothing else changes it.
import type { MinimapPlace } from './minimap'
import { withMessage, type ExtPanel } from './ext'
import { minutesFrom } from './light'
import { PROTOCOL, type Reading } from './strip'
import { t } from './i18n'

/** Where the character is. Every field is missing when the game does not tell. */
export interface Position {
  zone?: string
  sub?: string
  /** The game's id of the zone map. */
  map?: number
  /** Percent of the zone map, 0 to 100. */
  x?: number
  y?: number
  /** Degrees, anticlockwise from north. */
  facing?: number
  /** True under a roof: in a cave, a mine, a house. Missing in the open. */
  indoors?: boolean
  /** Yards a second the character runs, standing still too: on a mount, the mount's. Missing from an addon that does not tell. */
  speed?: number
  /** True on a mount. */
  mount?: boolean
  /** The look of that mount, a row of CreatureDisplayInfo; missing when the game does not tell which it is. */
  ride?: number
  /** True on a flight master's flight. */
  taxi?: boolean
  /** True in the water, off the ground. */
  swim?: boolean
  /** The form or stance the character is in, by the game's number; then, a moment later, the look and the file of the model the game shows of it, 0 for what it does not tell. */
  form?: [id: number, look?: number, file?: number]
  /** The dungeon, raid or battleground the character is inside; missing in the open world. */
  inst?: Instance
  /** Seconds the last loading screen lasted, told for a few seconds after it: the app drops the samples of the minimap taken meanwhile (samples.ts). */
  load?: number
  /** True in a fight: only the position comes through, the rest waits for its end. */
  combat?: boolean
  /** In a fight: the panels of other addons with something new that waits for its end, by the section each comes in. */
  held?: string[]
}

/** Level and experience. At the level cap the game tells no experience. */
export interface Character {
  level: number
  xp?: number
  /** Experience this level takes. */
  max?: number
  /** Rested experience still to spend. */
  rested?: number
  /** True in an inn or a city, where a character logged out gains rested experience faster. */
  resting?: boolean
  /** "A" for the Alliance, "H" for the Horde. */
  side?: string
  /** Name and surname, as the character sheets are kept by (shared/sheet.ts). */
  name?: string
  /** What tells the auction house (shared/ah.ts): the region ("EU"), the ruleset as the game names it, in a town of the neutral house. */
  region?: string
  rs?: string
  nh?: boolean
}

export interface Instance {
  /** The game's number of the instance: the same as of its map in the game's files. */
  id: number
  /** As the game names it, in the player's language. */
  name?: string
  /** "party", "raid", "pvp". */
  kind?: string
  /** Where the character is, in yards of the world: x to the north, y to the west. Missing when the game does not tell addons. */
  x?: number
  y?: number
  /** The level the character is on, from 0, where rooms lie over rooms: found by the app from the minimap, not sent by the game. */
  level?: number
  /** True while the minimap shows the open ground of the dungeon, no room: the character is under the sky. Found by the app, as the level. */
  open?: boolean
  /** Where the minimap is on the game's window: sent inside dungeons and raids only, where the app finds the place from it (minimap.ts). */
  mini?: MinimapPlace
  /** The height the character stands at, yards of the instance: told by the app where the place came from the flight masters (main/minimap.ts), not sent by the game. */
  z?: number
  /** Inside dungeons and raids: the place the addon found from the distances to the flight masters (Distance.lua), yards of the instance, x to the north, y to the west, z the height, r how far the distances miss it. */
  far?: Far
}

export interface Far {
  x: number
  y: number
  z: number
  r: number
  /** Seconds since the place was found, to a tenth; missing from an older addon. */
  a?: number
  /** True when the place is the one MapUtils' locator found. */
  m?: boolean
  /** True when the place is the one Dungeon Maps Navigation's locator found. */
  n?: boolean
}

interface ProtocolMismatch {
  addon: number
  app: number
  /** Which of the two is behind. */
  update: 'app' | 'addon'
  message: string
}

export interface GameState {
  /** The latest data of each section the addon sent, by name. */
  sections: { pos?: Position; char?: Character; [name: string]: unknown }
  /** When each section last arrived whole, in milliseconds. */
  updatedAt: Record<string, number>
  /** The panels of other addons, by id (ext.ts), not checked yet: main alone has them (main/ext.ts). Missing while none came. */
  ext?: Record<string, ExtPanel>
  /** When the game's interface last started over (a login, a /reload), or was first heard. */
  since?: number
  /** Milliseconds the server's clock is ahead of this PC's (behind when negative). Missing until the addon tells its second. */
  ahead?: number
  /** Set while the addon speaks a protocol this app does not. */
  protocol: ProtocolMismatch | null
  /** Blocks read, blocks that went by unseen, and strips seen but unreadable. */
  blocks: number
  lost: number
  corrupt: number
  /** When a strip was last seen that did not read: there, but changed on the way (a filter of the graphics card) or covered. */
  corruptAt?: number
}

// A protocol is told only by a strip whose sum holds (strip.ts), and still believed only when
// it comes this many times in a row.
const MISMATCH_AFTER = 3

export function protocolMismatch(addon: number, automaticUpdates = true): ProtocolMismatch {
  const update = addon > PROTOCOL ? 'app' : 'addon'
  const newer = automaticUpdates ? 'app.link.newerAddon' : 'app.link.newerAddonMove'
  const message = t(update === 'app' ? newer : 'app.link.olderAddon', { addon, app: PROTOCOL })
  return { addon, app: PROTOCOL, update, message }
}

/** Minutes the hour of the game may be off the one counted on from the last before it has to be told twice. */
const HOUR_OFF = 10
/** Milliseconds the server's clock may seem slower than it was told before, for the way of the strip, before this PC's clock was set anew. */
const AHEAD_LESS = 3000
/** Milliseconds between the two: the addon looks at the hour every 15 seconds. */
const HOUR_AGAIN = 5000

/** oddHour: told when the game gives an hour that is not taken yet, with that and the one counted, in minutes since midnight. */
export function createGame(automaticUpdates = true, oddHour: (told: number, counted: number) => void = () => {}): { state: GameState; feed: (reading: Reading, now?: number) => void } {
  const state: GameState = { sections: {}, updatedAt: {}, protocol: null, blocks: 0, lost: 0, corrupt: 0 }
  const pending = new Map<string, { version: number; parts: Map<number, string> }>()
  // The text of each section as it last came: sent again the same (the addon repeats some every few seconds), the
  // section stays the very object it was, so whoever holds it sees nothing changed by its reference alone (M25-F4).
  const texts = new Map<string, string>()
  let lastId: number | null = null
  let lastKey = ''
  // Another character: the sections of the one before that the new one has not sent since the game's interface started
  // over (a guide addon, Questie, turned off for this character) are dropped, not shown as if they were its own.
  let who: string | undefined
  let since = 0
  let foreign = { protocol: -1, times: 0 }

  // The hour of the game's day, which the light of the 3D view follows: one far off the hour counted on from the last is taken
  // only when it is told again. Told once, it would light the map as by day for a moment in the middle of the night.
  let odd: { minutes: number; at: number } | null = null
  const near = (told: number, from: number, at: number, now: number): boolean => {
    const off = Math.abs(told - from - (now - at) / 60000) % 1440
    return Math.min(off, 1440 - off) <= HOUR_OFF
  }
  function hourTaken(data: unknown, now: number): boolean {
    const told = minutesFrom(data), last = minutesFrom(state.sections.time), at = state.updatedAt.time
    const again = told !== null && odd !== null && near(told, odd.minutes, odd.at, now)
    if (told === null || last === null || at === undefined || near(told, last, at, now) || (again && now - odd!.at >= HOUR_AGAIN)) {
      odd = null
      return true
    }
    if (!again) {
      odd = { minutes: told, at: now }
      oddHour(told, Math.floor(last + (now - at) / 60000) % 1440)
    }
    return false
  }

  function feed(reading: Reading, now = Date.now()): void {
    if (reading.kind === 'none') return
    if (reading.kind === 'corrupt') {
      state.corrupt++
      state.corruptAt = now
      return
    }
    if (reading.kind === 'protocol') {
      foreign = { protocol: reading.protocol, times: foreign.protocol === reading.protocol ? foreign.times + 1 : 1 }
      if (foreign.times >= MISMATCH_AFTER) state.protocol = protocolMismatch(reading.protocol, automaticUpdates)
      return
    }
    foreign = { protocol: -1, times: 0 }
    state.protocol = null

    // The same block is read many times while it is up, and once more in negative.
    const key = `${reading.id}:${reading.section}:${reading.version}:${reading.part}:${reading.text}`
    if (key === lastKey) return
    lastKey = key
    state.blocks++
    // The number restarts when the game's interface reloads: going down is not a loss.
    if (lastId !== null && reading.id > lastId) state.lost += reading.id - lastId - 1
    if (lastId !== null && reading.id < lastId) state.since = since = now
    state.since ??= now
    lastId = reading.id

    let section = pending.get(reading.section)
    if (!section || section.version !== reading.version) {
      section = { version: reading.version, parts: new Map() }
      pending.set(reading.section, section)
    }
    section.parts.set(reading.part, reading.text)
    if (section.parts.size < reading.total) return
    pending.delete(reading.section)

    let json = ''
    for (let part = 1; part <= reading.total; part++) json += section.parts.get(part) ?? ''
    if (texts.get(reading.section) === json) {
      state.updatedAt[reading.section] = now
      return
    }
    try {
      const data: unknown = JSON.parse(json)
      if (typeof data !== 'object' || data === null) throw new Error('not an object')
      // A message of a panel of another addon, not a section: it says what changed, and each counts.
      if (reading.section.startsWith('ext_')) {
        state.ext = withMessage(state.ext ?? {}, data, now, reading.section)
        return
      }
      if (reading.section === 'time') {
        // A second told in whole ones, so half of one more on the average, and at times late: the most of them is the nearest.
        const s = (data as { s?: unknown }).s, ahead = typeof s === 'number' ? s * 1000 + 500 - now : null
        if (ahead !== null && (state.ahead === undefined || ahead > state.ahead || state.ahead - ahead > AHEAD_LESS)) state.ahead = ahead
        if (!hourTaken(data, now)) return
      }
      state.sections[reading.section] = data
      state.updatedAt[reading.section] = now
      texts.set(reading.section, json)
      const name = reading.section === 'char' ? (data as Character).name : undefined
      if (name !== undefined && who !== undefined && name !== who)
        for (const key of Object.keys(state.sections))
          if ((state.updatedAt[key] ?? 0) < since) {
            delete state.sections[key]
            delete state.updatedAt[key]
            texts.delete(key)
          }
      if (name !== undefined && who !== undefined && name !== who && state.ext) state.ext = Object.fromEntries(Object.entries(state.ext).filter(([, p]) => p.at >= since))
      if (name !== undefined) who = name
    } catch {
      state.corrupt++ // every block passed its checksum, yet the whole does not read: parts of two versions
    }
  }

  return { state, feed }
}
