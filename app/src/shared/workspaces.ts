// The workspaces of the app's window (M20): the tabs at the top, each a layout of panels (dockview), kept in
// settings.json with the one open. Only the app's own window keeps them: a phone on the home network has the defaults.

import { columnsOf, extOf, isWorkspace, type Columns } from './ext'

/** The version of what is kept: another one is not read, and the defaults are laid out again. */
export const WORKSPACES_VERSION = 1

/** The panels there are, by their id: a panel of a layout kept that is none of these is taken out, but for Items, which
 * became the four of the Character workspace (M20-F8), and the Auction House, which became its search (M20-F9), and for the
 * panels of other addons, whose ids extOf knows (ext.ts): one whose addon is not there today keeps its place. */
export const PANELS = ['map', 'now', 'character', 'bags', 'bank', 'inventory', 'professions', 'spellbook', 'talents', 'search', 'item', 'mine', 'alerts', 'next', 'attention', 'pins', 'quests', 'nearby', 'experience', 'shopping', 'guide', 'web', 'feeds', 'runs', 'group', 'friends'] as const

/** The panels of the Character workspace, in the order they are laid out at first. */
export const CHARACTER = ['character', 'bags', 'bank', 'inventory'] as const

/** The panels of the auction that live in its search, as its views, until taken out into panels of their own (M20-F9). */
export const AUCTION = ['item', 'mine', 'alerts'] as const

/** A workspace by its id; the name the player gave it, if any (without, the default one in the language spoken, never
 * translated once written); its layout as dockview gives it (toJSON); from: the suggestion of an addon it was made from
 * (M37), by its id, and the columns it had then, to which it goes back when reset. */
export type Workspace = { id: string; name?: string; from?: From; layout: unknown }
export type From = { id: string; columns: Columns }

export type Workspaces = { version: typeof WORKSPACES_VERSION; open: number; spaces: Workspace[] }

/** At most this many workspaces. */
export const MOST = 6

/** A name the player writes, at most this long. */
export const NAME_MOST = 32

// The name as written, trimmed and cut short; undefined for none.
const nameOf = (name: unknown): string | undefined => (typeof name === 'string' && name.trim() ? name.trim().slice(0, NAME_MOST) : undefined)

// Where a workspace came from, as kept: nothing when it is not right, and the workspace stays.
function fromOf(kept: unknown): From | undefined {
  const { id, columns } = (typeof kept === 'object' && kept ? kept : {}) as Record<string, unknown>
  if (typeof id !== 'string' || !isWorkspace(id)) return undefined
  const held = columnsOf(columns, (p) => ((PANELS as readonly string[]).includes(p) || extOf(p) !== null ? p : undefined))
  return held.length ? { id, columns: held } : undefined
}

/** Of parts side by side, how much of the whole each takes: those that say a percent, that; the others share what is left. */
export function sharesOf(said: (number | undefined)[]): number[] {
  const sum = said.reduce<number>((n, x) => n + (x ?? 0), 0), silent = said.filter((x) => x === undefined).length
  const each = silent ? Math.max((100 - sum) / silent, 10) : 0
  return said.map((x) => (x ?? each) / (sum + each * silent))
}

/** The layout of columns as dockview reads it (fromJSON), in a window of that size. */
export function layoutOf(columns: Columns, width: number, height: number, titleOf: (id: string) => string): unknown {
  const wide = sharesOf(columns.map((c) => c.width)), all = columns.flatMap((c) => c.cells.flatMap((k) => k.panels))
  let group = 0
  const leaf = (panels: string[], size: number): unknown => ({ type: 'leaf', data: { views: panels, activeView: panels[0], id: String(++group) }, size: Math.round(size) })
  const data = columns.map(({ cells }, i) => {
    const high = sharesOf(cells.map((k) => k.height))
    return cells.length === 1 ? leaf(cells[0]!.panels, wide[i]! * width) : { type: 'branch', data: cells.map((k, j) => leaf(k.panels, high[j]! * height)), size: Math.round(wide[i]! * width) }
  })
  return { grid: { root: { type: 'branch', data, size: height }, width, height, orientation: 'HORIZONTAL' }, panels: Object.fromEntries(all.map((id) => [id, { id, contentComponent: id, title: titleOf(id) }])), activeGroup: '1' }
}

/** What was kept, if it is ours and of this version; undefined otherwise. The layouts are looked into by dockview. */
export function workspacesOf(kept: unknown): Workspaces | undefined {
  if (typeof kept !== 'object' || !kept) return undefined
  const { version, open, spaces } = kept as Record<string, unknown>
  if (version !== WORKSPACES_VERSION || !Array.isArray(spaces) || !spaces.length || spaces.length > MOST) return undefined
  const ok = spaces.every((s: unknown) => {
    if (typeof s !== 'object' || !s) return false
    const { id, layout } = s as Record<string, unknown>
    return typeof id === 'string' && /^[\w-]{1,40}$/.test(id) && typeof layout === 'object' && layout !== null
  })
  if (!ok || new Set(spaces.map((s: Workspace) => s.id)).size !== spaces.length) return undefined
  return {
    version,
    open: Number.isInteger(open) && (open as number) >= 0 && (open as number) < spaces.length ? (open as number) : 0,
    spaces: spaces.map(({ id, name, from, layout }: Workspace) => {
      const named = nameOf(name), came = fromOf(from)
      return { id, ...(named && { name: named }), ...(came && { from: came }), layout }
    }),
  }
}
