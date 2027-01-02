// The log of the runs in dungeons and raids (M38-F6): two pieces of a character's sheet, as the addon writes them (Runs.lua),
// checked, and put in order for the panel (Runs.svelte).

/** A run: the instance's map and name as the game words it, when it began and when the character left it (ms; null: still in
 * it), the deaths, the copper looted, and each boss killed with its hour. */
export interface Run {
  map: number
  name: string
  at: number
  left: number | null
  deaths: number
  looted: number
  bosses: { name: string; at: number }[]
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function runFrom(told: unknown): Run | null {
  const { m, n, at, left, d, c, b } = (typeof told === 'object' && told ? told : {}) as Record<string, unknown>
  if (!count(m) || !count(at)) return null
  const bosses = list(b).flatMap((kill) => {
    const [name, when] = list(kill)
    return typeof name === 'string' && name ? [{ name, at: count(when) * 1000 }] : []
  })
  return { map: count(m), name: typeof n === 'string' && n ? n : `#${count(m)}`, at: count(at) * 1000, left: count(left) ? Math.max(count(left), count(at)) * 1000 : null, deaths: count(d), looted: count(c), bosses }
}

/** The run under way, if any, and those that are over, the newest first; null from an addon of before the log. */
export function runsFrom(pieces: Record<string, unknown> | undefined): { now: Run | null; over: Run[] } | null {
  if (!pieces || !('runs' in pieces)) return null
  return { now: runFrom(pieces.run), over: list(pieces.runs).flatMap((r) => runFrom(r) ?? []).sort((a, b) => b.at - a.at) }
}

/** How many days ago a moment was, by the days of this PC: 0 today, 1 yesterday. */
export function daysAgo(then: number, now: number): number {
  const midnight = (ms: number): number => new Date(ms).setHours(0, 0, 0, 0)
  return Math.round((midnight(now) - midnight(then)) / 86_400_000)
}

/** Runs by the day each began, in the order given. */
export function byDay(runs: Run[], now: number): { ago: number; runs: Run[] }[] {
  const days: { ago: number; runs: Run[] }[] = []
  for (const run of runs) {
    const ago = daysAgo(run.at, now)
    if (days.at(-1)?.ago === ago) days.at(-1)!.runs.push(run)
    else days.push({ ago, runs: [run] })
  }
  return days
}

/** The time a run has been going on, to the second: "4:07", "1:04:07". */
export function elapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), two = (n: number): string => String(n).padStart(2, '0')
  return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}
