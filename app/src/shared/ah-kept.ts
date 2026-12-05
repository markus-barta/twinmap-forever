// The searches saved, the recent ones and the favorites of the Auction House (M26-F8, design/ui.md, section 7): each house
// its own, kept by the app for every screen (shared/kept.ts), so they are there at the next start.
import { houseNumber, type House } from './ah'

/** A search as the player left it: the text, the category and the filters, as typed. */
export interface Search {
  typed: string
  category: string | null
  minLevel: string
  maxLevel: string
  quality: string
  minPrice: string
  maxPrice: string
}
export type SavedSearch = Search & { name: string }
export interface RecentSearch {
  typed: string
  /** When, in ms. */
  at: number
}
export interface HouseKept {
  saved: SavedSearch[]
  recent: RecentSearch[]
  /** The keys of the kinds starred ("6567", "6567:12718"). */
  stars: string[]
}
/** By house: "EU-111". */
export type AhKept = Record<string, HouseKept>

export const RECENT_MAX = 30
const SAVED_MAX = 100, STARS_MAX = 500, TEXT_MAX = 100
export const NO_KEPT: HouseKept = { saved: [], recent: [], stars: [] }
export const NO_SEARCH: Search = { typed: '', category: null, minLevel: '', maxLevel: '', quality: '', minPrice: '', maxPrice: '' }
export const houseKey = (h: House): string => `${h.region}-${houseNumber(h)}`

const text = (v: unknown): string => (typeof v === 'string' ? v.slice(0, TEXT_MAX) : '')
const searchOf = (v: Record<string, unknown>): Search => ({
  typed: text(v.typed),
  category: typeof v.category === 'string' ? v.category : null,
  minLevel: text(v.minLevel),
  maxLevel: text(v.maxLevel),
  quality: text(v.quality),
  minPrice: text(v.minPrice),
  maxPrice: text(v.maxPrice),
})
const rows = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === 'object' && !!x) : [])

/** What was kept, as a file or a screen gives it, checked; nothing where nothing readable is there. */
export function ahKeptFrom(read: string | null): AhKept {
  let all: unknown
  try {
    all = JSON.parse(read ?? 'null')
  } catch {
    return {}
  }
  if (typeof all !== 'object' || !all || Array.isArray(all)) return {}
  const out: AhKept = {}
  for (const [house, v] of Object.entries(all as Record<string, unknown>)) {
    if (!/^[A-Z]{2}-\d+$/.test(house) || typeof v !== 'object' || !v) continue
    const h = v as Record<string, unknown>
    out[house] = {
      saved: rows(h.saved).filter((s) => text(s.name).trim()).map((s) => ({ name: text(s.name), ...searchOf(s) })).slice(0, SAVED_MAX),
      recent: rows(h.recent).filter((r) => text(r.typed).trim() && Number.isFinite(r.at)).map((r) => ({ typed: text(r.typed), at: r.at as number })).slice(0, RECENT_MAX),
      stars: [...new Set(Array.isArray(h.stars) ? h.stars.filter((k): k is string => typeof k === 'string' && /^\d+(:[\d.]+)?$/.test(k)) : [])].slice(0, STARS_MAX),
    }
  }
  return out
}

/** The recent searches with one more on top: the same text again moves up, never twice; two letters at least; the last 30. */
export function remember(recent: RecentSearch[], typed: string, at: number): RecentSearch[] {
  const t = typed.trim().slice(0, TEXT_MAX)
  if (t.length < 2) return recent
  const same = (r: RecentSearch): boolean => r.typed.toLowerCase() === t.toLowerCase()
  return [{ typed: t, at }, ...recent.filter((r) => !same(r))].slice(0, RECENT_MAX)
}

/** Whether two searches ask for the same, the spaces around the text aside. */
export const sameSearch = (a: Search, b: Search): boolean =>
  a.typed.trim() === b.typed.trim() && a.category === b.category && (['minLevel', 'maxLevel', 'quality', 'minPrice', 'maxPrice'] as const).every((k) => a[k].trim() === b[k].trim())

/** One saved more; a name already there takes the new search. */
export function saveSearch(saved: SavedSearch[], name: string, s: Search): SavedSearch[] {
  const n = name.trim().slice(0, TEXT_MAX)
  if (!n) return saved
  const at = saved.findIndex((x) => x.name === n)
  const one = { name: n, ...s }
  return at >= 0 ? saved.map((x, i) => (i === at ? one : x)) : [...saved, one].slice(0, SAVED_MAX)
}

/** A star put on, or taken off. */
export const toggleStar = (stars: string[], key: string): string[] => (stars.includes(key) ? stars.filter((k) => k !== key) : [...stars, key].slice(-STARS_MAX))
