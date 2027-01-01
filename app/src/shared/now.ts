// The Now panel: every quest of the log, the nearest first, and who is near. Every row has a place; how far and which way are worked out again with each
// reading of the position, while the order of the rows changes at most every few seconds.
import { unitsOfPlace, YARDS_PER_UNIT, type Point } from './geo'
import type { Continent, GameMap } from './maps'
import type { LogQuest, QuestObjective, QuestPin, QuestReward } from './quests'
import { serves, type FixedPin, type ServiceLayer } from './services'
import { t, type Key } from './i18n'

/** What a row is, which gives it its colour: a quest to take or to hand in, something to find, a service. */
type RowTone = 'quest' | 'objective' | 'service'
export interface NowRow {
  /** The same from one reading to the next: the row keeps its place by it. */
  key: string
  name: string
  /** The word in the second cell: "Quest", "Hand in", "Vendor". */
  kind: string
  tone: RowTone
  continent: Continent
  /** Where it is, in map units (geo.ts). */
  at: Point
  /** A quest's group in Quests (questGroups). */
  group?: string
  /** A quest's XP, as QuestieDB has it. */
  reward?: QuestReward
  /** A quest's level, shown before its name in the game's colour of difficulty for the character (Now.svelte). */
  level?: number
  /** A quest's objectives as the game words them, each with its count. */
  objectives?: QuestObjective[]
}

/** Where the character is, in map units, from what the addon tells: the zone's map and a percent of it. */
export function whereIs(maps: GameMap[], pos: { map?: number; x?: number; y?: number } | undefined): { zone: GameMap; continent: Continent; at: Point } | null {
  const zone = pos?.map === undefined ? undefined : maps.find((m) => m.id === pos.map)
  if (!zone?.rect || zone.continent === null || pos?.x === undefined || pos.y === undefined) return null
  return { zone, continent: zone.continent, at: unitsOfPlace(zone.rect, pos.x, pos.y) }
}

/** How far a place is, in yards, and which way: degrees clockwise from north, which is up on the map. */
export function wayOf(from: Point, to: Point): { yards: number; turn: number } {
  const dx = to.x - from.x, dy = to.y - from.y // y grows to the south
  return { yards: Math.hypot(dx, dy) * YARDS_PER_UNIT, turn: ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360 }
}

const far = (from: Point, row: NowRow): number => Math.hypot(row.at.x - from.x, row.at.y - from.y)
/** The zone maps that have a place on a continent, by their area: of one continent, or of both. */
export const zonesByArea = (maps: GameMap[], continent?: Continent): Map<number, GameMap> =>
  new Map(maps.filter((m) => m.level === 'zone' && m.rect && m.area && (continent === undefined ? m.continent !== null : m.continent === continent)).map((m) => [m.area, m]))

/** A quest of the log with no pin on a map the app has: in a dungeon, or one Questie cannot place. */
export type PlacelessRow = Omit<NowRow, 'continent' | 'at'>

/**
 * Every quest of the log, as the journal of the game has them, however far. One row each, on the
 * nearest of its pins: those on the character's continent first, the nearest first; then those
 * with pins on the other continent only; and apart, those with no pin at all.
 */
export function questRows(log: LogQuest[], pins: QuestPin[], maps: GameMap[], continent: Continent, from: Point): { placed: NowRow[]; placeless: PlacelessRow[] } {
  const zones = zonesByArea(maps), best = new Map<string, NowRow>()
  // A quest's group: its header in the game's log, else its zone in QuestieDB named as the game's maps name it.
  const groupOf = (quest: LogQuest): string | undefined => quest.head ?? (quest.zone ? (zones.get(quest.zone) ?? maps.find((m) => m.area === quest.zone))?.name : undefined)
  const more = (quest: LogQuest): Pick<NowRow, 'group' | 'reward' | 'level' | 'objectives'> => {
    const group = groupOf(quest)
    return { ...(group && { group }), ...(quest.level && { level: quest.level }), ...(quest.level && quest.xp && { reward: { level: quest.level, xp: quest.xp } }), ...(quest.objectives && { objectives: quest.objectives }) }
  }
  for (const pin of pins) {
    const zone = zones.get(pin.area)
    if (pin.type === 'available' || !zone) continue
    const at = unitsOfPlace(zone.rect!, pin.x, pin.y)
    for (const quest of pin.quests) {
      const row: NowRow = { key: `q:${quest}`, name: quest, kind: pin.type === 'turnin' ? t('app.now.handIn') : t('app.now.objective'), tone: pin.type === 'turnin' ? 'quest' : 'objective', continent: zone.continent!, at }
      const before = best.get(row.key), here = row.continent === continent
      if (!before || (here !== (before.continent === continent) ? here : here && far(from, row) < far(from, before))) best.set(row.key, row)
    }
  }
  const near: NowRow[] = [], away: NowRow[] = [], placeless: PlacelessRow[] = [], seen = new Set<string>()
  for (const quest of log) {
    const key = `q:${quest.name}`, row = best.get(key)
    if (seen.has(key)) continue // two quests of one name are one row
    seen.add(key)
    if (!row) placeless.push({ key, name: quest.name, kind: quest.done ? t('app.now.handIn') : t('app.now.objective'), tone: quest.done ? 'quest' : 'objective', ...more(quest) })
    else (row.continent === continent ? near : away).push({ ...row, ...more(quest) })
  }
  return { placed: [...near.sort((a, b) => far(from, a) - far(from, b)), ...away], placeless }
}

// ponytail: the zone the character is in is told by its name, as the game's maps have it; a header of the log worded otherwise
// in some language comes in its place among the others. Match by QuestieDB's zone too if that is ever seen.
/**
 * The quests of the log in groups, as the game's log heads them, each group's rows in the order given (the nearest first):
 * the group of the zone the character is in first, then the others by their nearest quest; those with no group last, under no title.
 */
export function questGroups<R extends PlacelessRow>(rows: R[], here: string | undefined): { name: string | null; rows: R[] }[] {
  const groups = new Map<string | null, R[]>()
  for (const row of rows) groups.set(row.group ?? null, [...(groups.get(row.group ?? null) ?? []), row])
  const rank = (name: string | null): number => (name === null ? 2 : name === here ? 0 : 1)
  return [...groups].map(([name, rows]) => ({ name, rows })).sort((a, b) => rank(a.name) - rank(b.name))
}

/** What the list of quests shows, and its order: the menu in its title (M9-F10). */
export interface QuestList {
  /** The lowest level first, in each group and in Available here, instead of the nearest. */
  byLevel: boolean
  /** The quests with objectives still to do, those to hand in, those to take, and the XP of each. */
  todo: boolean
  handIn: boolean
  available: boolean
  xp: boolean
  /** Not the list but the experience bar: the XP of the quests ready to hand in (M9-F11). */
  onBar: boolean
}

/** The player's choices as they were saved: the nearest first and everything shown where nothing readable says otherwise. */
export function questListFrom(saved: string | null): QuestList {
  const list: QuestList = { byLevel: false, todo: true, handIn: true, available: true, xp: true, onBar: true }
  try {
    const read = JSON.parse(saved ?? '') as Partial<QuestList> | null
    for (const key of Object.keys(list) as (keyof QuestList)[]) if (typeof read?.[key] === 'boolean') list[key] = read[key]
  } catch {
    // nothing saved yet, or not ours
  }
  return list
}

/** Whether the list shows a quest of the log: one to hand in has the tone of a quest, one still to do that of an objective. */
export const questListed = (list: QuestList, row: PlacelessRow): boolean => (row.tone === 'quest' ? list.handIn : list.todo)

/** The lowest level first; the quests of one level as they came, the nearest first, and those whose level is not known last. */
export const lowestFirst = <R extends PlacelessRow>(rows: R[]): R[] => [...rows].sort((a, b) => (a.level ?? 999) - (b.level ?? 999))

/** Available here: the quests to take in the zone the character is in, each on the giver nearest to it. */
export function availableRows(pins: QuestPin[], maps: GameMap[], area: number, from: Point): NowRow[] {
  const zone = zonesByArea(maps).get(area), best = new Map<string, NowRow>()
  if (!zone) return []
  for (const pin of pins) {
    if (pin.type !== 'available' || pin.area !== area) continue
    const at = unitsOfPlace(zone.rect!, pin.x, pin.y)
    for (const quest of pin.quests) {
      const reward = pin.rewards?.[quest], before = best.get(`q:${quest}`), level = Number(/^\[(\d+)\] /.exec(quest)?.[1]) || reward?.level
      // The level Questie puts before a quest to take goes in a cell of its own, as for a quest in the log.
      const row: NowRow = { key: `q:${quest}`, name: quest.replace(/^\[\d+\] /, ''), kind: t('app.now.quest'), tone: 'quest', continent: zone.continent!, at, ...(level && { level }), ...(reward?.xp && { reward }) }
      if (!before || far(from, row) < far(from, before)) best.set(row.key, row)
    }
  }
  return [...best.values()]
}

// The word for each service, in the order they are told when someone offers several.
const WORDS: Record<ServiceLayer, Key> = { flight: 'app.now.flight', inn: 'app.now.inn', bank: 'app.now.bank', auction: 'app.now.auction', stable: 'app.now.stable', trainers: 'app.now.trainer', repair: 'app.now.repair', vendors: 'app.now.vendor' }
const ORDER = Object.keys(WORDS) as ServiceLayer[]
// Ore and herbs have no word here: they are not someone to go to.
function serviceWord(pin: FixedPin): string | undefined {
  const layer = ORDER.find((l) => pin.layers.includes(l))
  return layer && t(WORDS[layer])
}

/**
 * Everything that can be near on the continents: who gives a quest Questie shows, and who offers a
 * service to the character's side. Laid on the map once, when the pins change, not with every step.
 */
export function nearbyRows(maps: GameMap[], quests: QuestPin[], fixed: FixedPin[], side: string | undefined): NowRow[] {
  const zones = zonesByArea(maps), rows: NowRow[] = []
  for (const pin of quests) {
    const zone = zones.get(pin.area)
    if (pin.type === 'available' && zone) rows.push({ key: `a:${pin.name}`, name: pin.name, kind: t('app.now.quest'), tone: 'quest', continent: zone.continent!, at: unitsOfPlace(zone.rect!, pin.x, pin.y) })
  }
  for (const pin of fixed) {
    const zone = zones.get(pin.area), kind = serviceWord(pin)
    if (kind && zone && serves(pin, side)) rows.push({ key: `s:${pin.name}`, name: pin.name, kind, tone: 'service', continent: zone.continent!, at: unitsOfPlace(zone.rect!, pin.x, pin.y) })
  }
  return rows
}

/** The nearest of the rows on the character's continent: each name once, on its nearest place. */
export function nearest(rows: NowRow[], continent: Continent, from: Point, most: number): NowRow[] {
  const best = new Map<string, NowRow>()
  for (const row of rows) {
    if (row.continent !== continent) continue
    const before = best.get(row.key)
    if (!before || far(from, row) < far(from, before)) best.set(row.key, row)
  }
  return [...best.values()].sort((a, b) => far(from, a) - far(from, b)).slice(0, most)
}

export const REORDER_EVERY = 5000 // ms: the rows change places no more often, so the eye finds them again

/**
 * The rows to show, in an order that holds: the fresh order is taken when the last is older than
 * REORDER_EVERY; until then the rows stay where they were (a row no longer among the fresh ones
 * goes, and its place closes up).
 */
export function steady(shown: { rows: NowRow[]; at: number } | null, fresh: NowRow[], now: number): { rows: NowRow[]; at: number } {
  if (!shown || !shown.rows.length || now - shown.at >= REORDER_EVERY) return { rows: fresh, at: now }
  const byKey = new Map(fresh.map((row) => [row.key, row]))
  return { rows: shown.rows.flatMap((row) => byKey.get(row.key) ?? []), at: shown.at }
}
