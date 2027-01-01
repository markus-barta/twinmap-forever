import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { navFrom, NAV_FORMATS } from '../shared/nav-data'
import { chunkAt, hostileGround } from '../shared/towns'
import { gridOf, known, plainFloors, PREFER_ROADS, readAddonNav, shortestPathFolder, thin, walker, type Yards } from './walk'

const shipped = navFrom(readFileSync(join(__dirname, '..', '..', 'resources', 'nav', 'nav0.json'), 'utf8'))!
// Elwynn Forest as the game's tables have it: a percent of its map to yards north and west.
const ELWYNN = { minX: -10254.166015625, minY: -1935.4166259765625, maxX: -7939.5830078125, maxY: 1535.4166259765625 }
const elwynn = (px: number, py: number): Yards => [ELWYNN.maxX - (py / 100) * (ELWYNN.maxX - ELWYNN.minX), ELWYNN.maxY - (px / 100) * (ELWYNN.maxY - ELWYNN.minY)]
const crow = (a: Yards, b: Yards): number => Math.hypot(a[0] - b[0], a[1] - b[1])

test('from Goldshire to the door of Northshire Abbey the way goes round, by the road, and ends where asked', () => {
  const find = walker(shipped), from = elwynn(42.1, 65.9), to = elwynn(48.2, 42.9)
  const walk = find(from, to)!
  expect(walk.points[0]).toEqual(from)
  expect(walk.points.at(-1)).toEqual(to)
  expect(walk.yards).toBeGreaterThan(crow(from, to))
  expect(walk.yards).toBeLessThan(crow(from, to) * 1.6)
  // Thinned to its turns: far fewer points than cells walked, none a jump of more than a few hundred yards.
  expect(walk.points.length).toBeLessThan(walk.yards / 8 / 2)
  for (let i = 1; i < walk.points.length; i++) expect(crow(walk.points[i - 1]!, walk.points[i]!)).toBeLessThan(600)
})

test('out of Northshire Valley the way goes through the gate, not over the wall', () => {
  const find = walker(shipped), from = elwynn(45.5, 48.2), to = elwynn(42.1, 65.9)
  expect(find(from, to)!.yards).toBeGreaterThan(crow(from, to) * 1.15)
})

// Places of Shortest Path Forever's own checks of its grid (tests/path_spec.lua), in yards of the world.
const GOLDSHIRE: Yards = [-9459, 43], NORTHSHIRE: Yards = [-8914, -135], STORMWIND_FLIGHT: Yards = [-8840.56, 489.7]

test('from one point to many in one search: behind the wall of Stormwind is further on foot than out in the forest', () => {
  const find = walker(shipped), forest: Yards = [-9459, -850], south: Yards = [-9900, 43]
  expect(crow(GOLDSHIRE, STORMWIND_FLIGHT), 'nearer as the crow flies').toBeLessThan(crow(GOLDSHIRE, forest))
  const [toForest, toStormwind, toNorthshire, atSea] = find.far(GOLDSHIRE, [forest, STORMWIND_FLIGHT, NORTHSHIRE, [0, 30000]], 1400)
  expect(toStormwind!, 'further on foot').toBeGreaterThan(toForest!)
  expect(toForest!).toBeGreaterThanOrEqual(Math.round(crow(GOLDSHIRE, forest)))
  expect(toNorthshire, 'the same way the search for one end finds').toBe(find(GOLDSHIRE, NORTHSHIRE)!.yards)
  expect(atSea).toBeNull()
  const [toSouth] = find.far(GOLDSHIRE, [south], 600)
  expect(find.far(GOLDSHIRE, [south, NORTHSHIRE], 600), 'not past the reach').toEqual([toSouth, null])
})

test('a long way takes the road: to Sentinel Hill by the road of Elwynn, and with roads preferred over the bridge of Westfall', () => {
  // As Shortest Path 1.62.8 walks it (FindSync): a yard off the road at 1.5 it fords the river under the bridge, at 2.5 it does not.
  const road: Yards = [-9747, 402], bridge: Yards = [-9840, 876], hill: Yards = [-10510, 1045]
  for (const [find, by] of [[walker(shipped), [road]], [walker(shipped, PREFER_ROADS), [road, bridge]]] as const) {
    const walk = find(GOLDSHIRE, hill)!
    for (const place of by) expect(Math.min(...walk.points.map((p) => crow(p, place)))).toBeLessThan(40)
    expect(walk.yards).toBeLessThan(crow(GOLDSHIRE, hill) * 1.5)
  }
  expect(Math.min(...walker(shipped, 1)(GOLDSHIRE, hill)!.points.map((p) => crow(p, road))), 'straight on, were the road worth nothing').toBeGreaterThan(40)
})

test('with roads preferred a way is as long or longer, and what was within the reach still is', () => {
  const find = walker(shipped), roads = walker(shipped, PREFER_ROADS)
  const around = Array.from({ length: 40 }, (_, i): Yards => [GOLDSHIRE[0] + (100 + i * 25) * Math.cos(i * 0.7), GOLDSHIRE[1] + (100 + i * 25) * Math.sin(i * 0.7)])
  const before = find.far(GOLDSHIRE, around, 1200), after = roads.far(GOLDSHIRE, around, 1200)
  expect(before.filter((yards) => yards !== null).length).toBeGreaterThan(20)
  expect(before.filter((yards, i) => yards !== null && after[i] === null)).toEqual([])
  const lakeshire: Yards = [-9250, -2200]
  expect(roads(GOLDSHIRE, lakeshire)!.yards).toBeGreaterThan(find(GOLDSHIRE, lakeshire)!.yards)
})

test('where nothing can be walked there is no way', () => {
  const find = walker(shipped)
  expect(find(elwynn(42.1, 65.9), [0, 30000])).toBeNull() // far out at sea
})

test('across a continent the way goes gate to gate on the graph, as long as the one Shortest Path walks', () => {
  const find = walker(shipped), ironforge: Yards = [-4821.78, -1155.44]
  const walk = find(GOLDSHIRE, ironforge)!
  expect(walk.points[0]).toEqual(GOLDSHIRE)
  expect(walk.points.at(-1)).toEqual(ironforge)
  // Shortest Path 1.48.1 walks it in 10,313 yards (WalkPath, design/route-planner.md, M24-F1); the plain search gave up on it.
  expect(walk.yards).toBeGreaterThan(10313 * 0.95)
  expect(walk.yards).toBeLessThan(10313 * 1.05)
  expect(walk.heights).toHaveLength(walk.points.length)
})

test('past Brill the Alliance goes round the town and the Horde through it; a way that ends there goes in', () => {
  const find = walker(shipped), brill: Yards = [2260, 290], east: Yards = [2243, -440], west: Yards = [2350, 870]
  const alliance = hostileGround(0, 'A'), inTown = (points: Yards[]): number => {
    let yards = 0
    points.slice(1).forEach((b, i) => {
      const a = points[i]!, n = Math.ceil(crow(a, b) / 5)
      for (let k = 0; k < n; k++) if (alliance.has(chunkAt(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n))) yards += crow(a, b) / n
    })
    return yards
  }
  expect(alliance.has(chunkAt(...brill))).toBe(true)
  expect(hostileGround(0, 'H').has(chunkAt(...brill))).toBe(false)
  const horde = find(east, west, undefined, undefined, Infinity, 'H')!, round = find(east, west, undefined, undefined, Infinity, 'A')!
  expect(horde).toEqual(find(east, west))
  expect(inTown(horde.points)).toBeGreaterThan(100)
  expect(inTown(round.points)).toBeLessThan(10)
  expect(round.yards).toBeLessThan(horde.yards * 1.4)
  expect(find(east, brill, undefined, undefined, Infinity, 'A')).toEqual(find(east, brill))
  // Too short a reach for the way round prices it out: the way through is given rather than none.
  expect(find(east, west, undefined, undefined, horde.yards * 1.5, 'A')).not.toBeNull()
})

test('in a capital built over its terrain no way ends on the ground under it, through the walls', () => {
  const lowest = (find: ReturnType<typeof walker>, from: Yards, to: Yards, z: number): number => Math.min(...find(from, to, z)!.heights)
  // From the cathedral to the Dwarven District, and from Old Town to the flight master: the streets are at some 95 yards, the ground under them at 60 to 79.
  const stormwind = walker(shipped)
  expect(lowest(stormwind, [-8523, 849], [-8425, 609], 108)).toBeGreaterThan(90)
  expect(lowest(stormwind, [-8752, 378], STORMWIND_FLIGHT, 102)).toBeGreaterThan(80)
  // From the gate of Orgrimmar down into the Cleft of Shadow, whose floor is at -12 and the ground under it at -25.
  const orgrimmar = walker(navFrom(readFileSync(join(__dirname, '..', '..', 'resources', 'nav', 'nav1.json'), 'utf8'))!)
  expect(orgrimmar([1400, -4370], [1835, -4363])!.heights.at(-1)).toBeGreaterThan(-15)
})

test('a line is thinned to its turns', () => {
  expect(thin([[0, 0], [1, 0.1], [2, 0], [3, 5], [4, 10]], 0.5)).toEqual([[0, 0], [2, 0], [4, 10]])
})

// The player's own Shortest Path Forever, when TWINMAP_GAME names a game folder that has it: the same reading as the shipped copy.
const INSTALLED = process.env.TWINMAP_GAME ? shortestPathFolder(process.env.TWINMAP_GAME) : ''
test.skipIf(!INSTALLED || !existsSync(INSTALLED))('the grid in the folder of Shortest Path Forever reads as the shipped one does', () => {
  const own = readAddonNav(INSTALLED, 0)!
  expect(NAV_FORMATS).toContain(own.format)
  expect(Object.keys(own.packed.grid).length).toBeGreaterThan(700)
  const there = walker(shipped)(elwynn(42.1, 65.9), elwynn(48.2, 42.9))!.yards
  expect(Math.abs(walker(own)(elwynn(42.1, 65.9), elwynn(48.2, 42.9))!.yards - there)).toBeLessThan(there * 0.2)
})

// The 16 clusters round Goldshire, Northshire Abbey and Fargodeep Mine, cut from the grid of Shortest Path Forever 1.48.1
// (format 4, as shipped) and from that of 1.41 (format 3, still read for a Shortest Path of before 1.4x installed).
const format4 = navFrom(readFileSync(join(__dirname, 'nav0-format4.fixture.json'), 'utf8'))!
const format3 = navFrom(readFileSync(join(__dirname, 'nav0-format3.fixture.json'), 'utf8'))!
// The same clusters from 1.61.0-beta.1: still format 4, with the floors packed by columns.
const columns = navFrom(readFileSync(join(__dirname, 'nav0-columns.fixture.json'), 'utf8'))!
const floorsOf = (nav: typeof shipped): string[] => Object.values(nav.packed.floor).map((blocks) => Buffer.concat(blocks.map((b) => inflateSync(Buffer.from(b, 'base64')))).toString('latin1'))
const withFloors = (nav: typeof shipped, change: (s: string) => string): typeof shipped => ({ ...nav, packed: { ...nav.packed, floor: Object.fromEntries(Object.keys(nav.packed.floor).map((k, i) => [k, [deflateSync(Buffer.from(change(floorsOf(nav)[i]!), 'latin1')).toString('base64')]])) } })

test('floors packed by columns are put back in the layout of before, and those already in it are left alone', () => {
  const packed = floorsOf(columns).filter((s) => s[0] === ':')
  expect(packed.length).toBeGreaterThan(5)
  for (const s of packed) expect(plainFloors(s).slice(0, 60)).toMatch(/^[A-Za-z0-9+/]+$/)
  expect(floorsOf(format4).every((s) => plainFloors(s) === s)).toBe(true)
  // The ways are those of the grid shipped, but for what the new bake moved.
  for (const [a, b] of [[GOLDSHIRE, NORTHSHIRE], [[-9600, -200], [-8800, 700]], [[-9740, 120], [-9828, 124]]] as [Yards, Yards][]) {
    const there = walker(shipped)(a, b)!.yards
    expect(Math.abs(walker(columns)(a, b)!.yards - there)).toBeLessThan(there * 0.02)
  }
})

test('a grid laid out in a way this app does not know is refused, whatever the number of its format', () => {
  for (const nav of [format3, format4, columns]) expect(known(nav)).toBe(true)
  expect(known(withFloors(columns, (s) => ';' + s.slice(1)))).toBe(false)
  expect(known(withFloors(format4, (s) => '\x01' + s))).toBe(false)
})

test.each([[3, format3], [4, format4], [4, columns]])('a grid of format %i is read: the way from Goldshire to the abbey is the one Shortest Path walks', (format, nav) => {
  expect(nav.format).toBe(format)
  const find = walker(nav)
  // Shortest Path 1.48.1 walks it in 633 yards (WalkPath, design/route-planner.md, M24-F1).
  const walk = find(GOLDSHIRE, NORTHSHIRE, find.stands(GOLDSHIRE).find((s) => !s.floor)?.z, find.stands(NORTHSHIRE).find((s) => !s.floor)?.z)!
  expect(walk.yards).toBeGreaterThan(633 * 0.95)
  expect(walk.yards).toBeLessThan(633 * 1.05)
  // Across the cut, three clusters apart: the graph of format 4 gives the way.
  const west: Yards = [-9600, -200], east: Yards = [-8800, 700], across = find(west, east)!
  expect(across.yards).toBeGreaterThan(crow(west, east))
  expect(across.yards).toBeLessThan(crow(west, east) * 1.6)
})

test('a folder with no Shortest Path Forever in it gives no grid', () => {
  expect(readAddonNav(join(__dirname, 'nowhere'), 0)).toBeNull()
})

test('the grid shipped is the one of Shortest Path Forever 1.62.8, and says so from the head of its files', () => {
  expect(shipped.format).toBe(4)
  expect(shipped.from).toBe('Shortest Path Forever 1.62.8')
  const grid = gridOf(join(__dirname, '..', '..', 'resources', 'nav'))
  expect(grid).toContain('"from":"Shortest Path Forever 1.62.8"')
  expect(grid).toContain(shipped.source[1]!) // the bake: another bake of the same version is another grid
  expect(grid).not.toContain('"packed"')
  expect(gridOf(join(__dirname, 'nowhere'))).toBe('\n\n') // one line a world
})

test('the yards of a walk priced among the drops are read without their mark: through Orgrimmar, and into the Tower of Azora', () => {
  // From 1.62 a dry walk round a corner is told as a drop, with 2048 added to its yards: read as they are, no way takes it.
  const kalimdor = navFrom(readFileSync(join(__dirname, '..', '..', 'resources', 'nav', 'nav1.json'), 'utf8'))!
  expect(walker(kalimdor)([1632.1, -4382], [1579.8, -4098])!.yards).toBeLessThan(380) // 366, and 416 without those walks
  // Up into the tower as well as out of it: with the grid of 1.59.5 there was no way in from the north and the east.
  const find = walker(shipped), tower = elwynn(64.6, 69.3)
  for (const from of [elwynn(48.9, 41.6), elwynn(81.4, 66.1)]) expect(find(from, tower)!.yards).toBeLessThan(find(tower, from)!.yards * 1.2)
})

test('on Zephras Isle the way from the zeppelins\' tower follows the ground, on the grid of the island', () => {
  const island = navFrom(readFileSync(join(__dirname, '..', '..', 'resources', 'nav', 'nav2991.json'), 'utf8'))!
  expect(island.from).toBe(shipped.from) // the same bake as the continents'
  // The Horde's tower (transit.ts) to the middle of the island's map (2521).
  const tower: Yards = [1962.2, 1014.9], middle: Yards = [(1247.917 + 4956.25) / 2, (-1331.25 + 4231.25) / 2]
  const walk = walker(island)(tower, middle)!
  expect(walk.points[0]).toEqual(tower)
  expect(walk.points.at(-1)).toEqual(middle)
  expect(walk.yards).toBeGreaterThan(crow(tower, middle) * 1.1)
  expect(walk.points.length).toBeGreaterThan(2)
})

test('Stormwind is walked into by its gate, and the Dun Algaz road through its tunnel, a floor under the ridge', () => {
  const find = walker(shipped), passes = (points: Yards[], at: Yards): number => Math.min(...points.slice(1).map((b, i) => {
    const a = points[i]!, dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(a[0] + t * dx - at[0], a[1] + t * dy - at[1])
  }))
  const town = find(GOLDSHIRE, STORMWIND_FLIGHT)!
  expect(town.yards).toBeGreaterThan(crow(GOLDSHIRE, STORMWIND_FLIGHT) * 1.3)
  expect(town.yards).toBeLessThan(1300)
  expect(passes(town.points, [-9068, 417]), 'by the gate').toBeLessThan(30)
  const south: Yards = [-4350.2, -2463.7], north: Yards = [-4087.6, -2463.7]
  for (const [a, b] of [[south, north], [north, south]] as const) expect(passes(find(a, b)!.points, [-4220, -2464]), 'through the tunnel').toBeLessThan(30)
  expect(find(NORTHSHIRE, GOLDSHIRE)!.yards).toBeLessThan(740) // Shortest Path finds 580 to 700, smoothed
})

test.each([['shipped', shipped], ['of format 3', format3], ['with floors by columns', columns]])('a character followed through Fargodeep Mine is told the floor it stands on, under the hill (grid %s)', (_name, nav) => {
  // Walks taken step by step over the grid, so the height stood at is known; the tracker gets every second point, and
  // whether it is indoors as the game tells it: under a roof, here a place to stand well over the one stood on.
  const find = walker(nav)
  let seed = 11, right = 0, layered = 0, below = 0
  const random = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  for (let w = 0; w < 60; w++) {
    const track = find.track()
    const path = find.wander([-9900 + random() * 150, 50 + random() * 150], 300, random)
    for (let i = 0; i < path.length; i += 2) {
      const [at, z] = path[i]!, told = track(at, find.heights(at).some((h) => h > z + 10))
      if (!told || told.over + told.under === 0) continue
      layered++
      if (Math.abs(told.z - z) <= 3) right++
      if (told.over > 0) below++
    }
  }
  expect(layered).toBeGreaterThan(200)
  expect(right / layered, `${right} of ${layered}`).toBeGreaterThan(0.9) // the bar of M16-F4; 94% shipped, 93% of format 3 in this run
  expect(below).toBeGreaterThan(0) // in the mine, the hill is over the character
})

test('a character in Stormwind is not put on the ground the grid keeps under the city', () => {
  // The floor of the cathedral, then a cell on: a wall in the grid, with only the ground 34 yards under.
  const track = walker(shipped).track(), floor: Yards = [-8506.5, 851.5], wall: Yards = [-8498.5, 851.5]
  expect(walker(shipped).heights(wall)).toEqual([74])
  expect(track(floor)).toMatchObject({ z: 108, over: 0 })
  expect(track(wall)).toBeNull()
  expect(track(floor)).toMatchObject({ z: 108, over: 0 })
})

test('where floors lie over one another, the height of an end says which one the way ends on', () => {
  // The Dun Algaz road: its tunnel, and the ridge over it.
  const find = walker(shipped), south: Yards = [-4350.2, -2463.7], inTunnel: Yards = [-4220, -2464]
  const heights = find.heights(inTunnel).sort((a, b) => a - b)
  expect(heights.length, 'a floor under the ridge').toBeGreaterThan(1)
  const low = find(south, inTunnel, undefined, heights[0]! - 1), high = find(south, inTunnel, undefined, heights.at(-1)! + 1)
  expect(low!.yards, 'through the tunnel: nearly straight').toBeLessThan(crow(south, inTunnel) * 1.3)
  expect(high === null || high.yards > low!.yards, 'onto the ridge: a longer way, or none').toBe(true)
  expect(find(south, inTunnel)!.yards, 'with no height told, the cheapest').toBe(low!.yards)
  // Further in, the road and the slope of the ridge over it: each end is walked onto as asked.
  const further: Yards = [-4180, -2464], [road, slope] = find.heights(further).sort((a, b) => a - b) as [number, number]
  expect(slope - road, 'the slope well over the road').toBeGreaterThan(30)
  expect(find(south, further, undefined, road)!.heights.at(-1)).toBeCloseTo(road, 0)
  expect(find(south, further, undefined, slope)!.heights.at(-1)).toBeCloseTo(slope, 0)
})

test('a way tells how high it is at each of its points: into Fargodeep Mine it goes down, onto the hill over it it stays up', () => {
  const find = walker(shipped), outside: Yards = [-9740, 120], over: Yards = [-9828, 124]
  const [mine, hill] = find.heights(over).sort((a, b) => a - b) as [number, number]
  expect(hill - mine, 'the hill is well over the mine').toBeGreaterThan(30)
  const down = find(outside, over, undefined, mine)!, up = find(outside, over, undefined, hill)!
  for (const way of [down, up]) expect(way.heights.length).toBe(way.points.length)
  expect(down.heights.at(-1)).toBeCloseTo(mine, 0)
  expect(up.heights.at(-1)).toBeCloseTo(hill, 0)
  expect(Math.min(...up.heights), 'never down in the mine').toBeGreaterThan(mine + 20)
})
