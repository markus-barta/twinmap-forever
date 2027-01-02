// The panels of other addons as they come on the strip (the addon's Lane.lua), and what the app asks of them.
// A message has the panel whole or what changed since the one before; here they are put together again (withMessage).
// Then the check, the one place where what another addon wrote is judged (shownOf, feedOf, offersOf): the main process runs it
// before anything goes to the window or to a phone. What does not hold is left out and the rest goes through; a text
// stays a text. The addon's Api.lua has checked it all once: this is for what did not come from it, and for an addon newer
// than this app. (The addon's tests run this file in Node as it is: it imports nothing.)

export type ExtRow = Record<string, unknown> & { key: string }
export type ExtBlock = Record<string, unknown> & { rows?: ExtRow[] }

/** A panel as the app has it: its blocks, of which revision, and when that came. lost: a message was missed, and it stays as it was until it comes whole. */
export interface ExtPanel {
  rev: number
  blocks: ExtBlock[]
  at: number
  lost?: boolean
  /** The section it comes in ("ext_a"), by which a fight says what it holds back (Position.held). */
  slot?: string
}

const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const keyed = (v: unknown): v is ExtRow => table(v) && (typeof v.key === 'string' || typeof v.key === 'number')
const rowsOf = (v: unknown): ExtRow[] => list(v).filter(keyed).map((r) => (typeof r.key === 'string' ? r : { ...r, key: String(r.key) }))

function blockOf(v: unknown): ExtBlock | null {
  if (!table(v)) return null
  return 'rows' in v ? { ...v, rows: rowsOf(v.rows) } : v
}

/** A block with rows and what changed of it: f its other fields, s the rows new or changed, g the keys gone, o the order of all. */
function changed(was: ExtBlock, change: Record<string, unknown>): ExtBlock {
  const gone = new Set(list(change.g).map(String)), set = new Map(rowsOf(change.s).map((r) => [r.key, r]))
  const rows = was.rows!.filter((r) => !gone.has(r.key)).map((r) => {
    const now = set.get(r.key)
    set.delete(r.key)
    return now ?? r
  })
  rows.push(...set.values())
  if (Array.isArray(change.o)) {
    const at = new Map(change.o.map((key, i) => [String(key), i]))
    rows.sort((a, b) => (at.get(a.key) ?? Infinity) - (at.get(b.key) ?? Infinity))
  }
  return { ...(table(change.f) ? change.f : Object.fromEntries(Object.entries(was).filter(([k]) => k !== 'rows'))), rows }
}

/** The panels with a message taken in; the same object when it says nothing new. One that does not follow from what the app has marks its panel lost. */
export function withMessage(held: Record<string, ExtPanel>, message: unknown, now: number, slot?: string): Record<string, ExtPanel> {
  if (!table(message) || typeof message.id !== 'string' || typeof message.r !== 'number') return held
  const { id, r } = message, was = Object.hasOwn(held, id) ? held[id] : undefined, at = { at: now, ...(slot && { slot }) }
  if (Array.isArray(message.w)) return { ...held, [id]: { rev: r, blocks: message.w.map((b): ExtBlock => blockOf(b) ?? {}), ...at } }
  if (was && r === was.rev) return held // the last one, said once more
  if (!was || message.b !== was.rev || typeof message.n !== 'number') return { ...held, [id]: { rev: was?.rev ?? 0, blocks: was?.blocks ?? [], at: was?.at ?? now, lost: true } }
  const blocks = was.blocks.slice(0, message.n)
  for (const c of list(message.c)) {
    const [i, what] = list(c), old = typeof i === 'number' ? was.blocks[i - 1] : undefined
    if (typeof i !== 'number' || i < 1 || i > message.n || !table(what)) continue
    // A change of the rows has none of the fields of a block: every block has its type.
    blocks[i - 1] = !('type' in what) && old?.rows ? changed(old, what) : (blockOf(what) ?? {})
  }
  return { ...held, [id]: { rev: r, blocks, ...at } }
}

/** A panel lost is asked whole again after this long, when it still has not come. */
const ASK_AGAIN = 20_000

/** The part "ext" of the way to the game: the panels open, the addons the player turned off, by folder (their guides are
 * not followed), and the maps in sight, for the marks of other addons. row: this app says which row a button is for; to an
 * app that does not, the addon sends no such buttons. */
export type ExtAsk = { open: Record<string, number>; row?: true; off?: string[]; maps?: number[] }

/**
 * The part "ext": which panels are open, each with a number that goes up when it is to come whole, the addons turned off
 * and the maps in sight. Given the open ones, what the app has, those off and the maps, the part to send, or null while it is as it was sent.
 */
export function extAsks(): (open: readonly string[], held: Record<string, ExtPanel>, now: number, off?: readonly string[], maps?: readonly number[]) => ExtAsk | null {
  let sent: Record<string, number> = {}, last = 0, told = JSON.stringify({ open: {} })
  const askedAt = new Map<string, number>()
  return (open, held, now, off = [], maps = []) => {
    const ask: Record<string, number> = {}
    for (const id of [...open].sort()) {
      const again = held[id]?.lost && now - (askedAt.get(id) ?? -Infinity) >= ASK_AGAIN
      if (id in sent && !again) ask[id] = sent[id]!
      else (ask[id] = ++last), askedAt.set(id, now)
    }
    const sight = maps.slice(0, LIMITS.maps)
    const part: ExtAsk = { open: ask, ...(open.length && { row: true as const }), ...(off.length && { off: [...off].sort() }), ...(sight.length && { maps: sight }) }
    if (JSON.stringify(part) === told) return null
    sent = ask
    told = JSON.stringify(part)
    return part
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The check: what a panel may hold (TwinmapAPI.v1, docs/api.md), as the addon sends it: times are seconds since 1970 on the
// computer's clock, places percents of the map, a list cut short says how many it had.

export type Tone = 'good' | 'warn' | 'bad' | 'dim' | 'accent'
export type Per = 'second' | 'minute' | 'hour' | 'day'
export interface ExtPlace {
  /** The game's map, and percents of it, as the position. */
  map: number
  x: number
  y: number
}
/** A value: a text, a number, or what the number is; text: the name to show. said: a text with pictures of the game in it,
 * each the number of its file (the addon's Broker.lua). */
export type Value =
  | string
  | number
  | ({ text?: string } & (
      | { money: number }
      | { percent: number }
      | { seconds: number }
      | { ends: number }
      | { since: number }
      | { item: number }
      | { spell: number }
      | { quest: number }
      | { npc: number }
      | { object: number }
      | { class: string }
      | { place: ExtPlace }
      | { rate: Value; per: Per }
      | { said: (string | number)[] }
    ))
export type Progress = [done: number, total: number] | { from: number; ends: number }
export interface ListRow {
  key: string
  what: Value
  count?: number
  value?: Value
  note?: string
  progress?: Progress
  tone?: Tone
  done?: true
  place?: ExtPlace
  group?: string
}
export interface TableRow {
  key: string
  cells: Value[]
  tone?: Tone
}
export interface Stat {
  label: string
  value: Value
  note?: string
  tone?: Tone
}
/** select: the player selects one of its rows, in the window alone; the game hears of it with a button for that row. */
export type ListBlock = { type: 'list'; key: string; title?: string; empty?: string; select?: true; rows: ListRow[]; of?: number }
export type TableBlock = { type: 'table'; key: string; title?: string; empty?: string; select?: true; columns: { title: string }[]; rows: TableRow[]; of?: number; ofColumns?: number }
/** A button, or a box when check; on: the box is ticked, the button lit. A click goes back to the addon (extClicks). */
export interface ExtAction {
  key: string
  label: string
  check?: true
  on?: true
}
export type Block =
  /** fold: a click on it folds the blocks down to the next heading (unfolded); it is known by its key. */
  | { type: 'heading'; text: string; key?: string; fold?: true }
  | { type: 'text'; text: string; tone?: Tone }
  | { type: 'stats'; items: Stat[]; of?: number }
  | { type: 'progress'; what: Value; progress: Progress; note?: string; tone?: Tone }
  | ListBlock
  | TableBlock
  /** pick: its buttons are one choice, drawn joined, the one with on picked. row: its buttons are for the row selected in the list or table with this key. */
  | { type: 'actions'; pick?: true; row?: string; items: ExtAction[] }

/** One line of live data, with no value while its addon has none to give. lines: what there is when the player asks for more, some with something at the right. */
export interface Feed {
  value?: Value
  note?: string
  tone?: Tone
  lines?: (Value | [Value, Value])[]
}

/** A mark of another addon on the map: x and y percents of the map, as the position; title, note and the picture's file of its own, else those of its set. */
export interface ExtMark {
  key: string
  map: number
  x: number
  y: number
  title?: string
  note?: string
  icon?: number
}

/** A panel checked, as the window and the phones get it. */
export interface ExtShown {
  /** When it last changed, in milliseconds. */
  at: number
  blocks: Block[]
  /** What a feed says: it has no blocks. */
  feed?: Feed
  /** Parts of a type this app does not know, or the addon did not: a newer Twinmap shows them. */
  missing?: number
  /** Over a limit: so many rows (or other parts) are there of so many. */
  cut?: { what: 'rows' | 'parts'; shown: number; of: number }
  /** A fight holds back something newer. */
  held?: true
  /** Of a set of marks: the marks of the maps in sight. */
  marks?: ExtMark[]
}

const LIMITS = { actions: 12, notices: 3, notice: 100, blocks: 30, rows: 200, columns: 8, stats: 12, label: 60, note: 200, text: 600, key: 40, addons: 60, panels: 8, feeds: 60, guides: 4, lines: 30, said: 40, marks: 500, maps: 12, sets: 8, workspaces: 3, side: 4, stack: 4, placed: 12 }

type Read<T> = (v: unknown) => T | undefined
const num: Read<number> = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const whole: Read<number> = (v) => (Number.isInteger(v) && (v as number) > 0 && (v as number) < 2 ** 31 ? (v as number) : undefined)
// No signs of control, nor those that turn the direction of what follows; a text of several lines keeps its line breaks.
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g
const said =
  (most: number, lines = false): Read<string> =>
  (v) => {
    if (typeof v !== 'string') return undefined
    const plain = v.slice(0, 4000).replace(CONTROL, ' '), text = [...(lines ? plain : plain.replace(/\n/g, ' ')).trim()].slice(0, most).join('')
    return text || undefined
  }
const one =
  <T extends string>(...words: T[]): Read<T> =>
  (v) => words.find((w) => w === v)
const label = said(LIMITS.label), note = said(LIMITS.note), tone = one<Tone>('good', 'warn', 'bad', 'dim', 'accent'), per = one<Per>('second', 'minute', 'hour', 'day')
const yes: Read<true> = (v) => (v === true ? true : undefined)
const key: Read<string> = (v) => (typeof v === 'string' || typeof v === 'number' ? said(LIMITS.key)(String(v)) : undefined)
const percent = (v: unknown): v is number => num(v) !== undefined && (v as number) >= 0 && (v as number) <= 100
const placeOf: Read<ExtPlace> = (v) => (table(v) && whole(v.map) && percent(v.x) && percent(v.y) ? { map: v.map as number, x: v.x, y: v.y } : undefined)

const KINDS: Record<string, (v: unknown, depth: number) => unknown> = {
  money: num, percent: num, seconds: num, ends: num, since: num,
  item: whole, spell: whole, quest: whole, npc: whole, object: whole,
  class: said(20), place: placeOf,
  rate: (v, depth) => (depth < 3 ? valueOf(v, depth + 1) : undefined),
  said: (v) => {
    const parts = list(v).slice(0, LIMITS.said).flatMap((x) => whole(x) ?? note(x) ?? [])
    return parts.length ? parts : undefined
  },
}
function valueOf(v: unknown, depth = 1): Value | undefined {
  if (typeof v === 'string') return note(v)
  if (typeof v === 'number') return num(v)
  if (!table(v)) return undefined
  const kind = Object.keys(KINDS).find((k) => Object.hasOwn(v, k)), text = label(v.text)
  if (!kind) return text // a kind of a later version: its text, when it has one
  const held = KINDS[kind]!(v[kind], depth), every = kind === 'rate' ? per(v.per) : undefined
  if (held === undefined || (kind === 'rate' && !every)) return undefined
  return { [kind]: held, ...(every && { per: every }), ...(text !== undefined && { text }) } as Value
}
const progress: Read<Progress> = (v) => {
  if (Array.isArray(v)) return v.length === 2 && num(v[0]) !== undefined && num(v[1]) !== undefined && v[1] > 0 ? [v[0] as number, v[1] as number] : undefined
  const from = table(v) ? num(v.from) : undefined, ends = table(v) ? num(v.ends) : undefined
  return from !== undefined && ends !== undefined && ends > from ? { from, ends } : undefined
}

// The fields a table may have, each with its reader; "!" after a name: without it there is no table.
type Fields = Record<string, Read<unknown>>
function fieldsOf(v: unknown, fields: Fields): Record<string, unknown> | undefined {
  if (!table(v)) return undefined
  const out: Record<string, unknown> = {}
  for (const [name, read] of Object.entries(fields)) {
    const must = name.endsWith('!'), k = must ? name.slice(0, -1) : name, held = Object.hasOwn(v, k) ? read(v[k]) : undefined
    if (held !== undefined) out[k] = held
    else if (must) return undefined
  }
  return out
}
const listOf =
  (most: number, fields: Fields): Read<unknown[]> =>
  (v) => {
    if (!Array.isArray(v)) return undefined
    const seen = new Set<unknown>()
    return v.slice(0, most).flatMap((x) => {
      const held = fieldsOf(x, fields)
      if (!held || ('key' in held && seen.has(held.key))) return []
      seen.add(held.key)
      return [held]
    })
  }
const cells: Read<Value[]> = (v) => (Array.isArray(v) ? v.slice(0, LIMITS.columns).map((x) => valueOf(x) ?? '') : undefined)
const value: Read<Value> = (v) => valueOf(v)

const BLOCKS: Record<Block['type'], Fields> = {
  heading: { 'text!': label, key, fold: yes },
  text: { 'text!': said(LIMITS.text, true), tone },
  stats: { 'items!': listOf(LIMITS.stats, { 'label!': label, 'value!': value, note: label, tone }), of: whole },
  progress: { 'what!': value, 'progress!': progress, note, tone },
  list: { 'key!': key, title: label, empty: note, select: yes, 'rows!': listOf(LIMITS.rows, { 'key!': key, 'what!': value, count: num, value, note, progress, tone, done: yes, place: placeOf, group: label }), of: whole },
  table: { 'key!': key, title: label, empty: note, select: yes, 'columns!': listOf(LIMITS.columns, { 'title!': label }), 'rows!': listOf(LIMITS.rows, { 'key!': key, 'cells!': cells, tone }), of: whole, ofColumns: whole },
  actions: { pick: yes, row: key, 'items!': listOf(LIMITS.actions, { 'key!': key, 'label!': label, check: yes, on: yes }) },
}

/** The list or the table with this key, when its rows are there to select. */
export const selectable = (blocks: readonly Block[], of: string): ListBlock | TableBlock | undefined =>
  blocks.find((b): b is ListBlock | TableBlock => (b.type === 'list' || b.type === 'table') && b.key === of && b.select === true)

/** The blocks in sight: those under a heading that folds, down to the next heading, only while it is not folded. */
export function unfolded(blocks: readonly Block[], folded: (key: string) => boolean): Block[] {
  let shut = false
  return blocks.filter((b) => {
    if (b.type !== 'heading') return !shut
    shut = b.fold === true && b.key !== undefined && folded(b.key)
    return true
  })
}

/** A panel as it may be shown: what holds of it, and what is to be said of the rest. */
export function shownOf(panel: ExtPanel): ExtShown {
  const blocks: Block[] = [], keys = new Set<string>()
  let missing = 0, parts = { shown: 0, of: 0 }, rows = { shown: 0, of: 0 }
  const acts = new Set<string>() // one key, one thing to click, in the whole panel
  const cut = (of: unknown, shown: number, into: { shown: number; of: number }): void => {
    if (typeof of === 'number' && of > shown) (into.shown += shown), (into.of += of)
  }
  for (const b of panel.blocks.slice(0, LIMITS.blocks + 1)) {
    if (b.type === 'cut') {
      const skipped = num(b.skipped) ?? 0, shown = num(b.shown) ?? 0
      missing += skipped
      cut((num(b.of) ?? 0) - skipped, shown, parts)
      continue
    }
    const fields = typeof b.type === 'string' && Object.hasOwn(BLOCKS, b.type) ? BLOCKS[b.type as Block['type']] : undefined
    if (!fields) {
      if (typeof b.type === 'string') missing++
      continue
    }
    const held = fieldsOf(b, fields)
    if (!held || (typeof held.key === 'string' && keys.has(held.key)) || blocks.length >= LIMITS.blocks) continue
    if (typeof held.key === 'string') keys.add(held.key)
    const block = { type: b.type, ...held } as Block
    if (block.type === 'actions') {
      block.items = block.items.filter((i) => !acts.has(i.key) && acts.size < LIMITS.actions && acts.add(i.key))
      if (!block.items.length) continue
    }
    blocks.push(block)
    if (block.type === 'list' || block.type === 'table') cut(block.of, block.rows.length, rows)
    if (block.type === 'table') cut(block.ofColumns, block.columns.length, parts)
    if (block.type === 'stats') cut(block.of, block.items.length, parts)
  }
  // Buttons for a row of a list that is not there to select from have nothing to be for.
  const shown = blocks.filter((b) => b.type !== 'actions' || b.row === undefined || selectable(blocks, b.row))
  return { at: panel.at, blocks: shown, ...(missing && { missing }), ...(rows.of ? { cut: { what: 'rows', ...rows } } : parts.of ? { cut: { what: 'parts', ...parts } } : {}) }
}

/** A feed as it may be shown: its block, and the lines of the one after it. */
export function feedOf(panel: ExtPanel): ExtShown {
  const of = (type: string): ExtBlock | undefined => panel.blocks.find((b) => b.type === type)
  const feed: Feed = fieldsOf(of('feed'), { value, note, tone }) ?? {}
  const lines = list(of('lines')?.lines).slice(0, LIMITS.lines).flatMap((x): (Value | [Value, Value])[] => {
    if (!Array.isArray(x)) return [valueOf(x) ?? []].flat() as Value[]
    const [left, right] = [valueOf(x[0]), valueOf(x[1])]
    return left !== undefined && right !== undefined ? [[left, right]] : []
  })
  return { at: panel.at, blocks: [], feed: { ...feed, ...(lines.length && { lines }) } }
}

/** A set of marks as it may be drawn: of each map, the marks that hold. */
export function marksOf(panel: ExtPanel): ExtShown {
  const seen = new Set<string>(), marks: ExtMark[] = []
  for (const b of panel.blocks.filter((b) => b.type === 'marks').slice(0, LIMITS.maps)) {
    const map = whole(Number(b.key))
    if (!map) continue
    for (const r of (b.rows ?? []).slice(0, LIMITS.marks)) {
      const held = fieldsOf(r, { 'key!': key, 'x!': (v) => (percent(v) ? v : undefined), 'y!': (v) => (percent(v) ? v : undefined), t: label, n: note, i: whole })
      if (!held || seen.has(`${map}:${held.key}`)) continue
      seen.add(`${map}:${held.key}`)
      const { t: title, n: said, i: icon, ...at } = held as { key: string; x: number; y: number; t?: string; n?: string; i?: number }
      marks.push({ ...at, map, ...(title && { title }), ...(said && { note: said }), ...(icon && { icon }) })
    }
  }
  return { at: panel.at, blocks: [], marks }
}

// ---------------------------------------------------------------------------------------------------------------------
// What the addons offer (the section "ext" of the strip), and the panels in the player's layout.

/** A panel an addon offers, a feed or a guide. id: as the lane has it, "Folder:key" and "Folder:feed:key"; a guide's "Folder:guide:key". */
export interface ExtOffer {
  id: string
  title: string
  about?: string
  /** What to say when there is nothing to show. */
  empty?: string
  /** Not for this character: why, or true. */
  off?: string | true
  /** What its addon did wrong last, while it does. */
  err?: string
  /** Of a feed: the player chose it, and its addon does not offer it now. */
  away?: true
  /** Of a set of marks: the file of its picture in the game. */
  icon?: number
}
/** Where the panels of a workspace go: its columns from left to right, each its cells from top to bottom, each the panels
 * there, one behind the other, by their ids in a layout. width, height: percents, of those that say them. */
export type Columns = { width?: number; cells: { height?: number; panels: string[] }[] }[]
/** A workspace an addon suggests: the player adds it, and then it is theirs. id: "Folder:workspace:key". */
export interface ExtWorkspace {
  id: string
  title: string
  about?: string
  off?: string | true
  columns: Columns
}
export interface ExtAddon {
  id: string
  title: string
  panels: ExtOffer[]
  feeds: ExtOffer[]
  /** Its guides, which go to the Guide panel (the addon's Guide.lua); none: not there. */
  guides?: ExtOffer[]
  /** Sets of marks for the map, when it has any. Not kept between runs: an addon not running has nothing to draw. */
  marks?: ExtOffer[]
  /** The workspaces it suggests, when it does. Not kept between runs either. */
  workspaces?: ExtWorkspace[]
}

/** The id of a panel of another addon, as the lane has it. (A feed's has a part more.) */
const PANEL = /^[^:/\\<>"|?*]{1,80}:[a-z0-9_-]{1,32}$/, FEED = /^[^:/\\<>"|?*]{1,80}:feed:[a-z0-9_-]{1,32}$/, GUIDE = /^[^:/\\<>"|?*]{1,80}:guide:[a-z0-9_-]{1,32}$/, MARKS = /^[^:/\\<>"|?*]{1,80}:marks:[a-z0-9_-]{1,32}$/, WORKSPACE = /^[^:/\\<>"|?*]{1,80}:workspace:[a-z0-9_-]{1,32}$/
export const isFeed = (id: string): boolean => FEED.test(id)
export const isMarks = (id: string): boolean => MARKS.test(id)
/** Whether a feed was found in LibDataBroker (the addon's Broker.lua), from an addon that may know nothing of Twinmap: it is
 * offered once its text lives, so not being offered does not say that its addon is not there. */
export const isBroker = (id: string): boolean => id.includes(':feed:ldb-')
/** In a workspace its id has this before: none of Twinmap's own panels is called so. */
const IN_LAYOUT = 'ext:'
export const layoutId = (id: string): string => IN_LAYOUT + id
/** The panel of another addon a panel of a workspace is, or null when it is one of Twinmap's own. */
export const extOf = (panel: string): string | null => (panel.startsWith(IN_LAYOUT) && PANEL.test(panel.slice(IN_LAYOUT.length)) ? panel.slice(IN_LAYOUT.length) : null)
export const isWorkspace = (id: string): boolean => WORKSPACE.test(id)

/** Twinmap's own panels an addon may put in a workspace, by the names of the API (docs/api.md), which never change, each with its id in a layout. */
export const NAMED: Readonly<Record<string, string>> = {
  ...Object.fromEntries(['map', 'now', 'next', 'attention', 'pins', 'quests', 'nearby', 'experience', 'shopping', 'guide', 'character', 'bags', 'bank', 'inventory', 'professions', 'spellbook', 'talents', 'feeds'].map((id) => [id, id])),
  auction: 'search',
}
/** Columns with the panels that are to be there, each once and by the id idOf gives it; cells and columns left with none go. */
export function columnsOf(v: unknown, idOf: (panel: string) => string | undefined): Columns {
  const seen = new Set<string>(), share: Read<number> = (x) => (percent(x) && x > 0 ? x : undefined)
  return list(v).slice(0, LIMITS.side).flatMap((c): Columns => {
    if (!table(c)) return []
    const width = share(c.width), cells = list(c.cells).slice(0, LIMITS.stack).flatMap((k): Columns[number]['cells'] => {
      if (!table(k)) return []
      const height = share(k.height), panels = list(k.panels).flatMap((p) => {
        const id = typeof p === 'string' ? idOf(p) : undefined
        if (!id || seen.has(id) || seen.size >= LIMITS.placed) return []
        seen.add(id)
        return [id]
      })
      return panels.length ? [{ ...(height && { height }), panels }] : []
    })
    return cells.length ? [{ ...(width && { width }), cells }] : []
  })
}
/** The folder of the addon a panel or a feed is of. */
export const addonOf = (id: string): string => id.slice(0, id.indexOf(':'))

/** What the addons running offer, from the section "ext"; null when it is not one. */
export function offersOf(section: unknown): ExtAddon[] | null {
  if (!table(section) || !Array.isArray(section.addons)) return null
  const seen = new Set<string>()
  return section.addons.slice(0, LIMITS.addons).flatMap((a): ExtAddon[] => {
    if (!table(a) || typeof a.id !== 'string' || !PANEL.test(`${a.id}:x`) || seen.has(a.id)) return []
    const id = a.id
    seen.add(id)
    const offered = (kind: string, ours: RegExp, most: number): ExtOffer[] => list(a.all).flatMap((p): ExtOffer[] => {
      if (!table(p) || p.kind !== kind || typeof p.id !== 'string' || !ours.test(p.id) || addonOf(p.id) !== id) return []
      const held = fieldsOf(p, { 'title!': label, about: note, empty: note, off: (v) => yes(v) ?? note(v), err: note, ...(kind === 'marks' && { 'icon!': whole }) })
      return held ? [{ id: p.id, ...held } as ExtOffer] : []
    }).slice(0, most)
    const guides = offered('guide', GUIDE, LIMITS.guides), marks = offered('marks', MARKS, LIMITS.sets), panels = offered('panel', PANEL, LIMITS.panels)
    // The panels of a workspace: Twinmap's by their names, and "my:" and the key of one this addon offers.
    const idIn = (name: string): string | undefined => {
      if (Object.hasOwn(NAMED, name)) return NAMED[name]
      const own = `${id}:${name.slice(3)}`
      return name.startsWith('my:') && panels.some((p) => p.id === own) ? layoutId(own) : undefined
    }
    const workspaces = offered('workspace', WORKSPACE, LIMITS.workspaces).flatMap(({ id: w, title, about, off }): ExtWorkspace[] => {
      const said = list(a.all).find((p) => table(p) && p.id === w) as Record<string, unknown>
      const columns = columnsOf(list(said.cols).map((c) => table(c) && { width: c.w, cells: list(c.cells).map((k) => table(k) && { height: k.h, panels: k.p }) }), idIn)
      return columns.length ? [{ id: w, title, ...(about && { about }), ...(off && { off }), columns }] : []
    })
    return [{ id, title: label(a.title) ?? id, panels, feeds: offered('feed', FEED, LIMITS.feeds), ...(guides.length && { guides }), ...(marks.length && { marks }), ...(workspaces.length && { workspaces }) }]
  })
}

/** The panels of other addons in the workspaces, in the order of the tabs, once each. */
export function panelsIn(workspaces: { spaces: { layout: unknown }[] } | undefined): string[] {
  const all = (workspaces?.spaces ?? []).flatMap(({ layout }) => (table(layout) && table(layout.panels) ? Object.keys(layout.panels) : []))
  return [...new Set(all.flatMap((p) => extOf(p) ?? []))]
}
/** Whether a workspace has one of Twinmap's own panels, by its id. */
export const hasPanel = (workspaces: { spaces: { layout: unknown }[] } | undefined, id: string): boolean =>
  (workspaces?.spaces ?? []).some(({ layout }) => table(layout) && table(layout.panels) && Object.hasOwn(layout.panels, id))
/** Whether a workspace has the panel Feeds. */
export const hasFeeds = (workspaces: { spaces: { layout: unknown }[] } | undefined): boolean => hasPanel(workspaces, 'feeds')

/** What the app keeps of the other addons between runs: those the player turned off, the feeds chosen, in their order, and the names of what they offered. */
export interface ExtKept {
  off: string[]
  feeds: string[]
  known: ExtAddon[]
}
export function extKeptOf(kept: unknown): ExtKept {
  const { off, feeds, known } = table(kept) ? kept : {}
  const as = (all: unknown, kind: string): unknown[] => list(all).map((p) => (table(p) ? { ...p, kind } : p))
  return {
    off: [...new Set(list(off).filter((id): id is string => typeof id === 'string' && PANEL.test(`${id}:x`)))],
    feeds: [...new Set(list(feeds).filter((id): id is string => typeof id === 'string' && isFeed(id)))].slice(0, LIMITS.feeds),
    known: offersOf({ addons: list(known).map((a) => (table(a) ? { ...a, all: [...as(a.panels, 'panel'), ...as(a.feeds, 'feed'), ...as(a.guides, 'guide')] } : a)) }) ?? [],
  }
}

/** All the window and the phones know of the other addons. */
export interface ExtTold {
  /** Those running, then those that are not now: their names are known from before. */
  addons: (ExtAddon & { here?: boolean })[]
  /** Whether it is known which run on the character in game. */
  known: boolean
  /** The addons the player turned off, by folder. */
  off: string[]
  /** The panels in the workspaces of the computer. */
  open: string[]
  /** The feeds the player chose, in the order they were, and whether a workspace of the computer has the panel of them. */
  feeds: string[]
  feedsOpen: boolean
  /** What panels and feeds show, by id. */
  panels: Record<string, ExtShown>
  /** The lines of the addons in Attention. */
  notices: ExtNotice[]
  /** What became of the clicks on their buttons and boxes, by the click's t. */
  acts: Record<number, ExtActed>
  /** On a phone: how many milliseconds its clock is ahead of the computer's. */
  ahead?: number
}

/** What was told, with each panel that has not changed since `before` kept as the very object of `before`: told again whole, every one would be drawn anew. */
export function keptPanels(before: ExtTold | null, next: ExtTold): ExtTold {
  if (!before) return next
  const same = (a: ExtShown | undefined, b: ExtShown): boolean => !!a && a.at === b.at && a.held === b.held
  return { ...next, panels: Object.fromEntries(Object.entries(next.panels).map(([id, p]) => [id, same(before.panels[id], p) ? before.panels[id]! : p])) }
}

// ---------------------------------------------------------------------------------------------------------------------
// Buttons and boxes of the panels, and the notices of the addons in Attention.

/** A click on a button or a box of a panel: t a number new for each, id the panel, k the key, on the new state of a box, r the key of the row a button is for. */
export interface ExtClick {
  t: number
  id: string
  k: string
  on?: boolean
  r?: string
}
/** A click is sent again with the ones after it for this long: the game reads every 5 seconds, and two clicks within one read both come. */
const CLICKS_KEPT = 60_000
/** The part "act" of the way to the game: given a click and the time, the clicks of the last minute with it, the newest last. Its t is made new if it is not. */
export function extClicks(): (click: ExtClick, now: number) => ExtClick[] {
  let sent: ExtClick[] = []
  return (click, now) => {
    const last = sent.at(-1)?.t ?? 0
    sent = [...sent.filter((c) => c.t > now - CLICKS_KEPT), { ...click, t: Math.max(click.t, last + 1) }].slice(-20)
    return sent
  }
}

/** What became of a click, as the addon says: w sent and waiting, f held by a fight, d done, x not done. why: fight (held too
 * long), gone (not there to click any more), protected (a function the game keeps for its own buttons), error, no (the addon
 * said no, and say its words). */
export interface ExtActed {
  s: 'w' | 'f' | 'd' | 'x'
  why?: 'fight' | 'gone' | 'protected' | 'error' | 'no'
  say?: string
}
const acted = one<ExtActed['s']>('w', 'f', 'd', 'x'), because = one<NonNullable<ExtActed['why']>>('fight', 'gone', 'protected', 'error', 'no')
/** The section "acts": what became of the clicks of the last minute, by their t. */
export function actsOf(section: unknown): Record<number, ExtActed> {
  const out: Record<number, ExtActed> = {}
  for (const r of list(table(section) ? section.all : undefined).slice(0, 40)) {
    if (!table(r) || !Number.isInteger(r.t) || !acted(r.s)) continue
    const why = because(r.why), say = note(r.say)
    out[r.t as number] = { s: acted(r.s)!, ...(why && { why }), ...(why === 'no' && say && { say }) }
  }
  return out
}

/** A line of an addon in Attention. id: "Folder:key". */
export interface ExtNotice {
  id: string
  text: string
  tone?: Tone
  place?: ExtPlace
}
const NOTICE = /^[^:/\\<>"|?*]{1,80}:[a-z0-9_-]{1,32}$/
/** The section "notices": those up, LIMITS.notices of an addon at most. */
export function noticesOf(section: unknown): ExtNotice[] {
  const count = new Map<string, number>(), seen = new Set<string>()
  return list(table(section) ? section.all : undefined).slice(0, LIMITS.addons * LIMITS.notices).flatMap((n): ExtNotice[] => {
    const held = fieldsOf(n, { 'id!': (v) => (typeof v === 'string' && NOTICE.test(v) ? v : undefined), 'text!': said(LIMITS.notice), tone, place: placeOf })
    if (!held || seen.has(held.id as string)) return []
    const of = addonOf(held.id as string), n2 = (count.get(of) ?? 0) + 1
    if (n2 > LIMITS.notices) return []
    count.set(of, n2)
    seen.add(held.id as string)
    return [held as unknown as ExtNotice]
  })
}
