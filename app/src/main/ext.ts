// The panels of other addons (TwinmapAPI.v1), on the main process's side: what came off the strip is checked (shared/ext.ts)
// and told to the window and the phones, which say which panels they have in sight; those are asked of the game, and no
// other. So are the feeds, which the player chooses one by one. What an addon sends goes nowhere else: not in the record, not in what is sent for Help improve or the app's health.
import { actsOf, addonOf, extAsks, extClicks, feedOf, isFeed, isMarks, marksOf, noticesOf, offersOf, selectable, shownOf, type ExtAddon, type ExtAsk, type ExtClick, type ExtKept, type ExtPanel, type ExtShown, type ExtTold } from '../shared/ext'
import type { GameState } from '../shared/game'

// The addon tells what the others offer 5 s after its interface started, and nothing when there are none: heard for this
// long without it, none runs on this character.
const QUIET = 15_000
// A panel out of sight is asked for this long all the same: back in a moment, as when tabs are gone through, it needs not
// come whole again. A phone says what it shows more often than this (App.svelte), so one gone asks for nothing.
export const LINGER = 30_000
const ASK_EVERY = 250

const NONE: ExtAddon[] = []

interface Host {
  kept: () => ExtKept
  keep: (kept: ExtKept) => void
  /** The panels in the workspaces of the computer. */
  open: () => string[]
  /** Whether a workspace has the panel of the feeds. */
  feedsOpen: () => boolean
  tell: (told: ExtTold) => void
  /** Sends the part "ext" to the game; false while there is no way to it. */
  ask: (part: ExtAsk) => boolean
}

export interface Ext {
  /** Takes what the link knows now: told on only when something in it changed. */
  look: (state: GameState, now: number) => void
  /** The panels, the feeds and the sets of marks a screen has in sight, by their id, and the maps its map shows (for the
   * marks): the window until it says otherwise, a phone for a while. */
  sight: (ids: unknown, now: number, phone?: boolean, maps?: unknown) => void
  /** An addon turned on or off in Settings. */
  turn: (id: unknown, on: unknown) => void
  /** A feed chosen for the panel Feeds, or taken out of it. */
  choose: (id: unknown, on: unknown) => void
  told: () => ExtTold
  /** A button or a box of a panel pressed: the part "act" to send to the game with it, or null when there is no such thing
   * to press now (a panel not shown, a key it does not have, a button told as a box, a row not in its list). */
  click: (asked: unknown, now: number) => { t: number; act: ExtClick[] } | null
  /** The way to the game was made again, and it has heard of no panel. */
  again: () => void
  /** The names learned since they were last written. */
  flush: () => void
}

const ids = (all: ExtAddon[]): string => all.map((a) => `${a.id} ${[...a.panels, ...a.feeds, ...(a.guides ?? [])].map((p) => p.id).sort().join(' ')}`).sort().join('\n')

export function startExt(host: Host): Ext {
  const { off: turned, feeds: chosen, known: before } = host.kept()
  let off = turned, feeds = chosen, known = before, written = ids(before)
  let here: ExtAddon[] | null = null
  let section: unknown, offers: ExtAddon[] | null = null
  let state: GameState | null = null, seen: unknown[] = []
  let inSight: string[] = [], mapsInSight: number[] = []
  const until = new Map<string, number>(), mapsUntil = new Map<number, number>()
  let asks = extAsks(), waiting: ExtAsk | null = null, askedAt = -Infinity
  const clicks = extClicks()
  // A panel is checked once for each time it comes.
  const checked = new WeakMap<ExtPanel, ExtShown>()
  let told: ExtTold = { addons: known, known: false, off, open: host.open(), feeds, feedsOpen: host.feedsOpen(), panels: {}, notices: [], acts: {} }

  const keep = (): void => {
    written = ids(known)
    host.keep({ off, feeds, known })
  }

  // What is kept of an addon: the names of its panels, and of its feeds those chosen, the ones it does not offer now too.
  const names = (a: ExtAddon): ExtAddon => {
    const name = ({ id, title }: { id: string; title: string }): { id: string; title: string } => ({ id, title })
    return { id: a.id, title: a.title, panels: a.panels.map(name), feeds: [...a.feeds, ...away(a)].filter((f) => feeds.includes(f.id)).map(name), ...(a.guides && { guides: a.guides.map(name) }) }
  }
  const away = (a: ExtAddon): ExtAddon['feeds'] => (known.find((k) => k.id === a.id)?.feeds ?? []).filter((f) => feeds.includes(f.id) && !a.feeds.some((now) => now.id === f.id))

  // The addons running on the character in game, from the section of this run of its interface; null while not known.
  const running = (s: GameState): ExtAddon[] | null => {
    const since = s.since ?? 0
    if (s.sections.ext !== undefined && (s.updatedAt.ext ?? 0) >= since) {
      if (s.sections.ext !== section) offers = offersOf((section = s.sections.ext))
      return offers
    }
    return s.sections.char?.name && !s.sections.pos?.combat && (s.updatedAt.pos ?? 0) - since > QUIET ? NONE : null
  }

  const shown = (id: string, held: string[]): ExtShown | undefined => {
    const panel = state?.ext && Object.hasOwn(state.ext, id) ? state.ext[id]! : undefined
    if (!panel || !panel.rev) return undefined // none came, or only a piece that does not follow
    let out = checked.get(panel)
    if (!out) checked.set(panel, (out = isFeed(id) ? feedOf(panel) : isMarks(id) ? marksOf(panel) : shownOf(panel)))
    return panel.slot && held.includes(panel.slot) ? { ...out, held: true } : out
  }

  const tell = (): void => {
    const open = host.open(), pos = state?.sections.pos
    const held = pos?.combat && Array.isArray(pos.held) ? pos.held : []
    const panels = Object.fromEntries([...new Set([...open, ...feeds, ...inSight, ...until.keys()])].flatMap((id) => {
      const it = off.includes(addonOf(id)) ? undefined : shown(id, held)
      return it ? [[id, it]] : []
    }))
    const on = new Set((here ?? []).map((a) => a.id))
    // The notices of the addons running now and not turned off, from this run of the game's interface; what became of the clicks.
    const fresh = (name: string): unknown => (state && (state.updatedAt[name] ?? 0) >= (state.since ?? 0) ? state.sections[name] : undefined)
    const notices = noticesOf(fresh('notices')).filter((n) => on.has(addonOf(n.id)) && !off.includes(addonOf(n.id)))
    told = { addons: [...(here ?? []).map((a) => ({ ...a, feeds: [...a.feeds, ...away(a).map((f) => ({ ...f, away: true as const }))], here: true })), ...known.filter((a) => !on.has(a.id))], known: here !== null, off, open, feeds, feedsOpen: host.feedsOpen(), panels, notices, acts: actsOf(fresh('acts')) }
    host.tell(told)
  }

  const ask = (now: number): void => {
    askedAt = now
    for (const [id, end] of until) if (end <= now) until.delete(id)
    for (const [map, end] of mapsUntil) if (end <= now) mapsUntil.delete(map)
    const wanted = [...new Set([...inSight, ...until.keys()])].filter((id) => !off.includes(addonOf(id)))
    waiting = asks(wanted, state?.ext ?? {}, now, off, [...new Set([...mapsInSight, ...mapsUntil.keys()])]) ?? waiting
    if (waiting && host.ask(waiting)) waiting = null
  }

  // Of the addons that do not run here, the ones the player has something to do with: turned off, with a panel in a
  // workspace, or a feed chosen.
  const learn = (here: ExtAddon[]): void => {
    const on = new Set(here.map((a) => a.id)), layout = host.open()
    known = [...here.map(names), ...known.filter((a) => !on.has(a.id) && (off.includes(a.id) || [...layout, ...feeds].some((id) => addonOf(id) === a.id)))]
  }

  return {
    look(latest, now) {
      state = latest
      const layout = host.open(), pos = state.sections.pos
      const news = [state.ext, running(state), pos?.combat ? pos.held?.join() : undefined, off, layout, host.feedsOpen(), state.sections.notices, state.sections.acts]
      if (news.some((x, i) => x !== seen[i])) {
        seen = news
        here = news[1] as ExtAddon[] | null
        if (here) {
          learn(here)
          if (ids(known) !== written) keep()
        }
        tell()
      }
      if (now - askedAt >= ASK_EVERY) ask(now)
    },
    sight(given, now, phone, maps) {
      const there = new Set([...host.open(), ...told.addons.flatMap((a) => [...a.panels, ...a.feeds, ...(a.marks ?? [])].map((p) => p.id))])
      const asked = (Array.isArray(given) ? given : []).filter((id): id is string => typeof id === 'string' && there.has(id))
      const seen = (Array.isArray(maps) ? maps : []).filter((m): m is number => Number.isInteger(m) && m > 0).slice(0, 12)
      for (const id of phone ? asked : inSight) until.set(id, now + LINGER)
      if (phone) for (const map of seen) mapsUntil.set(map, now + LINGER)
      else (inSight = asked), (mapsInSight = seen)
      ask(now)
      // What is there from before of one that was not told: the feeds in the list they are chosen from.
      if (asked.some((id) => !(id in told.panels) && !off.includes(addonOf(id)) && shown(id, []))) tell()
    },
    turn(id, on) {
      if (typeof id !== 'string' || !told.addons.some((a) => a.id === id)) return
      off = on === true ? off.filter((x) => x !== id) : [...new Set([...off, id])]
      keep()
      tell()
    },
    choose(id, on) {
      if (typeof id !== 'string' || !told.addons.some((a) => a.feeds.some((f) => f.id === id))) return
      feeds = on === true ? [...new Set([...feeds, id])] : feeds.filter((x) => x !== id)
      if (here) learn(here)
      keep()
      tell()
    },
    told: () => told,
    click(asked, now) {
      if (typeof asked !== 'object' || asked === null) return null
      const { id, k, on, r } = asked as Record<string, unknown>
      const panel = typeof id === 'string' && !off.includes(addonOf(id)) ? told.panels[id] : undefined
      const from = panel?.blocks.find((b) => b.type === 'actions' && b.items.some((i) => i.key === k))
      const item = from?.type === 'actions' ? from.items.find((i) => i.key === k) : undefined
      const row = from?.type === 'actions' ? from.row : undefined
      if (row === undefined ? r !== undefined : !selectable(panel!.blocks, row)?.rows.some((x) => x.key === r)) return null
      if (!item || typeof id !== 'string' || (item.check === true) !== (typeof on === 'boolean')) return null
      const act = clicks({ t: now, id, k: item.key, ...(typeof on === 'boolean' && { on }), ...(typeof r === 'string' && { r }) }, now)
      return { t: act.at(-1)!.t, act }
    },
    again() {
      asks = extAsks()
      waiting = null
    },
    flush() {
      if (JSON.stringify(host.kept().known) !== JSON.stringify(known)) keep()
    },
  }
}
