// What the main process tells the window about its link with the game, a few times a second.
import type { GameState } from './game'
import { t } from './i18n'
import type { Rides } from './timetable'

export interface LinkSnapshot {
  /** Present only on macOS while Screen Recording permission is missing. */
  screenRecording?: false
  /** The game's window: not found, minimized (nothing to read), or on screen. */
  game: 'closed' | 'minimized' | 'open'
  state: GameState
  /** Seconds since the app started reading. */
  seconds: number
  /** Rows of pixels read so far. */
  reads: number
  /** Processor time the main process used since it started, as a percent of one core. */
  cpu: number
  /** Inside a dungeon or a raid: why the place is not known, when it is not, and for how many milliseconds. */
  inside?: { why?: string; lostFor?: number } | null
  /** No strip reads, and the top left corner of the game's window, where it starts, is off the screens or covered; the right edge is not. */
  cornerHidden?: true
  /** No strip reads, and the line at its edge looks like the strip sharpened by a filter on the game's picture. */
  filtered?: true
  /** The player pressed Pause: the strip is not read, and the addon was asked to stop drawing it. */
  paused?: boolean
  /** What the character's own rides said of the ships (timetable.ts). */
  rides?: Rides
  /** When the pause was last taken back (ms since 1970): the addon takes a few seconds to draw again. */
  resumedAt?: number
}

/**
 * The snapshot with each section that has not arrived again since `before` kept as the very object of `before`. A snapshot
 * crosses to the window as a copy, every object new: without this every value the window works out from a section changed
 * at every snapshot, and the map made all its pins again each time (M25-F1).
 */
export function keptSections(before: LinkSnapshot | null, next: LinkSnapshot): LinkSnapshot {
  if (!before) return next
  const was = before.state, is = next.state, sections = { ...is.sections }
  for (const key of Object.keys(sections)) if (is.updatedAt[key] !== undefined && is.updatedAt[key] === was.updatedAt[key] && key in was.sections) sections[key] = was.sections[key]
  return { ...next, state: { ...is, sections } }
}

/** The sections the window reads (App.svelte, and linkStatus): the only ones sent to it and to the phones. Main keeps the rest (sheet, questie, quests, objectives, model). */
export const WINDOW_SECTIONS = ['addonroute', 'bg', 'char', 'dead', 'follow', 'friends', 'group', 'guide', 'guidelive', 'guides', 'inbox', 'journey', 'journeyway', 'kills', 'marks', 'mates', 'pos', 'route', 'time', 'waypoint']

/** The snapshot as the window and the phones get it: only the sections they read, and nothing of other addons, whose panels
 * go checked and on their own (main/ext.ts); when each section came stays whole, for linkStatus. */
export function forWindow(link: LinkSnapshot): LinkSnapshot {
  const all = link.state.sections, sections: GameState['sections'] = {}, { ext: _, ...state } = link.state
  for (const name of WINDOW_SECTIONS) if (name in all) sections[name] = all[name]
  return { ...link, state: { ...state, sections } }
}

/**
 * What a snapshot says that the one before may not have: a section that came, the game's window, the pause, why the place is
 * not known inside. Seconds, reads and cpu are not in it: they change at every snapshot, and the heartbeat carries them.
 */
export function linkKey(link: LinkSnapshot): string {
  return JSON.stringify([link.state.updatedAt, link.game, link.paused, link.resumedAt, link.inside?.why, link.cornerHidden, link.filtered, link.screenRecording, link.state.protocol?.addon])
}

/** How the link is, for the top row: a word, its colour, and a sentence for the map when the player has something to do. */
export interface LinkStatus {
  kind: 'paused' | 'connected' | 'waiting' | 'closed' | 'minimized' | 'lost' | 'unreadable' | 'hidden' | 'update-app' | 'update-addon'
  word: string
  /** Green: all well. Red: no position is coming. Dim: not known yet. */
  tone: 'done' | 'objective' | 'dim'
  line?: string
}

// The addon sends the position at least every 10 seconds. Two missed and a margin: the strip has stopped.
export const LOST_AFTER = 25_000

export function linkStatus(link: LinkSnapshot, now: number): LinkStatus {
  const { state } = link
  // The map says so with a button of its own (App.svelte): no line here.
  if (link.paused) return { kind: 'paused', word: t('app.link.paused'), tone: 'dim' }
  if (link.game === 'closed')
    return { kind: 'closed', word: t('app.link.closed'), tone: 'objective', line: t('app.link.closedLine') }
  if (link.game === 'minimized')
    return { kind: 'minimized', word: t('app.link.minimized'), tone: 'objective', line: t('app.link.minimizedLine') }
  if (link.screenRecording === false)
    return { kind: 'lost', word: t('app.link.lost'), tone: 'objective', line: t('app.link.screenRecording') }
  if (state.protocol)
    return { kind: `update-${state.protocol.update}`, word: state.protocol.update === 'app' ? t('app.link.updateApp') : t('app.link.updateAddon'), tone: 'objective', line: state.protocol.message }
  const heard = Math.max(0, ...Object.values(state.updatedAt))
  if (!heard && link.seconds * 1000 < LOST_AFTER) return { kind: 'waiting', word: t('app.link.connecting'), tone: 'dim' }
  // Back from a pause, the addon reads the news within seconds and draws again: until then the link is not lost.
  if (link.resumedAt !== undefined && heard < link.resumedAt && now - link.resumedAt < LOST_AFTER) return { kind: 'waiting', word: t('app.link.connecting'), tone: 'dim' }
  if (now - heard > LOST_AFTER) {
    // Strips seen of late that did not read: the addon draws, and something changes the colours of its strip or covers part of it.
    if (link.filtered || (state.corruptAt !== undefined && now - state.corruptAt < LOST_AFTER))
      return { kind: 'unreadable', word: t('app.link.lost'), tone: 'objective', line: t('app.link.unreadable') }
    if (link.cornerHidden) return { kind: 'hidden', word: t('app.link.lost'), tone: 'objective', line: t('app.link.cornerHidden') }
    return { kind: 'lost', word: t('app.link.lost'), tone: 'objective', line: t('app.link.noSignal') }
  }
  // The arrow standing on the place from the flight masters (its height told): nothing to say of the minimap.
  const line = state.sections.pos?.inst?.z === undefined ? insideLine(link.inside) : undefined
  // In a fight only the position comes, and the link is as well as before it: a word that changed at every fight read as news.
  return { kind: 'connected', word: t('app.link.connected'), tone: 'done', ...(line && { line }) }
}

// A place that is missing for this long inside a dungeon is said: shorter, the map is still looking.
const LOOKING_FOR = 10_000

/**
 * What to tell the player inside a dungeon when the arrow is not there: the place is read from the
 * game's minimap on the screen, and the link itself is well. Nothing while the place is known.
 */
function insideLine(inside: LinkSnapshot['inside']): string | undefined {
  if (!inside?.why) return undefined
  if (inside.why === 'minimap turns') return t('app.link.minimapTurns')
  if (inside.why === 'no rooms') return t('app.link.noRooms')
  if (inside.why === 'no minimap told' || inside.why === 'zoom not known') return t('app.link.noMinimap')
  if ((inside.lostFor ?? 0) < LOOKING_FOR) return undefined
  return t('app.link.looking')
}

/** The experience bar: percent of the level done, percent of it that rest will double, and percent that so much more XP (ready) would fill. Null at the level cap. */
export function experience(char: { xp?: number; max?: number; rested?: number }, ready = 0): { percent: number; rested: number; ready: number } | null {
  if (char.xp === undefined || !char.max) return null
  const percent = Math.min(100, (char.xp / char.max) * 100)
  const left = (xp: number): number => Math.min(100 - percent, (xp / char.max!) * 100)
  return { percent, rested: left(char.rested ?? 0), ready: left(ready) }
}

/** Blocks that went by unseen, as a percent of all the blocks the addon drew. */
export function lostPercent(state: GameState): number {
  const drawn = state.blocks + state.lost
  return drawn ? (state.lost / drawn) * 100 : 0
}
