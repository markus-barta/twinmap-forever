// The journey Shortest Path Forever guides in the game, as the addon tells it on the strip: read
// only, and shown whoever started it (Twinmap, the player in the game, another addon).
// Or the one of PathLab (PathLab.lua), which tells its legs by what they are, and its whole line in a section of its own.
import { unitsOfPlace, unitsOfWorld, type Point } from './geo'
import { drawn, type Continent, type GameMap } from './maps'
import { pinFrom, type Pin } from './send'
import { t } from './i18n'

interface Leg {
  /** As Shortest Path names it: "walk", "passage", "tram", "flight", "boat"... */
  mode: string
  /** The words of its tracker: "Walk to Deeprun Tram". */
  text: string
  /** Whole seconds, its wait included. */
  seconds: number
  /** Where it starts and ends, as Shortest Path planned it: absent when it did not tell both. */
  ends?: [Pin, Pin]
  /** How high each end is, in yards (Shortest Path 1.43 and later): null where it did not tell. */
  heights?: [number | null, number | null]
  /** The points to draw, in map units, of a journey Twinmap planned itself (plan.ts): a walk's turns, a flight's way. */
  way?: WayLeg['points']
}

export type Journey =
  // Its first plan is still searched: nothing to read yet.
  | { loading: true }
  // goal: where it leads, as the game names the place; null when the strip told none that reads.
  // line: the line PathLab draws in the game, to be drawn as it is; null until it has come. Shortest Path tells none.
  | { loading?: false; name: string; owner: string; legs: Leg[]; left: number; goal: Pin | null; line?: WayLeg[] | null }

const plain = (text: unknown, most: number): string =>
  typeof text === 'string' ? Array.from(text, (c) => (c < ' ' || c === '\x7f' ? ' ' : c)).join('').trim().slice(0, most) : ''
const height = (v: unknown): number | null => (typeof v === 'number' && Math.abs(v) < 1e5 ? v : null)
const seconds = (v: unknown): number => (typeof v === 'number' && v >= 0 && v < 1e6 ? Math.round(v) : 0)

/**
 * What the row of a leg says. A walk names where it leads when the game names that place (a flight master, a harbour,
 * the place chosen); before a lift, the tram or a portal it is only a walk, their names being the planner's English.
 * next: the mode of the leg after, none for the last.
 */
export function legWords(mode: string, next: string | undefined, place: string, wait: number): string {
  const time = span(Math.round(wait))
  switch (mode) {
    case 'walk':
      return place && (!next || ['flight', 'boat', 'zeppelin'].includes(next)) ? t('app.journey.walk', { place }) : t('app.journey.walkOn')
    case 'flight':
    case 'boat':
    case 'zeppelin':
      return t(`app.journey.${mode}`, { place, wait: time })
    case 'teleport':
      return t('app.journey.hearth', { place })
    case 'tram':
      return t('app.journey.tram', { wait: time })
    default:
      return t(mode === 'portal' ? 'app.journey.portal' : 'app.journey.passage')
  }
}

const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 1e6

/** The line of PathLab: the section "journeyway" (PathLab.lua), checked; null when it is of another goal than the journey's, or is none. */
function lineFrom(section: unknown, way: number): WayLeg[] | null {
  const told = (typeof section === 'object' && section ? section : {}) as Record<string, unknown>
  if (told.way !== way || !Array.isArray(told.legs)) return null
  return told.legs.slice(0, 60).flatMap((leg: unknown): WayLeg[] => {
    const { m, c, d, p } = (typeof leg === 'object' && leg ? leg : {}) as Record<string, unknown>
    if (!Array.isArray(p) || p.length < 4 || p.length % 2 || !p.every(whole)) return []
    const from = drawn(c as number), to = d === undefined ? from : drawn(d as number)
    let x = 0, y = 0
    const points = Array.from({ length: p.length / 2 }, (_, i) => ({ continent: i === p.length / 2 - 1 ? to : from, at: unitsOfWorld((x += p[2 * i]), (y += p[2 * i + 1])) }))
    return points.every((q): q is WayLeg['points'][number] => q.continent !== null) ? [{ mode: plain(m, 20), points }] : []
  })
}

/** Whether who tells the section "journey" guides in the game: PathLab turned off, or with no way to the goal, says it does not. */
export const guidesIn = (section: unknown): boolean => (section as { free?: unknown } | undefined)?.free !== true

/** The sections as they came off the strip, checked; null when the game guides no journey, or has neither Shortest Path nor PathLab. */
export function journeyFrom(section: unknown, line?: unknown): Journey | null {
  if (typeof section !== 'object' || !section || Array.isArray(section)) return null
  const { loading, name, owner, legs, left, m, x, y, way } = section as Record<string, unknown>
  if (loading === true) return { loading: true }
  if (!Array.isArray(legs)) return null
  const byKind = typeof way === 'number' // PathLab's
  const read = legs.slice(0, 20).flatMap((leg: unknown, i): Leg[] => {
    const { mode, text, s, p, fz, tz, to, wait } = (typeof leg === 'object' && leg ? leg : {}) as Record<string, unknown>
    const kind = plain(mode, 20), after = i + 1 < legs.length
    const next = after ? plain((legs[i + 1] as { mode?: unknown } | null)?.mode, 20) : undefined
    const words = plain(text, 80) || (byKind && kind ? legWords(kind, next, plain(to, 80) || (after ? '' : plain(name, 80)), seconds(wait)) : '')
    if (!words) return []
    const told: Leg = { mode: kind, text: words, seconds: seconds(s) }
    const [a, b] = Array.isArray(p) && p.length === 6 ? [pinFrom({ m: p[0], x: p[1], y: p[2], name: '' }), pinFrom({ m: p[3], x: p[4], y: p[5], name: '' })] : []
    if (a && b) told.ends = [a, b]
    if (a && b && (height(fz) !== null || height(tz) !== null)) told.heights = [height(fz), height(tz)]
    return [told]
  })
  const title = plain(name, 80) || t('app.journey.name')
  return { name: title, owner: plain(owner, 40), legs: read, left: seconds(left), goal: pinFrom({ m, x, y, name: title }), ...(byKind && { line: lineFrom(line, way) }) }
}

/** Who started it, for the player to read; nothing when it is Twinmap's own or the player's. "AdventureGuideForever" reads "Adventure Guide". */
export function startedBy(owner: string): string {
  if (!owner || owner === 'Twinmap') return ''
  return owner.replace(/Forever$/, '').replace(/([a-z])([A-Z])/g, '$1 $2')
}

/** "45 s", "4 min", "1 h 12 min". */
export function span(s: number): string {
  if (s < 60) return t('app.journey.seconds', { seconds: s })
  const minutes = Math.round(s / 60)
  return minutes < 60 ? t('app.journey.minutes', { minutes }) : t('app.journey.hours', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
}

/** A leg of the journey as it lies on the map: its mode, and where it starts and ends in map units. */
export interface WayLeg {
  mode: string
  points: { continent: Continent; at: Point; z?: number }[]
}

/**
 * The legs still ahead on the map, when every one of them has its ends on a map Twinmap draws; else null. Of a journey
 * Twinmap planned, the legs with their points, those with none on the two continents left out (the tram's tunnel). Of one
 * PathLab guides, the line it draws.
 */
export function legsOn(journey: Journey | null, maps: GameMap[]): WayLeg[] | null {
  if (!journey || journey.loading) return null
  if (journey.line !== undefined) return journey.line?.length ? journey.line : null
  if (journey.legs.length === 0) return null
  const legs: WayLeg[] = []
  for (const leg of journey.legs) {
    if (leg.way) {
      if (leg.way.length > 1) legs.push({ mode: leg.mode, points: leg.way })
      continue
    }
    const points = (leg.ends ?? []).flatMap((end, i) => {
      const on = maps.find((m) => m.id === end.m), z = leg.heights?.[i] ?? null
      return on?.rect && on.continent !== null ? [{ continent: on.continent, at: unitsOfPlace(on.rect, end.x, end.y), ...(z !== null && { z }) }] : []
    })
    if (points.length !== 2) return null
    legs.push({ mode: leg.mode, points })
  }
  return legs
}
