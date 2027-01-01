// The way on foot between two points of a continent, found on the walking grid (shared/nav-data.ts)
// as Shortest Path Forever finds it in the game: cells of about 8 yards, each walkable or not, the
// steps between them open or closed, and the cells of a road cheaper than the rest. Step rules
// adapted from Routing/PathGrid.lua of Shortest Path Forever, Copyright (c) cjber,
// GPL-3.0-or-later: see THIRD-PARTY-LICENSES.
//
// A place to stand is the base surface of a cell or a floor over or under it (the streets and
// bridges of a city, the rooms of a building, a cave): the format is told in the head of Shortest
// Path Forever's Nav/Nav0.lua, and the decoding here follows its Routing/PathGrid.lua.
//
// A way between clusters two or more apart goes as Shortest Path's does (Routing/Path.lua): on
// the graph baked with the grid, gate to gate, then cell by cell within the clusters of each hop.
// The steps of the graph are priced by the share of road the data tells for each, as its cells are.
// Nearer, one plain search over the cells, which gives up past LIMIT of them. Where the height of
// an end is not known, the way starts and ends on whichever surface of its cell is cheapest.
//
// For a character of a side, a yard on the ground of a town of the other counts as TOWN yards, as in Shortest Path's
// Journey/Hazards.lua: the way goes round where going round is worth it, and through where there is no other. The town a
// way starts or ends in costs nothing more.
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { navFrom, type NavData, type NavField } from '../shared/nav-data'
import { chunkAt, hostileGround } from '../shared/towns'
import { BLOCK_YARDS, WORLDS } from '../shared/world'
import { thin } from './trip'

/** A yard off the road counts as this many on it: as Shortest Path has it, and for a player who prefers roads. */
export const OFFROAD = 1.5, PREFER_ROADS = 2.5
const TOWN = 6 // a yard in a hostile town counts as this many out of it
const CLIMB = Math.tan((50 * Math.PI) / 180) // the steepest rise a character walks up, a yard for each yard on
const SNAP = 6 // cells around a point searched for one that can be walked
const LIMIT = 400_000 // cells a search looks at before it gives up
const TRACK_SLACK = 6 // steps a tracker searches past twice the cells between two points: a ramp, a stair that turns
const LEVEL = 3 // yards between two places to stand for one to be another floor
const HIGH = 10 // yards a place must be over a character on foot in the open to be over its head (see the tracker)
const NEAR = 1 // cells from the last place within which a place with no way to it is not believed (see the tracker)
// The capitals built over their terrain, by continent: a box of yards (north from and to, west from and to) and how far over
// that ground a place must be to be the city's. The grid keeps the ground, up to 35 yards under the streets, and a way that
// ended on it went under the city, through its walls. Under Stormwind other floors lie just over it, no part of the city either.
// ponytail: two boxes by hand, the only places where the grid has over 4,000 cells of covered ground in one piece (the next has 2,000 and is walked on).
const BUILT_OVER: Record<number, [number, number, number, number, number]> = { 0: [-9160, -8255, 250, 1170, 10], 1: [1390, 2230, -4870, -3860, LEVEL] }
const AREA = 25 // places to stand a floor over the character must lead to: the top of a tree or a lamp is an island
const B64 = new Uint8Array(128)
const SYMBOLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
Array.from(SYMBOLS).forEach((c, i) => (B64[c.charCodeAt(0)] = i))

/** A point of the world, in yards: north, then west. */
export type Yards = [number, number]

const symbolAt = (s: string, i: number): number => B64[s.charCodeAt(i)]!
const inflated = (blocks: string[]): string => Buffer.concat(blocks.map((b) => inflateSync(Buffer.from(b, 'base64')))).toString('latin1')
const PLAIN = /^[A-Za-z0-9+/]*$/
const WALK_MARK = 2048 // as Shortest Path's Routing/PathGrid.lua has it

/**
 * The floors of a cluster of format 4 in the layout the reader below knows. From 1.61 Shortest Path Forever packs them
 * by columns, under the same number of format: a ":" first, then the columns of the records of the floors, of the base
 * cells and of the drops as bytes, the drops after a "|" (its tools/pack_nav_columns.py, whose restore_columns this
 * follows). What comes after the drops is left as it is. Floors with no ":" are in the old layout already.
 */
export function plainFloors(s: string): string {
  if (s[0] !== ':') return s
  const byte = (i: number): number => s.charCodeAt(i)
  const count = (i: number): number => (symbolAt(s, i) * 64 + symbolAt(s, i + 1)) * 64 + symbolAt(s, i + 2)
  const text = (v: number, width: number): string => {
    let out = ''
    for (let shift = 6 * (width - 1); shift >= 0; shift -= 6) out += SYMBOLS[(v >> shift) & 63]
    return out
  }
  const out: string[] = []
  let pos = 1
  for (const width of [4, 1]) { // the floors: what each is, its height against the one before in two bytes, its steps out; the base cells: their steps
    const n = count(pos), at = pos + 3
    out.push(s.slice(pos, at))
    pos = at + n * width
    for (let i = 0, z = 0; i < n; i++) {
      const next = pos + (symbolAt(s, pos) < 63 ? 1 : 4) // its cell, a delta
      out.push(s.slice(pos, next))
      pos = next
      if (width === 4) {
        z = (z + byte(at + n + i) + 256 * byte(at + 2 * n + i)) % 4096
        out.push(text(byte(at + i), 1), text(z, 2))
      }
      out.push(text(byte(at + n * (width - 1) + i), 2))
    }
  }
  const end = s.indexOf('|', pos), n = count(end + 1), at = end + 4
  out.push(s.slice(pos, end), s.slice(end + 1, at))
  for (let i = 0, node = 0; i < n; i++) {
    const column = (c: number): number => byte(at + n * c + i)
    node = (node + column(0) + 256 * column(1) + 65536 * column(2)) % 262144
    out.push(text(node, 3), text(column(3) >> 4, 1), text(column(3) & 15, 1), text(column(4), 1), text(column(5) + 256 * column(6), 2))
  }
  out.push(s.slice(at + n * 7))
  return out.join('')
}

/**
 * Whether the clusters of a grid are laid out as this app reads them. The number of the format does not say it all: 1.61
 * changed the floors and kept the 4. The next change is not read wrong, the grid shipped with the app is used.
 */
// ponytail: of the floors only how they start is looked at; a layout that starts as one known and goes on otherwise is not seen.
export function known(nav: NavData): boolean {
  const plain = (['grid', 'height', 'terrain'] as const).every((field) => Object.values(nav.packed[field]).every((blocks) => PLAIN.test(inflated(blocks))))
  return plain && Object.values(nav.packed.floor).every((blocks) => {
    const s = inflated(blocks)
    return s[0] === ':' ? PLAIN.test(s.slice(1, 4)) && s.includes('|') : PLAIN.test(s.slice(0, 3))
  })
}

/** The folder of Shortest Path Forever in a game folder. */
export const shortestPathFolder = (gameFolder: string): string => join(gameFolder, '_forever_', 'Interface', 'AddOns', 'ShortestPathForever')

/**
 * The grid of a continent as the player's own Shortest Path Forever has it: always the one of the
 * version installed. null where the addon is not there, or its files are not of a format this app
 * reads: the grid shipped with the app is then the one to use. The same reading as scripts/import-nav.js.
 */
export function readAddonNav(folder: string, map: number): NavData | null {
  try {
    const headFile = join(folder, 'Nav', `Nav${map}.lua`)
    if (!existsSync(headFile)) return null
    const head = readFileSync(headFile, 'utf8')
    const num = (name: string): number => Number(new RegExp(`\\b${name} = (-?[\\d.]+)`).exec(head)?.[1])
    const packed: Record<NavField, Record<string, string[]>> = { graph: {}, grid: {}, height: {}, floor: {}, terrain: {} }
    for (const file of readdirSync(join(folder, 'Nav')).filter((f) => f.startsWith(`Nav${map}_`)).sort()) {
      for (const m of readFileSync(join(folder, 'Nav', file), 'latin1').matchAll(/data\.packed\.(\w+)\[(\d+)\] = \{([^}]*)\}/g)) {
        if (m[1] === 'ceiling') continue // format 4: what is over a place, for Shortest Path's line of sight; no search here needs it
        const field = packed[m[1] as NavField]
        if (!field) return null // a field this reader does not know: a newer format
        field[Number(m[2]) - 1] = Array.from(m[3]!.matchAll(/"([^"]*)"/g), (b) => b[1]!)
      }
    }
    const data = (file: string): string => join(folder, 'Data', file)
    const version = /^## Version:\s*(\S+)/m.exec(readFileSync(join(folder, 'ShortestPathForever.toc'), 'utf8'))?.[1] ?? 'unknown'
    const nav = navFrom(JSON.stringify({
      map, from: `Shortest Path Forever ${version}, as installed`, source: head.split('\n').filter((line) => /-- (Generated|Source|Generator)/.test(line)).slice(0, 3).map((line) => line.replace(/^.*?-- /, '').trim()),
      cx0: num('cx0'), cy0: num('cy0'), nx: num('nx'), ny: num('ny'), cells: num('cells'), swim: num('swim'), zstep: num('zstep'), format: num('format'), steep: /\bsteep = true/.test(head),
      ...(/\bgraphFormat = /.test(head) && { graphFormat: num('graphFormat') }),
      ...(/\bfloorFormat = /.test(head) && { floorFormat: num('floorFormat') }),
      packed, roads: perCluster(data('RoadCells.lua'), 'RoadCells', map), roadEdges: perCluster(data('RoadEdges.lua'), 'RoadEdges', map),
      ...(/coverage symbol/.test(readFileSync(data('RoadCells.lua'), 'latin1').slice(0, 2000)) && { roadFormat: 'coverage', roadNodes: perCluster(data('RoadEdges.lua'), 'RoadNodeCoverage', map) }),
    }))
    return nav && known(nav) ? nav : null
  } catch {
    return null
  }
}

/**
 * Which bake of Shortest Path Forever the grid shipped in a folder is: its version and the lines of the bake, from the
 * head of each continent's file, without reading the rest. What is made from the grid (stands.ts, caves.ts) is made
 * again when it changes. Empty where there is no file.
 */
export function gridOf(folder: string): string {
  return WORLDS.map(({ continent }) => {
    const file = join(folder, `nav${continent}.json`), head = Buffer.alloc(2048)
    if (!existsSync(file)) return ''
    const fd = openSync(file, 'r')
    try {
      const read = readSync(fd, head, 0, head.length, 0), text = head.toString('utf8', 0, read)
      return text.slice(0, text.includes('"cx0"') ? text.indexOf('"cx0"') : read)
    } finally {
      closeSync(fd)
    }
  }).join('\n')
}

/**
 * The strings of one map in a table of a Data file of Shortest Path Forever: `ns.<table> = { [map] = { [cluster] = "..." } }`,
 * clusters counted from 1 there and from 0 here. A file can hold more than one table. The same reading as scripts/import-nav.js.
 */
export function perCluster(file: string, table: string, map: number): Record<string, string> {
  const out: Record<string, string> = {}
  let inTable = false, at: number | null = null
  for (const line of readFileSync(file, 'latin1').split('\n')) {
    const name = /^ns\.(\w+) = \{/.exec(line)
    if (name) (inTable = name[1] === table), (at = null)
    if (!inTable) continue
    const top = /^\t\[(\d+)\] = \{/.exec(line), row = /^\t\t\[(\d+)\] = "([^"]*)"/.exec(line)
    if (top) at = Number(top[1])
    else if (row && at === map) out[Number(row[1]) - 1] = row[2]!
  }
  return out
}

export interface Walk {
  /** The way, from the first point to the last, in yards of the world; thinned to its turns. */
  points: Yards[]
  yards: number
  /** How high the way is at each of its points, in yards: the floor it walks where several lie over one another. */
  heights: number[]
}

// What a cluster unpacks to. A node is a place to stand: the base surface of a cell (its number is
// the cell's, 0 to cells * cells - 1), or one of the floors over or under it (numbered after them).
interface Cluster {
  /** By node: 0 nothing, 1 ground, 2 water, 3 steep ground. */
  val: Uint8Array
  /** By cell: the data's step flags (1 closes +x, 2 closes +y, 4 opens +x+y, 8 opens -x-y). Format 3. */
  flags: Uint8Array
  /** By cell: the steps out on the base surface to the cells round it, a bit for each in the order of DX and DY. Format 4, null before. */
  moves: Uint8Array | null
  /** By node: its height, in yards. */
  z: Float32Array
  /** By node from cells * cells on: the cell a floor is over. */
  cell: Int32Array
  /** By cell: its first floor, or -1. */
  first: Int32Array
  /**
   * The steps besides the base grid's, four numbers each: dx, dy, layer, cost. layer: 0 the base
   * surface, i the cell's ith floor, -1 the surface nearest the node's height. cost: whole yards for
   * a drop, 0 for a step. Those of a node lie together: linkAt says where they begin, and the node
   * after it where they end. Numbers in a row and not a thing for each step: a continent has
   * millions of them, and as things they took some 120 bytes each (560 MB for half the Eastern
   * Kingdoms, measured on 19 November 2026).
   */
  links: Int16Array
  /** By node, and one more: where its steps begin in links, counted in steps. Null for a cluster with no floors, which has none. */
  linkAt: Int32Array | null
  /** By node: how much of it is road, from 0 (none) to 63 (all of it). */
  road: Uint8Array
  /** By cell, where the ground is not its base surface: the node of its ground, or -1 for floors over no ground. Format 4's terrain field. */
  ground: Map<number, number>
}
interface Link { dx: number; dy: number; layer: number; cost: number }
/** A gate of the graph: its place to stand (a node of the continent, -1 for none), its cell on the continent, and its steps: the gate each lands on and the yards as they are priced, two numbers each. */
interface Gate { readonly place: number; gx: number; gy: number; edges: number[] }

const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1]
const KEY = 65536 // a node of the continent: its cluster times this, plus its number there
const GATE = 4096 // a gate of the graph: its cluster times this, plus its number there
const START = -1, GOAL = -2 // the two ends of a search on the graph
const NO_LINKS = new Int16Array(0)

/** A binary heap of [priority, item], least priority first. */
function heapOf(): { heap: [number, number][]; push: (e: [number, number]) => void; pop: () => [number, number] } {
  const heap: [number, number][] = []
  const push = (e: [number, number]): void => {
    let i = heap.push(e) - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (heap[p]![0] <= heap[i]![0]) break
      ;[heap[p], heap[i]] = [heap[i]!, heap[p]!]
      i = p
    }
  }
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!
    if (heap.length) {
      heap[0] = last
      for (let i = 0; ; ) {
        let s = i
        const l = 2 * i + 1, r = l + 1
        if (l < heap.length && heap[l]![0] < heap[s]![0]) s = l
        if (r < heap.length && heap[r]![0] < heap[s]![0]) s = r
        if (s === i) break
        ;[heap[s], heap[i]] = [heap[i]!, heap[s]!]
        i = s
      }
    }
    return top
  }
  return { heap, push, pop }
}

/**
 * A finder of ways on one continent's grid: the way between two points, and with `far` how many
 * yards it is on foot from one point to each of many, in one search that spreads from the first
 * (null for those not reached within `reach` yards, or with nowhere to stand). The way between two
 * points takes the height of either end when it is known: where floors lie over one another it
 * starts and ends on the one nearest that height, and not on whichever is cheapest to reach. Searched cell by
 * cell (the ends near, or the graph without a way), it gives up past `reach` yards as the search prices them with OFFROAD.
 * side: the character's, for the way to go round the towns of the other.
 */
export type Walker = ((from: Yards, to: Yards, fromZ?: number, toZ?: number, reach?: number, side?: 'A' | 'H') => Walk | null) & { far: (from: Yards, tos: Yards[], reach: number) => (number | null)[]; track: () => Tracker; wander: (from: Yards, count: number, random: () => number) => [Yards, number][]; heights: (at: Yards) => number[]; stands: (at: Yards) => { z: number; floor: boolean }[]; cells: number }

/**
 * Where a character stands, point after point (yards of the world): its height, and how many
 * other places to stand its cell has over it (a bridge over a canal, the floor above) and under
 * it. null where the point's cell has none at all. indoors: as the game tells it, for where to
 * start when there is no point before to go on, and to see a fall into a mine the points do not show.
 */
export type Tracker = (at: Yards, indoors?: boolean) => { z: number; over: number; under: number } | null

/**
 * What the hostile towns add to a way. at: how many yards one on this cell counts for. on: which of them lie in a cluster,
 * as a key for what is kept of it; empty for none.
 */
interface Dear { at: (gx: number, gy: number) => number; on: (k: number) => string }

/** Clusters are unpacked as searches cross them, and kept. offroad: how many yards on the road one off it counts as. */
export function walker(nav: NavData, offroad = OFFROAD): Walker {
  const FORMAT = nav.format, C = nav.cells, N = C * C, GX = nav.nx * C, GY = nav.ny * C, cell = BLOCK_YARDS / C
  const clusters = new Map<number, Cluster | null>()
  // Steps both ways take from a floor into the next cluster are written on that floor only: the way back is kept here, by the node it leaves from.
  const across = new Map<number, number[]>()
  const pending = new Map<number, { node: number; link: Link }[]>() // by cluster: its steps into other clusters, not yet mirrored
  const mirrored = new Set<number>()

  const text = (field: NavField, k: number): string | null => {
    const blocks = nav.packed[field][k]
    return blocks ? inflated(blocks) : null
  }
  const sym = symbolAt
  const num = (s: string, i: number, width: 2 | 3): number => (width === 2 ? sym(s, i) * 64 + sym(s, i + 1) : (sym(s, i) * 64 + sym(s, i + 1)) * 64 + sym(s, i + 2))

  // The node on a cell for a link's layer; -1 where there is none.
  function surface(c: Cluster, lc: number, layer: number, h: number): number {
    if (layer === 0) return c.val[lc] !== 0 ? lc : -1
    const first = c.first[lc]!
    if (layer > 0) {
      const node = first < 0 ? -1 : first + layer - 1
      return node >= 0 && node < c.val.length && c.cell[node] === lc ? node : -1
    }
    let best = -1, gap = Infinity
    if (c.val[lc] !== 0) (best = lc), (gap = Math.abs(c.z[lc]! - h))
    for (let node = first; node >= 0 && node < c.val.length && c.cell[node] === lc; node++) {
      if (Math.abs(c.z[node]! - h) < gap) (best = node), (gap = Math.abs(c.z[node]! - h))
    }
    return best
  }

  // The last cluster asked for: a search asks for the same one many times in a row.
  let lastK = -1, lastC: Cluster | null = null
  function cluster(k: number): Cluster | null {
    if (k === lastK) return lastC
    const kept = clusters.get(k)
    if (kept !== undefined) return (lastK = k), (lastC = kept)
    let made: Cluster | null = null
    try {
      made = unpack(k)
    } catch {
      // a cluster that does not read as the format says: nothing to walk there
    }
    clusters.set(k, made)
    return (lastK = k), (lastC = made)
  }

  function unpack(k: number): Cluster | null {
    const grid = text('grid', k), heights = text('height', k)
    if (!grid || !heights) return null
    const packed = text('floor', k), floors = packed && plainFloors(packed)
    const floorCount = floors ? countFloors(floors) : 0
    const val = new Uint8Array(N + floorCount), flags = new Uint8Array(N), z = new Float32Array(N + floorCount)
    const cellOf = new Int32Array(N + floorCount), first = new Int32Array(N).fill(-1), road = new Uint8Array(N + floorCount)
    const moves = FORMAT >= 4 ? new Uint8Array(N) : null
    let n = 0, v = 0, f = 0
    if (moves) {
      // Format 4: a palette of cells (what each is times 256, plus its steps out), then a symbol for each
      // cell: under 47 an entry of the palette, 47 a cell written out in the two symbols after it, from 48 on
      // the cell before repeated.
      const count = sym(grid, 0), palette: number[] = []
      for (let e = 0; e < count; e++) palette.push(num(grid, 1 + e * 2, 2))
      for (let i = 1 + count * 2; i < grid.length && n < N; ) {
        const s = sym(grid, i++)
        if (s >= 48) for (let r = 48; r <= s && n < N; r++) (val[n] = v), (moves[n++] = f)
        else {
          const code = s === 47 ? num(grid, i, 2) : palette[s]!
          if (s === 47) i += 2
          v = code >> 8
          f = code & 255
          val[n] = v
          moves[n++] = f
        }
      }
    } else {
      // A symbol under 48 is a cell (what it is, and its step flags); one from 48 on repeats the cell before it.
      for (let i = 0; i < grid.length && n < N; i++) {
        const s = sym(grid, i)
        if (s < 48) {
          v = s >> 4
          f = s & 15
          // In a map with steep ground a ground cell's flag 8 says it is steep, not that its -x-y diagonal is open.
          if (nav.steep && v === 1 && f >= 8) (v = 3), (f -= 8)
          val[n] = v
          flags[n++] = f
        } else for (let r = 48; r <= s && n < N; r++) (val[n] = v), (flags[n++] = f)
      }
    }
    // Heights of the cells that can be walked, each against its -y neighbour (else its -x one, else the cell before).
    const q = new Int32Array(N)
    let pos = 0, rep = 0, delta = 0, last = 0
    for (let a = 0; a < N; a++) {
      if (val[a] === 0) continue
      const pred = a % C > 0 && val[a - 1] !== 0 ? q[a - 1]! : a >= C && val[a - C] !== 0 ? q[a - C]! : last
      let h: number
      if (rep > 0) (rep--), (h = pred + delta)
      else {
        const s = sym(heights, pos)
        if (s === 47) (h = num(heights, pos + 1, 2) - 2048), (pos += 3)
        else {
          delta = s - 23
          pos++
          while (pos < heights.length && sym(heights, pos) >= 48) (rep += sym(heights, pos) - 47), pos++
          h = pred + delta
        }
      }
      last = q[a] = h
      z[a] = h * nav.zstep
    }
    const runs = nav.roads[k]
    if (runs && nav.roadFormat === 'coverage') {
      // Runs of cells with the same share of road, three symbols a run: its length, then the share.
      for (let p = 0, at = 0; p + 2 < runs.length; p += 3) {
        const run = num(runs, p, 2)
        road.fill(sym(runs, p + 2), at, at + run)
        at += run
      }
    } else if (runs) {
      // The cells that are road: runs, the first of cells that are not, two symbols a run.
      let at = 0, on = false
      for (let p = 0; p + 1 < runs.length; p += 2) {
        const run = num(runs, p, 2)
        if (on) road.fill(63, at, at + run)
        at += run
        on = !on
      }
    }
    const c: Cluster = { val, flags, moves, z, cell: cellOf, first, links: NO_LINKS, linkAt: null, road, ground: new Map() }
    if (floors) (moves ? unpackFloors4 : unpackFloors)(k, c, floors)
    // Format 4's terrain (PathGrid.lua's decodeTerrain): the cells whose ground is one of their floors, each its cell
    // as a delta (a symbol under 63 is the delta less 1, 63 is followed by the delta less 64 in three) and its ground
    // layer (a symbol under 63 is the layer less 1, 63 no ground: floors over a hole in the terrain).
    const terrain = text('terrain', k)
    for (let p = 0, lc = -1; terrain && p < terrain.length; ) {
      const d = sym(terrain, p++)
      lc += d < 63 ? d + 1 : 64 + num(terrain, (p += 3) - 3, 3)
      const layer = sym(terrain, p++), node = layer === 63 ? -1 : c.first[lc]! + layer
      c.ground.set(lc, node >= N && node < val.length && cellOf[node] === lc ? node : -1)
    }
    // A floor is as much road as its cell, but where a trail says otherwise for that one place to stand.
    for (let node = N; node < val.length; node++) road[node] = road[cellOf[node]!]!
    const trails = nav.roadNodes?.[k]
    for (let p = 0; trails && p + 3 < trails.length; p += 4) {
      const node = num(trails, p, 3)
      if (node < road.length) road[node] = sym(trails, p + 3)
    }
    return c
  }

  const countFloors = (s: string): number => num(s, 0, 3)
  // The bits set in a step mask: a floor has a landing layer for each.
  const bitsOf = (mask: number): number => {
    let n = 0
    for (; mask; mask >>= 1) n += mask & 1
    return n
  }
  // A cell or a node, as a delta from the one before: a symbol under 63 is the delta, 63 is followed by the delta - 63 in three.
  const delta = (s: string, pos: number): [number, number] => (sym(s, pos) < 63 ? [sym(s, pos), pos + 1] : [63 + num(s, pos + 1, 3), pos + 4])

  // The floors of a cluster, and the steps to and from them. A step both ways take is a bit on the
  // floor it leaves, landing on the layer the floor names for it; every other is a record of its own.
  function unpackFloors(k: number, c: Cluster, s: string): void {
    let node = N, pos = 3, lc = 0
    // By floor, from 0: arrays that start at 0 stay packed (the engine slows on one that starts at N).
    const floorCount = c.val.length - N, masks = new Int32Array(floorCount), landings = new Int32Array(floorCount)
    for (let i = num(s, 0, 3); i > 0; i--) {
      const [d, at] = delta(s, pos)
      lc += d
      if (c.first[lc]! < 0) c.first[lc] = node
      c.val[node] = sym(s, at)
      c.z[node] = num(s, at + 1, 2) - 2048
      c.cell[node] = lc
      masks[node - N] = num(s, at + 3, 2)
      landings[node - N] = at + 5
      pos = at + 5 + bitsOf(masks[node - N]!)
      node++
    }
    const { add, into } = stepList()
    const link = (from: number, dx: number, dy: number, layer: number, cost: number, both: boolean): void => {
      add(from, dx, dy, layer, cost)
      if (!both) return
      const lc = from < N ? from : c.cell[from]!, tx = Math.floor(lc / C) + dx, ty = (lc % C) + dy
      // Into another cluster: mirrored once that one is unpacked too.
      if (tx < 0 || ty < 0 || tx >= C || ty >= C) return void (pending.get(k) ?? pending.set(k, []).get(k)!).push({ node: from, link: { dx, dy, layer, cost } })
      const target = surface(c, tx * C + ty, layer, c.z[from]!)
      if (target >= 0) add(target, -dx, -dy, from < N ? 0 : from - c.first[lc]! + 1, cost)
    }
    for (let from = N; from < node; from++) {
      let landing = landings[from - N]!
      for (let d = 0, bits = masks[from - N]!; d < 8; d++, bits >>= 1) if (bits & 1) link(from, DX[d]!, DY[d]!, sym(s, landing++), 0, true)
    }
    const steps = num(s, pos, 3)
    pos += 3
    for (let i = 0, record = 0; i < steps; i++) {
      const [d, at] = delta(s, pos)
      record += d
      const kind = sym(s, at)
      link(record, DX[kind % 8]!, DY[kind % 8]!, sym(s, at + 1), 0, kind < 8)
      pos = at + 2
    }
    const drops = num(s, pos, 3)
    pos += 3
    for (let i = 0; i < drops; i++, pos += 8) link(num(s, pos, 3), sym(s, pos + 3) - 8, sym(s, pos + 4) - 8, sym(s, pos + 5), num(s, pos + 6, 2), false)
    into(c)
  }

  const clusterAt = (gx: number, gy: number): number => Math.floor(gx / C) * nav.ny + Math.floor(gy / C)
  const local = (gx: number, gy: number): number => (gx % C) * C + (gy % C)
  const inside = (gx: number, gy: number): boolean => gx >= 0 && gy >= 0 && gx < GX && gy < GY
  const value = (gx: number, gy: number): number => (inside(gx, gy) ? (cluster(clusterAt(gx, gy))?.val[local(gx, gy)] ?? 0) : 0)
  const flagsAt = (gx: number, gy: number): number => cluster(clusterAt(gx, gy))?.flags[local(gx, gy)] ?? 0
  // A step the game lets a character take: no steeper than 50 degrees up, and with steep ground at either end downhill only.
  // Format 4's steps are the ones the navmesh walks, which holds the client's slope already: there only steep ground is judged.
  const climbable = (a: Cluster, from: number, b: Cluster, to: number, yards: number): boolean => {
    const rise = b.z[to]! - a.z[from]!
    return (FORMAT >= 4 || rise <= CLIMB * yards) && ((a.val[from] !== 3 && b.val[to] !== 3) || rise <= 0)
  }
  const base = (gx: number, gy: number): [Cluster | null, number] => [cluster(clusterAt(gx, gy)), local(gx, gy)]
  const legalBetween = (ax: number, ay: number, bx: number, by: number): boolean => {
    const [a, from] = base(ax, ay), [b, to] = base(bx, by)
    return !!a && !!b && climbable(a, from, b, to, cell * Math.hypot(bx - ax, by - ay))
  }
  // A step north, south, east or west on the base surface, open in the data: its bit sits on the cell with the lower x or y.
  function stepOpen(gx: number, gy: number, dx: number, dy: number): boolean {
    const ax = dx < 0 ? gx + dx : gx, ay = dy < 0 ? gy + dy : gy
    if (value(ax, ay) === 0 || value(ax + (dx !== 0 ? 1 : 0), ay + (dy !== 0 ? 1 : 0)) === 0) return false
    const f = flagsAt(ax, ay)
    return dx !== 0 ? (f & 1) === 0 : (f & 2) === 0
  }
  const stepLegal = (gx: number, gy: number, dx: number, dy: number): boolean => stepOpen(gx, gy, dx, dy) && legalBetween(gx, gy, gx + dx, gy + dy)
  // A leg round a diagonal's corner: a step, and with steep ground at either end only between two cells of the same height.
  function detourLegal(gx: number, gy: number, dx: number, dy: number): boolean {
    if (!stepOpen(gx, gy, dx, dy)) return false
    const [a, from] = base(gx, gy), [b, to] = base(gx + dx, gy + dy)
    if (!a || !b) return false
    return a.val[from] !== 3 && b.val[to] !== 3 ? climbable(a, from, b, to, cell) : a.z[from] === b.z[to]
  }
  // A diagonal one: either way round its corner, or the data's own diagonal.
  function diagonalLegal(gx: number, gy: number, dx: number, dy: number): boolean {
    if (value(gx + dx, gy + dy) === 0) return false
    if ((detourLegal(gx, gy, dx, 0) && detourLegal(gx + dx, gy, 0, dy)) || (detourLegal(gx, gy, 0, dy) && detourLegal(gx, gy + dy, dx, 0))) return true
    const ax = dx < 0 ? gx + dx : gx, ay = dx < 0 ? gy + dy : gy, up = dx < 0 ? dy < 0 : dy > 0
    if (value(ax, ay) === 0) return false
    const f = flagsAt(ax, ay)
    return (up ? (f & 4) !== 0 : (f & 8) !== 0) && legalBetween(gx, gy, gx + dx, gy + dy)
  }

  // The steps of a cluster as they are read, five numbers each (the node they leave, then dx, dy,
  // layer, cost); into() puts them in the order of their nodes, each node's together.
  function stepList(): { add: (at: number, dx: number, dy: number, layer: number, cost: number) => void; into: (c: Cluster) => void } {
    let read = new Int32Array(4096), used = 0
    const add = (at: number, dx: number, dy: number, layer: number, cost: number): void => {
      if (used + 5 > read.length) {
        const more = new Int32Array(read.length * 2)
        more.set(read)
        read = more
      }
      read[used++] = at
      read[used++] = dx
      read[used++] = dy
      read[used++] = layer
      read[used++] = cost
    }
    const into = (c: Cluster): void => {
      const nodes = c.val.length, linkAt = new Int32Array(nodes + 1), links = new Int16Array((used / 5) * 4)
      for (let i = 0; i < used; i += 5) linkAt[read[i]! + 1]!++
      for (let at = 0; at < nodes; at++) linkAt[at + 1]! += linkAt[at]!
      const next = linkAt.slice(0, nodes)
      for (let i = 0; i < used; i += 5) {
        const o = next[read[i]!]!++ * 4
        links[o] = read[i + 1]!
        links[o + 1] = read[i + 2]!
        links[o + 2] = read[i + 3]!
        links[o + 3] = read[i + 4]!
      }
      c.links = links
      c.linkAt = linkAt
    }
    return { add, into }
  }
  // Format 4's floors (PathGrid.lua's decodeFloors and decodeLinks): every step is one way, as the
  // navmesh walks it, so nothing is mirrored. The floors, each its cell (a delta), what it is, its
  // height and its steps out; then the base cells with steps onto floors, each its cell (a delta) and
  // its steps. A step lands on the layers its landing set names; with floorFormat 1 the usual one is
  // left out (from a base cell onto a cell with one floor: that floor; from a floor onto a cell with
  // none: its base surface), but where the stream of overrides says otherwise. Then the drops.
  function unpackFloors4(_k: number, c: Cluster, s: string): void {
    let node = N, pos = 3, lc = 0
    const masks = new Int32Array(c.val.length)
    for (let i = num(s, 0, 3); i > 0; i--) {
      const [d, at] = delta(s, pos)
      lc += d
      if (c.first[lc]! < 0) c.first[lc] = node
      c.val[node] = sym(s, at)
      c.z[node] = num(s, at + 1, 2) - 2048
      c.cell[node] = lc
      masks[node] = num(s, at + 3, 2)
      pos = at + 5
      node++
    }
    const bases: number[] = []
    let base = 0, count = num(s, pos, 3)
    for (pos += 3; count > 0; count--) {
      const [d, at] = delta(s, pos)
      base += d
      bases.push(base)
      masks[base] = num(s, at, 2)
      pos = at + 2
    }
    const { add, into } = stepList()
    const implicit = nav.floorFormat === 1
    let override = pos + 3, overrideEnd = pos, ordinal = 0, nextOverride = 0
    const advance = (): void => {
      if (override >= overrideEnd) return void (nextOverride = Infinity)
      const [d, at] = delta(s, override)
      override = at
      nextOverride += d
    }
    if (implicit) {
      overrideEnd = override + num(s, pos, 3)
      pos = overrideEnd
      advance()
    }
    // A landing set: a symbol of six bits (layers 0 to 5), or 0 and then a count (2) and a layer for each.
    const landing = (from: number, dx: number, dy: number, p: number): number => {
      const layers = sym(s, p++)
      if (layers === 0) {
        const count = num(s, p, 2)
        p += 2
        for (let i = 0; i < count; i++) add(from, dx, dy, sym(s, p++), 0)
      } else for (let layer = 0, bits = layers; bits > 0; layer++, bits >>= 1) if (bits & 1) add(from, dx, dy, layer, 0)
      return p
    }
    const stepsOut = (from: number): void => {
      const cell = from < N ? from : c.cell[from]!, x = Math.floor(cell / C), y = cell % C
      for (let d = 0, bits = masks[from]!; d < 8; d++, bits >>= 1) {
        if (!(bits & 1)) continue
        const tx = x + DX[d]!, ty = y + DY[d]!
        let layer = -1
        if (implicit && tx >= 0 && ty >= 0 && tx < C && ty < C) {
          const target = tx * C + ty, first = c.first[target]!
          if (from < N) {
            if (first >= 0 && c.cell[first + 1] !== target) layer = 1
          } else if (first < 0) layer = 0
        }
        if (layer < 0) pos = landing(from, DX[d]!, DY[d]!, pos)
        else if (++ordinal === nextOverride) {
          override = landing(from, DX[d]!, DY[d]!, override)
          advance()
        } else add(from, DX[d]!, DY[d]!, layer, 0)
      }
    }
    for (let from = N; from < node; from++) stepsOut(from)
    for (const base of bases) stepsOut(base)
    const drops = num(s, pos, 3)
    pos += 3
    // From 1.62 a dry walk round a corner is priced among the drops, with WALK_MARK added to its yards.
    for (let i = 0; i < drops; i++, pos += 8) add(num(s, pos, 3), sym(s, pos + 3) - 8, sym(s, pos + 4) - 8, sym(s, pos + 5), num(s, pos + 6, 2) % WALK_MARK)
    into(c)
  }

  // The clusters round one, unpacked, and their steps into it mirrored.
  function mirrorInto(k: number): void {
    if (mirrored.has(k)) return
    mirrored.add(k)
    const kx = Math.floor(k / nav.ny), ky = k % nav.ny
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const nx = kx + ox, ny = ky + oy, other = nx * nav.ny + ny
        if ((ox === 0 && oy === 0) || nx < 0 || ny < 0 || nx >= nav.nx || ny >= nav.ny) continue
        const from = cluster(other)
        for (const { node, link } of (from && pending.get(other)) || []) {
          const lc = node < N ? node : from!.cell[node]!, gx = nx * C + Math.floor(lc / C) + link.dx, gy = ny * C + (lc % C) + link.dy
          if (!inside(gx, gy) || clusterAt(gx, gy) !== k) continue
          const into = cluster(k), target = into ? surface(into, local(gx, gy), link.layer, from!.z[node]!) : -1
          if (target >= 0) (across.get(k * KEY + target) ?? across.set(k * KEY + target, []).get(k * KEY + target)!).push(other * KEY + node)
        }
      }
    }
  }

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const
  type Visit = (next: number, tx: number, ty: number, into: Cluster, target: number, drop: number) => void
  // Every step that can be taken from a place to stand: on the base grid, by the cluster's own
  // links, and in from the floors of the next cluster. drop: yards of a drop, 0 for a step.
  function steps(here: number, visit: Visit): void {
    const [gx, gy, c, node] = placeOf(here), k = Math.floor(here / KEY), lx = gx % C, ly = gy % C
    if (node < N && c.moves) {
      // Format 4: the steps out the data names, on the base surface, into the next cluster too (Shortest
      // Path searches one cluster at a time and crosses on its graph, whose steps across are these).
      for (let d = 0, bits = c.moves[node]!; bits; d++, bits >>= 1) {
        if (!(bits & 1)) continue
        const tx = gx + DX[d]!, ty = gy + DY[d]!
        if (!inside(tx, ty)) continue
        const tk = clusterAt(tx, ty), into = tk === k ? c : cluster(tk), target = local(tx, ty)
        if (into && into.val[target] !== 0 && climbable(c, node, into, target, cell)) visit(tk * KEY + target, tx, ty, into, target, 0)
      }
    } else if (node < N) {
      for (const [dx, dy] of DIRS) {
        const tx = gx + dx, ty = gy + dy
        if (!inside(tx, ty) || !(dx !== 0 && dy !== 0 ? diagonalLegal(gx, gy, dx, dy) : stepLegal(gx, gy, dx, dy))) continue
        const tk = clusterAt(tx, ty)
        visit(tk * KEY + local(tx, ty), tx, ty, cluster(tk)!, local(tx, ty), 0)
      }
    }
    for (let i = c.linkAt ? c.linkAt[node]! * 4 : 0, end = c.linkAt ? c.linkAt[node + 1]! * 4 : 0; i < end; i += 4) {
      const dx = c.links[i]!, dy = c.links[i + 1]!, tx = gx + dx, ty = gy + dy
      if (!inside(tx, ty)) continue
      const tk = clusterAt(tx, ty), into = cluster(tk), target = into ? surface(into, local(tx, ty), c.links[i + 2]!, c.z[node]!) : -1
      if (target >= 0 && climbable(c, node, into!, target, cell * Math.hypot(dx, dy))) visit(tk * KEY + target, tx, ty, into!, target, c.links[i + 3]!)
    }
    // At the edge of a cluster: the steps that come in from the floors of the next one.
    if (lx === 0 || ly === 0 || lx === C - 1 || ly === C - 1) {
      mirrorInto(k)
      for (const next of across.get(here) ?? []) {
        const [tx, ty, into, target] = placeOf(next)
        if (climbable(c, node, into, target, cell * Math.hypot(tx - gx, ty - gy))) visit(next, tx, ty, into, target, 0)
      }
    }
  }
  const placeOf = (key: number): [number, number, Cluster, number] => {
    const k = Math.floor(key / KEY), node = key % KEY, c = cluster(k)!, lc = node < N ? node : c.cell[node]!
    return [Math.floor(k / nav.ny) * C + Math.floor(lc / C), (k % nav.ny) * C + (lc % C), c, node]
  }
  // Every place to stand on a cell: its base surface and its floors.
  function standing(gx: number, gy: number): number[] {
    if (!inside(gx, gy)) return []
    const k = clusterAt(gx, gy), c = cluster(k), lc = local(gx, gy), out: number[] = []
    if (!c) return out
    if (c.val[lc] !== 0) out.push(k * KEY + lc)
    for (let node = c.first[lc]!; node >= 0 && node < c.val.length && c.cell[node] === lc; node++) if (c.val[node] !== 0) out.push(k * KEY + node)
    return out
  }
  // The places of a cell that are the city's, where it is built over its terrain: no one stands under it. All of them elsewhere, and where there is no other.
  function overGround(here: number[], [x, y]: Yards): number[] {
    const box = BUILT_OVER[nav.map], ground = box && x > box[0] && x < box[1] && y > box[2] && y < box[3] ? here.find(onGround) : undefined
    const city = ground === undefined ? [] : here.filter((n) => zOf(n) > zOf(ground) + box![4])
    return city.length ? city : here
  }
  // The places to stand nearest to a point. Its height is not known here, so every surface of that cell counts.
  function snap([x, y]: Yards): number[] {
    const gx = Math.floor((x - nav.cx0 * BLOCK_YARDS) / cell), gy = Math.floor((y - nav.cy0 * BLOCK_YARDS) / cell)
    let best: number[] = [], least = Infinity
    for (let dx = -SNAP; dx <= SNAP; dx++) {
      for (let dy = -SNAP; dy <= SNAP; dy++) {
        if (dx * dx + dy * dy >= least) continue
        const here = standing(gx + dx, gy + dy)
        if (here.length) (best = here), (least = dx * dx + dy * dy)
      }
    }
    return overGround(best, [x, y])
  }
  const middle = (gx: number, gy: number): Yards => [nav.cx0 * BLOCK_YARDS + (gx + 0.5) * cell, nav.cy0 * BLOCK_YARDS + (gy + 0.5) * cell]

  // Where a point stands: all the places of the nearest cell that can be walked or, with its height known, the one
  // place nearest it in all three directions among the cells around (the top of a lift is over the cell at its foot).
  function at(p: Yards, z?: number): number[] {
    if (z === undefined) return snap(p)
    const gx = Math.floor((p[0] - nav.cx0 * BLOCK_YARDS) / cell), gy = Math.floor((p[1] - nav.cy0 * BLOCK_YARDS) / cell)
    let best = -1, least = Infinity
    for (let dx = -SNAP; dx <= SNAP; dx++) {
      for (let dy = -SNAP; dy <= SNAP; dy++) {
        for (const place of standing(gx + dx, gy + dy)) {
          const d = (dx * cell) ** 2 + (dy * cell) ** 2 + (zOf(place) - z) ** 2
          if (d < least) (best = place), (least = d)
        }
      }
    }
    return best < 0 ? [] : [best]
  }
  // One search from a point. To one end it is steered towards it; to many it spreads evenly, until
  // each is reached or the yards walked (as the search prices them) pass `reach`. goals: by end, the
  // place to stand the way arrives at, or -1.
  function search(from: Yards, tos: Yards[], reach: number, fromZ?: number, toZ?: number): { came: Map<number, number>; goals: number[] } {
    const starts = at(from, fromZ), ends = new Map<number, number[]>()
    tos.forEach((to, i) => {
      // An end farther than the reach as the crow flies would only keep the search going to its edge.
      const nodes = Math.hypot(to[0] - from[0], to[1] - from[1]) > reach ? [] : at(to, toZ)
      for (const node of nodes) (ends.get(node) ?? ends.set(node, []).get(node)!).push(i)
    })
    const { came, goals } = spread(starts, ends, tos.length, reach, tos.length === 1)
    return { came, goals }
  }
  // The search itself, between places to stand: from the starts until every end (by its number) is
  // reached, steered towards the one end when `aimed`. within: the clusters it may enter, all when
  // missing. dear: the hostile towns. cost: the yards walked to each place it reached, as the search prices them.
  function spread(starts: number[], ends: Map<number, number[]>, count: number, reach: number, aimed: boolean, within?: Set<number>, dear?: Dear): { came: Map<number, number>; goals: number[]; cost: Map<number, number> } {
    const cost = new Map<number, number>(), came = new Map<number, number>(), done = new Set<number>(), goals: number[] = Array(count).fill(-1)
    let left = new Set([...ends.values()].flat()).size
    if (!starts.length || !left) return { came, goals, cost }
    const aim = aimed ? placeOf(ends.keys().next().value!) : null
    // On the heap: the yards walked plus, to one end, the yards still to go as the crow flies.
    const { heap, push, pop } = heapOf()
    for (const start of starts) {
      cost.set(start, 0)
      push([0, start])
    }
    while (heap.length && done.size < LIMIT) {
      const here = pop()[1]
      if (done.has(here)) continue
      done.add(here)
      const walked = cost.get(here)!
      if (walked > reach) break
      for (const i of ends.get(here) ?? []) if (goals[i]! < 0) (goals[i] = here), left--
      if (!left) break
      const [gx, gy, c] = placeOf(here)
      const relax = (next: number, tx: number, ty: number, into: Cluster, target: number, drop: number): void => {
        if (done.has(next) || (within && !within.has(Math.floor(next / KEY)))) return
        // Yards walked: the map's own price in water, a drop at its own; all of it dearer off the road, as Shortest Path has it.
        const walks = drop > 0 ? drop : cell * (tx !== gx && ty !== gy ? Math.SQRT2 : 1) * (into.val[target] === 2 ? nav.swim : 1)
        const step = walks * (1 + (offroad - 1) * (1 - into.road[target]! / 63)) * (dear ? dear.at(tx, ty) : 1)
        if (walked + step >= (cost.get(next) ?? Infinity)) return
        cost.set(next, walked + step)
        came.set(next, here)
        push([walked + step + (aim ? cell * Math.hypot(tx - aim[0], ty - aim[1]) : 0), next])
      }
      steps(here, relax)
    }
    return { came, goals, cost }
  }
  // The graph Shortest Path bakes with the grid: in each cluster its gates (places to stand by the
  // cluster's edge) and the yards on foot from each to the others there and to the gates of the next
  // clusters it steps into. Format 3: the count (2); for each gate its cell (3), layer (1), component
  // (2) and steps (1); then for each gate its steps, each the cluster it lands in (1, as 3 * (dx + 1)
  // + dy + 1), the gate there (2), and the yards (2) and the yards walking on water (2).
  const graphs = new Map<number, Gate[] | null>()
  // What a yard of each step of a cluster's graph counts for, by the step's number there (roadEdges, PathGrid.lua's
  // decodeRoadEdges): "=" and a count (2) for steps all off the road, else four symbols a step, the price Shortest Path
  // baked with a yard off the road at 1.5 and the detour it made for the road, then the two again walking on water. The
  // part of the price that is off the road is priced anew. Not as many as the graph has: another bake, and none is told.
  function pricesOf(k: number, count: number): (step: number) => number {
    const s = nav.roadEdges[k] ?? '', prices: number[] = []
    for (let pos = 0; pos < s.length; ) {
      if (s[pos] === '=') {
        for (let n = num(s, pos + 1, 2); n > 0; n--) prices.push(offroad)
        pos += 3
      } else {
        const price = sym(s, pos) / 63, detour = sym(s, pos + 1) / 63
        prices.push(1 + detour / 2 + (price - detour) * (offroad - 1))
        pos += 4
      }
    }
    return (step) => (prices.length === count ? prices[step]! : offroad)
  }
  function gates(k: number): Gate[] | null {
    if (graphs.has(k)) return graphs.get(k)!
    let out: Gate[] | null = null
    try {
      const s = text('graph', k)
      if (s) {
        const kx = Math.floor(k / nav.ny), ky = k % nav.ny, meta: [number, number, number[]][] = []
        const into = (off: number, gate: number, yards: number, edges: number[]): void => {
          const tx = kx + Math.floor(off / 3) - 1, ty = ky + (off % 3) - 1
          if (tx >= 0 && ty >= 0 && tx < nav.nx && ty < nav.ny) edges.push((tx * nav.ny + ty) * GATE + gate, yards)
        }
        if (nav.graphFormat === 1) for (const gate of indexedGates(s, k)) meta.push(gate)
        else {
          let pos = 2
          const heads: [number, number, number][] = []
          for (let i = num(s, 0, 2); i > 0; i--, pos += 7) heads.push([num(s, pos, 3), sym(s, pos + 3), sym(s, pos + 6)])
          const price = pricesOf(k, heads.reduce((n, [, , degree]) => n + degree, 0))
          let step = 0
          for (const [lc, layer, degree] of heads) {
            const edges: number[] = []
            for (let e = 0; e < degree; e++, pos += 7) into(sym(s, pos), num(s, pos + 1, 2), num(s, pos + 3, 2) * price(step++), edges)
            meta.push([lc, layer, edges])
          }
        }
        out = meta.map(([lc, layer, edges]) => {
          // Its place only when asked: the search on the graph crosses many clusters whose cells it never needs.
          let place: number | undefined
          return {
            gx: kx * C + Math.floor(lc / C), gy: ky * C + (lc % C), edges,
            get place(): number {
              if (place === undefined) {
                const c = cluster(k), node = c ? surface(c, lc, layer, 0) : -1
                place = node < 0 ? -1 : k * KEY + node
              }
              return place
            },
          }
        })
      }
    } catch {
      out = null // a graph that does not read as the format says: the plain search is left
    }
    graphs.set(k, out)
    return out
  }
  // Format 4's graph (graphFormat 1, PathGrid.lua's indexGraph and indexedEdges): bytes and not
  // symbols. The count of gates, then twelve lengths, then twelve streams of varints: by gate the place
  // on the cluster's rim, the layer, the component, the steps and the steps past the plain ones; by step
  // the cluster it goes to (a byte, 3 * (dx + 1) + dy + 1, 4 for this one), the gate there and the yards
  // and the yards in water past the straight line, each against the step before it; and the extra
  // bytes of those three for each gate. Gives each gate's cell, layer and steps (gate, yards: the yards in water too, and priced by the road).
  function indexedGates(s: string, k: number): [number, number, number[]][] {
    const byte = (i: number): number => s.charCodeAt(i)
    const varint = (at: number): [number, number] => {
      let value = byte(at)
      if (value < 128) return [value, at + 1]
      let total = value - 128, scale = 128
      do {
        value = byte(++at)
        total += (value % 128) * scale
        scale *= 128
      } while (value >= 128)
      return [total, at + 1]
    }
    const signed = (at: number): [number, number] => {
      const [v, next] = varint(at), half = Math.floor(v / 2)
      return [v % 2 === 0 ? half : -half - 1, next]
    }
    // A place on the rim: the first row, the last row, the first column, the last column, then any other cell.
    const rim = (place: number): number =>
      place < C ? place : place < 2 * C ? (C - 1) * C + place - C : place < 3 * C - 2 ? (place - 2 * C + 1) * C : place < 4 * C - 4 ? (place - 3 * C + 3) * C + C - 1 : place - (4 * C - 4)
    let [n, pos] = varint(0)
    const p: number[] = []
    for (let i = 0, size = 0; i < 12; i++) {
      p.push(size)
      const [length, next] = varint(pos)
      size += length
      pos = next
    }
    for (let i = 0; i < 12; i++) p[i]! += pos
    ;[, p[2]] = varint(p[2]!) // the component most gates have: not needed here
    const rows: { lc: number; layer: number; degree: number; base: number; offsets: number; targets: number; walking: number; swimming: number }[] = []
    for (let i = 0; i < n; i++) {
      let place, layer, degree, suffix
      ;[place, p[0]] = varint(p[0]!)
      ;[layer, p[1]] = varint(p[1]!)
      ;[, p[2]] = varint(p[2]!)
      ;[degree, p[3]] = varint(p[3]!)
      ;[suffix, p[4]] = varint(p[4]!)
      const row = { lc: rim(place), layer, degree, base: degree - suffix, offsets: p[5]!, targets: p[6]!, walking: p[7]!, swimming: p[8]! }
      p[5]! += degree
      for (let j = 6; j <= 8; j++) {
        const [extra, next] = varint(p[j + 3]!)
        p[j + 3] = next
        p[j]! += degree + extra
      }
      rows.push(row)
    }
    const kx = Math.floor(k / nav.ny), ky = k % nav.ny, price = pricesOf(k, rows.reduce((n, row) => n + row.degree, 0))
    let step = 0
    return rows.map((row, ordinal) => {
      const edges: number[] = [], x = Math.floor(row.lc / C), y = row.lc % C
      let { targets, walking, swimming } = row, local = ordinal, previous = new Map<number, number>()
      for (let e = 0; e < row.degree; e++) {
        if (e === row.base) (local = ordinal), (previous = new Map())
        const off = byte(row.offsets + e)
        let target, walk, swim
        ;[target, targets] = signed(targets)
        ;[walk, walking] = signed(walking)
        ;[swim, swimming] = signed(swimming)
        let distance: number
        if (off === 4) {
          target += local
          local = target
          const dest = rows[target]?.lc ?? row.lc, ax = Math.abs(Math.floor(dest / C) - x), ay = Math.abs((dest % C) - y)
          distance = Math.max(ax, ay) + (Math.SQRT2 - 1) * Math.min(ax, ay)
        } else {
          target += previous.get(off) ?? 0
          previous.set(off, target)
          distance = Math.floor(off / 3) !== 1 && off % 3 !== 1 ? Math.SQRT2 : 1
        }
        walk += Math.floor(distance * cell + 0.5)
        const tx = kx + Math.floor(off / 3) - 1, ty = ky + (off % 3) - 1, yards = (walk + swim) * price(step++)
        if (tx >= 0 && ty >= 0 && tx < nav.nx && ty < nav.ny) edges.push((tx * nav.ny + ty) * GATE + target, yards)
      }
      return [row.lc, row.layer, edges]
    })
  }
  const gateOf = (id: number): Gate | undefined => gates(Math.floor(id / GATE))?.[id % GATE]
  // A way between clusters apart, as Shortest Path finds it: from the start to the gates of its
  // cluster, gate to gate on the graph, from the gates of the goal's cluster to the goal; then the
  // cells of each hop, searched within the one or two clusters it crosses. null where the graph
  // gives no way: the plain search is left to try.
  // ponytail: the walks from the goal to its gates are searched from the goal outwards, as if every
  // step went both ways; a drop that lands by the goal is not told from a climb. Search them inwards
  // if ways are seen to end by climbing a ledge.
  // The steps of a gate, those within a cluster with a hostile town dearer by the part of the straight line between the two
  // that is in it, as Shortest Path does: the graph is baked without towns. The cells of each hop are then searched as they are.
  // ponytail: the straight line is a guess, and 4 ways in 298 past a town come out longer for nothing; searching the cells between gates finds the best one, but takes seconds.
  const dearer = new Map<string, number[]>()
  function edgesOf(id: number, dear?: Dear): number[] {
    const gate = gateOf(id), k = Math.floor(id / GATE), towns = dear?.on(k)
    if (!gate || !towns) return gate?.edges ?? []
    const key = `${id} ${towns}`
    if (!dearer.has(key)) {
      dearer.set(key, gate.edges.map((v, e, all) => {
        if (e % 2 === 0 || Math.floor(all[e - 1]! / GATE) !== k) return v
        const to = gateOf(all[e - 1]!)!, dx = to.gx - gate.gx, dy = to.gy - gate.gy, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2)
        let sum = 0
        for (let i = 0; i < n; i++) sum += dear!.at(gate.gx + Math.round((dx * (i + 0.5)) / n), gate.gy + Math.round((dy * (i + 0.5)) / n))
        return n ? (v * sum) / n : v
      }))
    }
    return dearer.get(key)!
  }
  function overGraph(starts: number[], ends: number[], dear?: Dear): number[] | null {
    const sk = Math.floor(starts[0]! / KEY), gk = Math.floor(ends[0]! / KEY), first = gates(sk), last = gates(gk)
    if (!first || !last) return null
    const toGates = (from: number[], k: number, list: Gate[]): ReturnType<typeof spread> => {
      const marks = new Map<number, number[]>()
      list.forEach((g, i) => g.place >= 0 && (marks.get(g.place) ?? marks.set(g.place, []).get(g.place)!).push(i))
      return spread(from, marks, list.length, Infinity, false, new Set([k]), dear)
    }
    const out = toGates(starts, sk, first), into = toGates(ends, gk, last)
    const finish = new Map<number, number>()
    last.forEach((g, i) => into.goals[i]! >= 0 && finish.set(gk * GATE + i, into.cost.get(g.place)!))
    if (!finish.size) return null
    // Gate to gate, steered by the yards left as the crow flies to the goal (less the reach of a snap, so never too many).
    const [ex, ey] = placeOf(ends[0]!), margin = SNAP * Math.SQRT2 * cell
    const left = (g: Gate): number => {
      const dx = Math.abs(g.gx - ex), dy = Math.abs(g.gy - ey)
      return Math.max(0, (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)) * cell - margin)
    }
    const best = new Map<number, number>(), before = new Map<number, number>(), closed = new Set<number>(), { heap, push, pop } = heapOf()
    const relax = (id: number, walked: number, from: number): void => {
      if (walked >= (best.get(id) ?? Infinity)) return
      best.set(id, walked)
      before.set(id, from)
      push([walked + (id === GOAL ? 0 : left(gateOf(id)!)), id])
    }
    first.forEach((g, i) => out.goals[i]! >= 0 && relax(sk * GATE + i, out.cost.get(g.place)!, START))
    while (heap.length) {
      const id = pop()[1]
      if (id === GOAL) break
      if (closed.has(id)) continue
      closed.add(id)
      const walked = best.get(id)!, edges = edgesOf(id, dear)
      if (finish.has(id)) relax(GOAL, walked + finish.get(id)!, id)
      for (let e = 0; e < edges.length; e += 2) if (!closed.has(edges[e]!)) relax(edges[e]!, walked + edges[e + 1]!, id)
    }
    if (!before.has(GOAL)) return null
    const hops: number[] = []
    for (let id = before.get(GOAL)!; id !== START; id = before.get(id)!) hops.push(gateOf(id)!.place)
    hops.reverse()
    if (hops.some((place) => place < 0)) return null // a gate with nowhere to stand
    // The cells: to the first gate as the first search found them, hop by hop between gates, and from the last gate the goal's search walked back.
    const places = trail(out.came, hops[0]!)
    for (let i = 1; i < hops.length; i++) {
      const a = hops[i - 1]!, b = hops[i]!, hop = spread([a], new Map([[b, [0]]]), 1, Infinity, true, new Set([Math.floor(a / KEY), Math.floor(b / KEY)]), dear)
      if (hop.goals[0]! < 0) return null
      places.push(...trail(hop.came, b).slice(1))
    }
    places.push(...trail(into.came, hops.at(-1)!).reverse().slice(1))
    return places
  }
  // The places to stand a search went through to one of its goals, first to last.
  const trail = (came: Map<number, number>, goal: number): number[] => {
    const out: number[] = []
    for (let at: number | undefined = goal; at !== undefined; at = came.get(at)) out.push(at)
    return out.reverse()
  }
  // The way a search found to one of its goals: the middles of its cells, and its yards. Never
  // fewer than the crow flies: the two ends are somewhere in their cells, not at the middles.
  const wayBack = (came: Map<number, number>, goal: number, from: Yards, to: Yards): { cells: Yards[]; yards: number; high: Map<Yards, number> } => alongWay(trail(came, goal), from, to)
  function alongWay(places: number[], from: Yards, to: Yards): { cells: Yards[]; yards: number; high: Map<Yards, number> } {
    const cells: Yards[] = [], high = new Map<Yards, number>()
    for (const place of places) {
      const [gx, gy] = placeOf(place), cell = middle(gx, gy)
      cells.push(cell)
      high.set(cell, zOf(place))
    }
    let yards = 0
    for (let i = 1; i < cells.length; i++) yards += Math.hypot(cells[i]![0] - cells[i - 1]![0], cells[i]![1] - cells[i - 1]![1])
    return { cells, yards: Math.round(Math.max(yards, Math.hypot(to[0] - from[0], to[1] - from[1]))), high }
  }

  // Whether a place to stand is its cell's ground: the base surface, but where format 4's terrain names a floor (or none).
  const onGround = (key: number): boolean => {
    const [, , c, node] = placeOf(key), lc = node < N ? node : c.cell[node]!, ground = c.ground.get(lc)
    return ground === undefined ? node < N : ground === node
  }
  const zOf = (key: number): number => {
    const [, , c, node] = placeOf(key)
    return c.z[node]!
  }
  // A place to stand that leads to at least AREA others: a floor, a bridge, a hill; not the top of a tree.
  const wideKept = new Map<number, boolean>()
  const wide = (from: number): boolean => {
    if (!wideKept.has(from)) {
      const seen = new Set([from]), queue = [from]
      for (let i = 0; i < queue.length && seen.size < AREA; i++) steps(queue[i]!, (next) => void (seen.has(next) || (seen.add(next), queue.push(next))))
      wideKept.set(from, seen.size >= AREA)
    }
    return wideKept.get(from)!
  }
  // Follows one character: where it stood is where the next point is looked for from.
  const track = (): Tracker => {
    let at: number | null = null
    return ([x, y], indoors) => {
      const gx = Math.floor((x - nav.cx0 * BLOCK_YARDS) / cell), gy = Math.floor((y - nav.cy0 * BLOCK_YARDS) / cell)
      const here = standing(gx, gy)
      if (!here.length) return null // a wall, a roof, out of the grid: nothing to say, and the last place is kept
      // The places of the cell well under its ground (format 4's terrain, else the base surface): a mine under its hill.
      const ground = here.find(onGround), deep = ground === undefined ? [] : here.filter((n) => zOf(n) < zOf(ground) - HIGH)
      const highest = (list: number[]): number => list.reduce((a, b) => (zOf(b) > zOf(a) ? b : a))
      if (at === null || !here.includes(at)) {
        // From the last place, the place of this cell the fewest steps reach (the steps of a fall
        // count too); of two as few steps away, the one nearer the last height.
        let found = -1
        if (at !== null) {
          const [ax, ay] = placeOf(at), most = 2 * Math.max(Math.abs(gx - ax), Math.abs(gy - ay)) + TRACK_SLACK, z0 = zOf(at)
          const wanted = new Set(here), depth = new Map([[at, 0]]), queue = [at]
          for (let i = 0; i < queue.length; i++) {
            const from = queue[i]!, d = depth.get(from)!
            if (d >= most || found >= 0) continue
            steps(from, (next) => {
              if (depth.has(next)) return
              if (wanted.has(next) && (found < 0 || (depth.get(found) === d + 1 && Math.abs(zOf(next) - z0) < Math.abs(zOf(found) - z0)))) found = next
              depth.set(next, d + 1)
              queue.push(next)
            })
          }
        }
        // No way there, one cell on, and every place far over or under the last: the cell is a wall
        // in the grid, with only the ground it keeps under a city. Nothing to say, the last place kept.
        if (found < 0 && at !== null) {
          const [ax, ay] = placeOf(at), z0 = zOf(at)
          if (Math.max(Math.abs(gx - ax), Math.abs(gy - ay)) <= NEAR && here.every((n) => Math.abs(zOf(n) - z0) > HIGH)) return null
        }
        // None: a flight, a portal, a first point. The surface nearest the last height; with none,
        // under a roof the highest well under the ground (a mine under its hill: format 4 lays other
        // floors between), else the highest that has another over it (the ground floor of a house),
        // in the open the top one (a bridge, where a flight lands).
        const last = at === null ? null : zOf(at), top = Math.max(...here.map(zOf)), roofed = here.filter((n) => zOf(n) < top - LEVEL)
        at = found >= 0 ? found : last !== null ? here.reduce((a, b) => (Math.abs(zOf(b) - last) < Math.abs(zOf(a) - last) ? b : a)) : highest(indoors && deep.length ? deep : indoors && roofed.length ? roofed : here)
      }
      // Indoors with nothing over it, on the ground or over it, where the cell has places well under the ground: the
      // character fell in or went down a way the points did not show (off the hill into the mine), so the highest of those.
      if (indoors && deep.length && zOf(at) >= zOf(ground!) - LEVEL && !here.some((n) => zOf(n) > zOf(at!) + LEVEL)) at = highest(deep)
      // Over its head: under a roof (a mine, the floor above), or swimming (under a bridge), any
      // floor over it; on foot in the open only a high one. A city's streets lie a few yards under
      // the ground the grid keeps from the terrain beneath them, which is over no one's head.
      const z = zOf(at), [, , c, node] = placeOf(at), clear = indoors || c.val[node] === 2 ? LEVEL : HIGH
      return { z, over: here.filter((n) => zOf(n) > z + clear && wide(n)).length, under: here.filter((n) => zOf(n) < z - LEVEL).length }
    }
  }
  // For trials of the tracker: a walk taken step by step from a point, each step one the grid
  // allows, keeping its heading where it can. Gives the middle of each cell and the height stood at.
  const wander = (from: Yards, count: number, random: () => number): [Yards, number][] => {
    let here = snap(from)[0]
    if (here === undefined) return []
    const out: [Yards, number][] = []
    let heading: [number, number] = [0, 0]
    for (let i = 0; i < count; i++) {
      const [gx, gy] = placeOf(here)
      out.push([middle(gx, gy), zOf(here)])
      // A fall now and then, as a player jumps off a bridge: most of the time the steps that walk.
      let next: [number, number, number][] = []
      const falls: [number, number, number][] = []
      steps(here, (n, tx, ty, _into, _target, drop) => (drop > 0 ? falls : next).push([n, tx - gx, ty - gy]))
      if (!next.length || (falls.length && random() < 0.05)) next = falls
      if (!next.length) break
      const ahead = next.filter(([, dx, dy]) => dx === heading[0] && dy === heading[1])
      const [n, dx, dy] = ahead.length && random() < 0.8 ? ahead[Math.floor(random() * ahead.length)]! : next[Math.floor(random() * next.length)]!
      here = n
      heading = [Math.sign(dx), Math.sign(dy)]
    }
    return out
  }
  // By side: the towns hostile to it, by chunk, and which of them lie in each cluster.
  const hostile = new Map<'A' | 'H', { ground: Map<number, number>; by: Map<number, Set<number>> }>()
  function dearTo(side: 'A' | 'H', ends: Yards[]): Dear {
    let towns = hostile.get(side)
    if (!towns) {
      hostile.set(side, (towns = { ground: hostileGround(nav.map, side), by: new Map() }))
      for (const [chunk, town] of towns.ground) {
        // Sixteen chunks to a cluster each way.
        const k = (Math.floor((Math.floor(chunk / 2048) - 1024) / 16) - nav.cx0) * nav.ny + Math.floor(((chunk % 2048) - 1024) / 16) - nav.cy0
        ;(towns.by.get(k) ?? towns.by.set(k, new Set()).get(k)!).add(town)
      }
    }
    const { ground, by } = towns, free = new Set(ends.map((p) => ground.get(chunkAt(...p))))
    return {
      at: (gx, gy) => {
        const town = by.has(clusterAt(gx, gy)) ? ground.get(chunkAt(...middle(gx, gy))) : undefined
        return town === undefined || free.has(town) ? 1 : TOWN
      },
      on: (k) => [...(by.get(k) ?? [])].filter((town) => !free.has(town)).join(),
    }
  }
  // A reach is told in yards priced with OFFROAD: with roads preferred it grows as the dearest yard does, so that no place is lost.
  const reached = (reach: number): number => (reach * offroad) / OFFROAD
  // Priced past the reach by a town it cannot go round, a way is looked for again as if there were none.
  const find = (from: Yards, to: Yards, fromZ?: number, toZ?: number, reach = Infinity, side?: 'A' | 'H'): Walk | null =>
    (side && way(from, to, fromZ, toZ, reach, dearTo(side, [from, to]))) || way(from, to, fromZ, toZ, reach)
  function way(from: Yards, to: Yards, fromZ: number | undefined, toZ: number | undefined, reach: number, dear?: Dear): Walk | null {
    const starts = at(from, fromZ), ends = at(to, toZ)
    if (!starts.length || !ends.length) return null
    // Two clusters or more apart, the graph; nearer, or where the graph has no way, the plain search.
    const [ax, ay] = placeOf(starts[0]!), [bx, by] = placeOf(ends[0]!)
    let places = Math.max(Math.abs(Math.floor(ax / C) - Math.floor(bx / C)), Math.abs(Math.floor(ay / C) - Math.floor(by / C))) > 1 ? overGraph(starts, ends, dear) : null
    if (!places) {
      const { came, goals } = spread(starts, new Map(ends.map((node) => [node, [0]])), 1, reached(reach), true, undefined, dear)
      if (goals[0]! < 0) return null
      places = trail(came, goals[0]!)
    }
    const { cells, yards, high } = alongWay(places, from, to), turns = thin(cells, cell / 2)
    // The line starts and ends at the very points asked for, not at the middles of their cells.
    return { points: [from, ...turns, to], yards, heights: [high.get(cells[0]!)!, ...turns.map((p) => high.get(p)!), high.get(cells.at(-1)!)!] }
  }
  const far = (from: Yards, tos: Yards[], reach: number): (number | null)[] => {
    const { came, goals } = search(from, tos, reached(reach))
    return goals.map((goal, i) => (goal < 0 ? null : wayBack(came, goal, from, tos[i]!).yards))
  }
  // Every height there is to stand at on the cell of a point: none where nothing is walked.
  const heights = ([x, y]: Yards): number[] => standing(Math.floor((x - nav.cx0 * BLOCK_YARDS) / cell), Math.floor((y - nav.cy0 * BLOCK_YARDS) / cell)).map(zOf)
  // Every height there is to stand at on the cell of a point, lowest first, and whether it is a floor (a room, a bridge,
  // the ground under a city's streets) and not the base surface of the cell, where one mainly walks.
  const stands = ([x, y]: Yards): { z: number; floor: boolean }[] =>
    standing(Math.floor((x - nav.cx0 * BLOCK_YARDS) / cell), Math.floor((y - nav.cy0 * BLOCK_YARDS) / cell))
      .map((place) => ({ z: zOf(place), floor: place % KEY >= N }))
      .sort((a, b) => a.z - b.z)
  return Object.assign(find, { far, track, wander, heights, stands, cells: C })
}

// Kept with the trip (trip.ts), whose tests run in Node with no bundler.
export { thin }
