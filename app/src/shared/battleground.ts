// What a battleground's map shows of it as it stands (M34-F4): its bases, towers, graveyards and mines, and its flags,
// from the section "bg" of the addon (Battleground.lua). Each point carries the picture the game's own map gives it, a
// cell of the minimap's sheet of icons (Interface/Minimap/POIIcons, 14 cells of 18 pixels a row), so its state comes
// with it and nothing here has to know the states. Places come in percent of the game's map of the battleground and
// are put in the yards of the instance with that map's place in the world (UiMapAssignment).
import type { Instance } from './game'
import { MIDDLE_YARDS, type Yards } from './inside'
import type { GameMap } from './maps'

/** The cells of the flags in the sheet of icons: the Alliance's, the Horde's, one of no side. */
export const FLAG_CELLS = { alliance: 43, horde: 44, none: 45 } as const
// The game names a flag by its own picture (a file of Interface/WorldStateFrame, M34-F4: read in the game's files, not
// yet seen given in a match). ponytail: a file not listed shows the flag of no side; add it here once a strip shows it.
const FLAG_FILES: Record<number, keyof typeof FLAG_CELLS> = { 137200: 'alliance', 137203: 'alliance', 137207: 'alliance', 137204: 'horde', 137206: 'horde', 137218: 'horde', 137205: 'none' }

export interface BattlePoint {
  at: Yards
  /** The cell of the sheet of icons. */
  cell: number
  /** The point's name as the game gives it; for a flag, whose it is. */
  name: string
  flag?: keyof typeof FLAG_CELLS
}

const isTriple = (v: unknown): v is [number, number, number, ...unknown[]] => Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every((n) => typeof n === 'number' && Number.isFinite(n))

/** The points of the battleground the character is in, or none: a section of another instance, of none, or malformed. */
export function battlePoints(section: unknown, inst: Instance | undefined, maps: GameMap[]): BattlePoint[] {
  if (!section || typeof section !== 'object' || !inst) return []
  const { id, map, p, f } = section as { id?: unknown; map?: unknown; p?: unknown; f?: unknown }
  const rect = id === inst.id ? maps.find((m) => m.id === map)?.rect : undefined
  if (!rect) return []
  // As unitsOfPlace (geo.ts): x of the map runs west to east, y north to south; then yards of the instance as yardsInside.
  const at = (x: number, y: number): Yards => ({ u: MIDDLE_YARDS - (rect.maxY - (x / 100) * (rect.maxY - rect.minY)), v: MIDDLE_YARDS - (rect.maxX - (y / 100) * (rect.maxX - rect.minX)) })
  const out: BattlePoint[] = []
  for (const q of Array.isArray(p) ? p : []) if (isTriple(q)) out.push({ at: at(q[0], q[1]), cell: q[2], name: typeof q[3] === 'string' ? q[3] : '' })
  for (const q of Array.isArray(f) ? f : []) {
    if (!isTriple(q)) continue
    const flag = FLAG_FILES[q[2]] ?? 'none'
    out.push({ at: at(q[0], q[1]), cell: FLAG_CELLS[flag], name: '', flag })
  }
  return out
}
