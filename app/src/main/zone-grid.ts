// Which zone each chunk of a continent's land belongs to (33 yards a side), for the layer that tints the zones by their
// levels (shared/zone-levels.ts): the area each chunk of the terrain carries, which the game's tables lead to its zone,
// read by terrainChunks, which parchment.ts reads each zone's ground with too. Water is no zone's here, so the tint
// stays on the land.
//
// Kept beside the continent's tiles: zones.bin, deflated, a two-byte map id a chunk (0 for none), north row first.
import { SIDE as GRID } from '../shared/heights'
import type { GameMap } from '../shared/maps'
import type { Table } from '../shared/wdc5'
import { blockWater, WATER } from '../shared/water'
import { BLOCKS, FLOORS, terrainFiles } from '../shared/world'

export const ZONES_FILE = 'zones.bin'
/** Chunks to a side of a continent. */
const ZONE_SIDE = BLOCKS * 16
/** In chunks: land narrower than this either way, in a world with a floor, is a seam of its terrain, not land. */
const SEAM = 5

/**
 * Every chunk of a continent's terrain, in a grid of ZONE_SIDE x ZONE_SIDE (north row first): its index there, the
 * game's area it belongs to, and whether it is water: its highest ground under its liquid (with no liquid read, under
 * the level of the sea). Chunks of no terrain are not visited. Read here for the zones and for the parchment.
 * floor: the world's (FLOORS), under which the ground is no land either; nor is a piece of land narrower than SEAM either
 * way, out in the void (the island's seams; its islet to the south is 6 by 8).
 */
export function terrainChunks(wdt: Buffer, read: (file: number) => Buffer | null, visit: (i: number, area: number, water: boolean) => void, floor?: number): void {
  const found: [number, number, boolean][] = [] // with a floor: every chunk, visited once all are read
  for (const [block, file] of terrainFiles(wdt)) {
    const adt = read(file)
    if (!adt) continue
    const row = Math.floor(block / BLOCKS), column = block % BLOCKS
    const liquids = blockWater(adt, () => WATER)
    for (let at = 0; at + 8 <= adt.length; at += 8 + adt.readUInt32LE(at + 4)) {
      if (adt.toString('latin1', at, at + 4) !== 'KNCM') continue
      const h = at + 8, x = adt.readUInt32LE(h + 4), y = adt.readUInt32LE(h + 8), z = adt.readFloatLE(h + 0x70)
      if (x >= 16 || y >= 16) continue
      let highest = -Infinity, level = -Infinity
      for (let sub = h + 128; sub + 8 <= at + 8 + adt.readUInt32LE(at + 4); sub += 8 + adt.readUInt32LE(sub + 4)) {
        if (adt.toString('latin1', sub, sub + 4) !== 'TVCM' || adt.readUInt32LE(sub + 4) < 145 * 4) continue
        for (let v = 0; v < 145; v++) highest = Math.max(highest, z + adt.readFloatLE(sub + 8 + v * 4))
        break
      }
      if (liquids) for (let r = y * 8; r <= y * 8 + 8; r++) for (let c = x * 8; c <= x * 8 + 8; c++) {
        const l = liquids.levels[r * GRID + c]!
        if (l > level) level = l // NaN where no liquid
      }
      const i = (row * 16 + y) * ZONE_SIDE + column * 16 + x, area = adt.readUInt32LE(h + 0x34), water = highest < (liquids ? level : 0)
      if (floor === undefined) visit(i, area, water)
      else found.push([i, area, water || highest < floor])
    }
  }
  if (floor === undefined) return
  const land = new Set(found.filter(([, , water]) => !water).map(([i]) => i)), kept = new Set<number>()
  for (const start of land) {
    // the piece of land around this chunk, side by side, and how far it reaches each way
    const piece = [start], seen = new Set(piece)
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
    for (let n = 0; n < piece.length; n++) {
      const i = piece[n]!, x = i % ZONE_SIDE, y = Math.floor(i / ZONE_SIDE)
      ;(left = Math.min(left, x)), (right = Math.max(right, x)), (top = Math.min(top, y)), (bottom = Math.max(bottom, y))
      for (const j of [i - 1, i + 1, i - ZONE_SIDE, i + ZONE_SIDE]) if (land.has(j) && !seen.has(j)) seen.add(j), piece.push(j)
    }
    for (const i of piece) land.delete(i)
    if (right - left + 1 >= SEAM && bottom - top + 1 >= SEAM) for (const i of piece) kept.add(i)
  }
  for (const [i, area, water] of found) visit(i, area, water || !kept.has(i))
}

/** The zone of every chunk of a continent's land. read: a file of the game; areas: its AreaTable. */
export function zoneGrid(wdt: Buffer, read: (file: number) => Buffer | null, areas: Table, maps: GameMap[], continent: number): Uint16Array {
  const own = new Map(maps.filter((m) => m.level === 'zone' && m.continent === continent && m.rect && m.area).map((m) => [m.area, m.id]))
  const parent = new Map(areas.rows.map((r) => [r.id, r.int(3)]))
  const zoneOf = (a: number): number => {
    for (let n = 0; n < 8 && !own.has(a) && parent.get(a); n++) a = parent.get(a)!
    return own.get(a) ?? 0
  }
  const grid = new Uint16Array(ZONE_SIDE * ZONE_SIDE)
  terrainChunks(wdt, read, (i, area, water) => {
    if (!water) grid[i] = zoneOf(area)
  }, FLOORS[continent])
  return grid
}
