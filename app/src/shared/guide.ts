// The guide the player follows in another addon (M14), as the addon of Twinmap reads it in the game (Guide.lua): the
// whole guide once ("guide"), the step it is on and where its arrow points as they move ("guidelive"), and the guides
// the addon offers ("guides"). Put together here into what the Guide panel and the map show. The format is in
// design/guides.md, "Formato comune": the app knows the guide addon only by its name.

/** The guide addons the app reads today, by the names the addon of Twinmap gives them (Guide*.lua). */
export const READ_FROM = ['Polestar', 'Dugi', 'RestedXP', "Joana's Guides", 'Guidelime', 'APR', 'Forever Pathfinder', 'WoW-Pro'] as const

/**
 * The guide addons of M14, by their folder among the game's AddOns: with none of them there the Guide panel is not
 * offered at all (Catubba, 29 November 2026). TomTom alone is no guide. The panel is offered too while the addon of
 * Twinmap tells a guide addon of its own (a folder of another name).
 */
export const GUIDE_FOLDERS = ['Polestar', 'RXPGuides', 'Guidelime', 'ForeverPathfinder', 'DugisGuideViewerZ', 'JoanasGuides', 'WoWPro', 'APR'] as const

/** What a line of a step asks: each has its sign, those of the map's pins where there is one. */
export type LineKind = 'accept' | 'turnin' | 'kill' | 'collect' | 'use' | 'talk' | 'train' | 'vendor' | 'go' | 'hearth' | 'note'
const KINDS: readonly string[] = ['accept', 'turnin', 'kill', 'collect', 'use', 'talk', 'train', 'vendor', 'go', 'hearth', 'note']

/** A place: the game's number of a zone map, and percent of it. */
export type GuidePlace = { m: number; x: number; y: number }

type GuideLine = { kind: LineKind; text: string; quest?: number; done: boolean; count?: [number, number] }

/** done and skipped behind, current, next ahead; later: a step that is not for now (a level to reach, a choice not made). */
type StepState = 'done' | 'skipped' | 'current' | 'next' | 'later'

/** chapter: the one the step is in (the addon names it where it starts), level: the one the step is for. */
export type GuideStep = { n: number; title: string; note?: string; why?: string; chapter?: string; level?: number; state: StepState; lines: GuideLine[]; at?: GuidePlace }

/** The commands an addon may have, in the order of the panel's buttons; goto is a click on a step, guide the choice. */
const COMMANDS = ['prev', 'skip', 'unskip', 'complete', 'next', 'goto', 'guide'] as const
type GuideCommand = (typeof COMMANDS)[number]

type GuideChoice = { id: string; title: string; group?: string; lo?: number; hi?: number }

export type GuideTarget = GuidePlace & { label?: string; kind?: LineKind; quest?: number }

/**
 * What the panel shows. none: no guide addon the app reads is in the game, or (with source) one with no guide open.
 * unread: the guide addon changed and the fields named are not where they were: no guide, rather than a wrong one.
 * private: the guide addon keeps its guide to itself until the player types command once (Guidelime without its
 * debug): only where its arrow points. guide: the guide, its steps in order.
 */
export type Guide =
  | { kind: 'none'; source?: string; version?: string }
  | { kind: 'unread'; source: string; version?: string; missing: string[] }
  | { kind: 'private'; source: string; version?: string; command: string; target?: GuideTarget }
  | { kind: 'guide'; source: string; version?: string; id: string; title: string; group?: string; commands: GuideCommand[]; steps: GuideStep[]; current?: number; done: number; target?: GuideTarget; guides: GuideChoice[] }

const record = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1

function place(v: unknown): GuidePlace | undefined {
  const p = record(v)
  const m = p?.m, x = num(p?.x), y = num(p?.y)
  return whole(m) && x !== undefined && y !== undefined ? { m, x, y } : undefined
}

function line(v: unknown): GuideLine | null {
  const l = record(v), t = text(l?.t)
  if (!l || !t) return null
  const c = l.c, kind = KINDS.includes(l.k as string) ? (l.k as LineKind) : 'note'
  return {
    kind, text: t, done: l.d === 1 || l.d === true,
    ...(whole(l.q) && { quest: l.q }),
    ...(Array.isArray(c) && c.length === 2 && c.every((n) => num(n) !== undefined) && { count: [c[0], c[1]] as [number, number] }),
  }
}

/** Where the guide addon's arrow points, as "guidelive" tells it. */
function targetFrom(v: unknown): GuideTarget | undefined {
  const t = record(v), at = place(t)
  if (!at) return undefined
  const label = text(t!.label)
  return { ...at, ...(label && { label }), ...(KINDS.includes(t!.k as string) && { kind: t!.k as LineKind }), ...(whole(t!.q) && { quest: t!.q }) }
}

const STATES: Record<string, StepState> = { d: 'done', s: 'skipped', c: 'current', n: 'next', x: 'later' }

/**
 * The three sections as they came off the strip, put together. Undefined until the addon told anything (an addon
 * before M14). The step states and the lines as they stand come from "guidelive" when it is of the guide on show and as
 * long; until then every step reads as ahead.
 */
export function guideFrom(sent: unknown, live: unknown, offered: unknown): Guide | undefined {
  const g = record(sent)
  if (!g) return undefined
  const source = text(g.src), version = text(g.v)
  if (!source) return { kind: 'none' }
  if (Array.isArray(g.unread) && g.unread.length) return { kind: 'unread', source, ...(version && { version }), missing: g.unread.filter((f): f is string => typeof f === 'string') }
  const command = plain(g.private)
  if (command) {
    const target = targetFrom(record(live)?.target)
    return { kind: 'private', source, ...(version && { version }), command, ...(target && { target }) }
  }
  const id = text(g.id)
  if (!id || !Array.isArray(g.steps) || g.none) return { kind: 'none', source, ...(version && { version }) }
  const steps: GuideStep[] = []
  let chapter: string | undefined
  for (const s of g.steps) {
    const r = record(s), title = text(r?.title)
    if (!r || !whole(r.n) || !title) continue
    const note = text(r.note), why = text(r.why), at = place(r.at), level = num(r.lv)
    chapter = text(r.ch) ?? chapter
    steps.push({ n: r.n, title, ...(note && { note }), ...(why && { why }), ...(chapter && { chapter }), ...(level !== undefined && { level }), state: 'next', lines: (Array.isArray(r.lines) ? r.lines : []).map(line).filter((l): l is GuideLine => l !== null), ...(at && { at }) })
  }
  const commands = (Array.isArray(g.cmds) ? g.cmds : []).filter((c): c is GuideCommand => (COMMANDS as readonly unknown[]).includes(c))
  const out: Extract<Guide, { kind: 'guide' }> = { kind: 'guide', source, ...(version && { version }), id, title: text(g.title) ?? id, ...(text(g.group) && { group: text(g.group) }), commands, steps, done: 0, guides: [] }

  const l = record(live)
  if (l && l.id === id) {
    const st = typeof l.st === 'string' && l.st.length === steps.length ? l.st : ''
    steps.forEach((s, i) => (s.state = STATES[st[i] ?? ''] ?? (s.n === l.cur ? 'current' : 'next')))
    if (whole(l.cur)) out.current = l.cur
    // The lines of the current step and the next ones as they stand now: done or not, how many of how many.
    for (const row of Array.isArray(l.ln) ? l.ln : []) {
      if (!Array.isArray(row)) continue
      const step = steps.find((s) => s.n === row[0])
      if (!step || row.length - 1 !== step.lines.length) continue
      step.lines.forEach((ln, i) => {
        const [d, have, need] = Array.isArray(row[i + 1]) ? (row[i + 1] as unknown[]) : []
        ln.done = d === 1
        if (num(have) !== undefined && num(need) !== undefined) ln.count = [have as number, need as number]
      })
    }
    const target = targetFrom(l.target)
    if (target) out.target = target
  }
  out.done = steps.filter((s) => s.state === 'done' || s.state === 'skipped').length

  const o = record(offered)
  if (out.commands.includes('guide') && o && o.src === source && Array.isArray(o.list)) {
    for (const c of o.list) {
      const r = record(c), cid = text(r?.id)
      if (!r || !cid) continue
      const group = text(r.group), lo = num(r.lo), hi = num(r.hi)
      out.guides.push({ id: cid, title: text(r.title) ?? cid, ...(group && { group }), ...(lo !== undefined && { lo }), ...(hi !== undefined && { hi }) })
    }
  }
  return out
}

/** Where the map draws the guide: the current step and the next three that have a place, the current one first. */
export type GuideMark = { n: number; title: string; at: GuidePlace; current: boolean }
export function guideMarks(guide: Guide | undefined): GuideMark[] {
  if (guide?.kind !== 'guide') return []
  const from = guide.steps.findIndex((s) => s.state === 'current')
  if (from < 0) return []
  return guide.steps.slice(from).filter((s) => s.at && (s.state === 'current' || s.state === 'next')).slice(0, 4).map((s) => ({ n: s.n, title: s.title, at: s.at!, current: s.state === 'current' }))
}

/** A command as the window asks to send it, checked: what, on which guide, which step, which guide to open. */
export type GuideAsk = { c: GuideCommand; g?: string; n?: number; to?: string }

const ID_MOST = 300
const plain = (s: unknown): string | undefined => (typeof s === 'string' && s.length > 0 && s.length <= ID_MOST && !/[\0-\x1f\x7f]/.test(s) ? s : undefined)

export function guideAskFrom(asked: unknown): GuideAsk | null {
  const a = record(asked)
  if (!a || !(COMMANDS as readonly unknown[]).includes(a.c)) return null
  const c = a.c as GuideCommand
  if (c === 'guide') {
    const to = plain(a.to)
    return to ? { c, to } : null
  }
  const g = plain(a.g)
  if (!g) return null
  if (c === 'goto' || c === 'unskip') return whole(a.n) ? { c, g, n: a.n } : null
  return { c, g }
}

/**
 * Where an arrow points with no guide behind it (M14-F6, GuideWaypoint.lua), as the section "waypoint" tells it: TomTom's
 * arrow, source who put it there (TomTom when it does not say), or the game's own map pin, with no source. Null for none.
 */
export function waypointFrom(section: unknown): (GuideTarget & { source?: string }) | null {
  const w = record(section), at = place(w)
  if (!at) return null
  if (w!.pin === true) return at
  const label = text(w!.label)
  return { ...at, ...(label && { label }), source: text(w!.from) ?? 'TomTom' }
}
