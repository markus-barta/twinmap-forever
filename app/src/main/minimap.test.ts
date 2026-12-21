import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Far, Position } from '../shared/game'
import { MIDDLE_YARDS, type Piece } from '../shared/inside'
import { levelsOf, locate, noMinimap, viewHolds, widthsOf, type Box, type Mosaic } from '../shared/minimap'
import { groundsOf, locateAlone, lotsOf, mosaicOfGround, mosaicOfPieces, mosaicsOf, roomsAlone, startInside } from './minimap'

// The times here are told to look(), which adds how long it really took: on a slow computer a look would end after the next one is due.
beforeEach(() => void vi.spyOn(performance, 'now').mockReturnValue(0))
afterEach(() => void vi.restoreAllMocks())

test('outside dungeons and raids the screen is never read', () => {
  const inside = startInside(() => 'C:\nowhere')
  let cuts = 0
  const cut = (): null => (cuts++, null)
  const mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  // The open world, a city, under a roof, a battleground, no word from the game at all.
  for (const pos of [undefined, {}, { zone: 'Elwynn Forest', map: 1429, x: 42, y: 65 }, { zone: 'Ironforge', indoors: true }, { inst: { id: 489, kind: 'pvp', mini } }]) {
    for (let now = 0; now < 10000; now += 500) expect(inside.look(pos, cut, now)).toBeNull()
  }
  expect(cuts).toBe(0)
  // Inside a dungeon whose rooms the app has not: still nothing to look for, so nothing is read.
  for (let now = 20000; now < 30000; now += 500) expect(inside.look({ inst: { id: 36, kind: 'party', mini } }, cut, now)).toBeNull()
  expect(cuts).toBe(0)
})

test('the rooms of a dungeon are laid on one picture, each where its piece says', () => {
  // One room of 8 x 4 yards (16 x 8 pixels), all of one colour, not turned.
  const dxt = new Uint8Array((16 / 4) * (8 / 4) * 8)
  for (let block = 0; block < 8; block++) dxt.set([0xff, 0xff, 0x00, 0x00, 0, 0, 0, 0], block * 8) // white, every pixel the first colour
  const piece: Piece = { file: 1, u: 500, v: 300, width: 8, height: 4, angle: 0, bottom: 0, top: 5, building: 0, room: 0, level: 0 }
  const mosaic = mosaicOfPieces([piece], () => dxt)!
  const at = (u: number, v: number): number => mosaic.grey[(v - mosaic.v0) * mosaic.width + (u - mosaic.u0)]!
  expect(at(500, 300)).toBeCloseTo(255, 0)
  expect(at(497, 299)).toBeCloseTo(255, 0)
  expect(at(505, 300)).toBe(0) // past its wall
  expect(at(500, 303)).toBe(0)
  expect(mosaicOfPieces([], () => dxt)).toBeNull()
  // Stretched, as the game does in Stratholme: the same 16 x 8 pixels over 32 x 8 yards.
  const wide = mosaicOfPieces([{ ...piece, width: 32, height: 8, px: [16, 8] }], () => dxt)!, over = (u: number, v: number): number => wide.grey[(v - wide.v0) * wide.width + (u - wide.u0)]!
  expect([over(486, 298), over(514, 302), over(518, 300), over(500, 305)].map((g) => g > 250)).toEqual([true, true, false, false])
})

test('the shell around a dungeon is on none of its pictures, the same room of another dungeon is', () => {
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-shell-')), dxt = new Uint8Array((40 / 4) * (40 / 4) * 8)
  for (let block = 0; block < 100; block++) dxt.set([0xff, 0xff, 0x00, 0x00, 0, 0, 0, 0], block * 8)
  // Room 19 under everything, 60 yards wide; room 3 over the middle of it, a level up.
  const piece = (room: number, width: number, level: number): Piece => ({ file: 1, u: 500, v: 300, width, height: width, angle: 0, bottom: 0, top: 5, building: 0, room, level })
  const pieces = [piece(19, 60, 0), piece(3, 20, 1)]
  try {
    mkdirSync(join(folder, 'rooms'))
    writeFileSync(join(folder, 'rooms', '1.dxt'), deflateSync(dxt))
    writeFileSync(join(folder, 'interiors.json'), JSON.stringify({ maps: [47, 48].map((id) => ({ id, name: '', kind: 'dungeon', pieces })) }))
    const lit = (m: Mosaic, u: number): boolean => m.grey[(300 - m.v0) * m.width + (u - m.u0)]! > 0
    const kraul = mosaicsOf(folder, 47), other = mosaicsOf(folder, 48)
    expect(kraul.map((m) => [m.level, lit(m, 500), lit(m, 525)])).toEqual([[1, true, false]])
    expect(kraul[0]!.rooms).toEqual(['0.3'])
    expect(other.map((m) => [m.level, lit(m, 500), lit(m, 525)])).toEqual([[0, true, true], [1, true, true]])
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('rooms spread over a land make no picture (Hyjal Summit, 21,600 by 21,900 yards)', () => {
  const dxt = new Uint8Array((16 / 4) * (8 / 4) * 8)
  const room = (u: number, v: number): Piece => ({ file: 1, u, v, width: 8, height: 4, angle: 0, bottom: 0, top: 5, building: 0, room: 0, level: 0 })
  expect(mosaicOfPieces([room(500, 300), room(9000, 8000)], () => dxt)).not.toBeNull()
  expect(mosaicOfPieces([room(500, 300), room(21000, 21000)], () => dxt)).toBeNull()
})

test('rooms spread over a land are laid a lot at a time, a dungeon that fits one picture in one', () => {
  const room = (u: number, v: number): Piece => ({ file: 1, u, v, width: 8, height: 4, angle: 0, bottom: 0, top: 5, building: 0, room: 0, level: 0 })
  const cave = [room(500, 300), room(900, 700)], far = [room(21000, 21000)]
  expect(lotsOf([...cave, ...far])).toEqual([far, cave])
  expect(lotsOf([...cave, room(9000, 8000)])).toHaveLength(1)
})

test('a room alone on the black, and dark ground, are found around the last place, not in the whole dungeon', () => {
  // A hut of 14 by 12 yards with two tables: 0.5% of the minimap.
  const width = 700, height = 700, hut = { u0: 0, v0: 0, width, height, grey: new Uint8Array(width * height) }
  for (let v = 0; v < 12; v++) for (let u = 0; u < 14; u++) hut.grey[(344 + v) * width + 360 + u] = u > 9 && v < 5 ? 200 : u < 3 ? 60 : 120
  const alone = locate(levelsOf(hut), shown(hut, 340, 350), 0, { u: 336, v: 353 })!
  expect(Math.hypot(alone.u - 340, alone.v - 350)).toBeLessThanOrEqual(2)
  expect(locate(levelsOf(hut), shown(hut, 340, 350), 0)).toBeNull()
  // A cove in the dark: the picture five times as bright as the minimap, which is all under LIT.
  const cove = { ...hut, grey: twoLevels()[0]!.grey.slice(0, 600 * 600), width: 600, height: 600 }
  for (let i = 0; i < cove.grey.length; i++) cove.grey[i] = 30 + cove.grey[i]! / 2
  const dark = { ...cove, grey: cove.grey.map((g) => g / 5) }
  const found = locate(levelsOf(cove), shown(dark, 300, 300), 0, { u: 310, v: 292 })!
  expect(Math.hypot(found.u - 300, found.v - 300)).toBeLessThanOrEqual(2)
  // Nothing but the black, or a plain grey an addon lays there: nothing to find.
  for (const g of [0, 12]) expect(locate(levelsOf(cove), shown({ ...cove, grey: cove.grey.map(() => g) }, 300, 300), 0, { u: 300, v: 300 })).toBeNull()
})

test('a place is let go when a room the game always draws from there is not on the minimap', () => {
  // White rooms of 20 x 20 yards: A where the character is, B 40 yards east of it, C laid right over B.
  const dxt = new Uint8Array((40 / 4) * (40 / 4) * 8)
  for (let block = 0; block < 100; block++) dxt.set([0xff, 0xff, 0x00, 0x00, 0, 0, 0, 0], block * 8)
  const room = (u: number, room: number): Piece => ({ file: 1, u, v: 300, width: 20, height: 20, angle: 0, bottom: 0, top: 5, building: 2, room, level: 0 })
  const mosaic = mosaicOfPieces([room(500, 7), room(540, 8)], () => dxt, true)!
  // A minimap of 100 yards across at a pixel a yard, centred on A: lit where `shown` says.
  const minimap = (shown: (u: number) => boolean): Box => {
    const rgb = new Uint8Array(100 * 100 * 3)
    for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) if (Math.abs(y + 250.5 - 300) < 10 && shown(x + 450.5)) rgb.fill(200, (y * 100 + x) * 3, (y * 100 + x) * 3 + 3)
    return { size: 100, rgb }
  }
  const both = minimap((u) => Math.abs(u - 500) < 10 || Math.abs(u - 540) < 10), onlyA = minimap((u) => Math.abs(u - 500) < 10)
  const here = { u: 500, v: 300 }, views = { '2.7': '2.8' }
  expect(viewHolds(mosaic, both, 100, here, views)).toBe(true)
  expect(viewHolds(mosaic, onlyA, 100, here, views)).toBe(false)
  // Nothing known of what the game draws from A: no say either way.
  expect(viewHolds(mosaic, onlyA, 100, here, { '2.8': '2.7' })).toBeNull()
  expect(viewHolds(mosaic, onlyA, 100, here, undefined)).toBeNull()
  // B under another room: its yards tell nothing, so it is not missing.
  const stacked = mosaicOfPieces([room(500, 7), room(540, 8), room(540, 9)], () => dxt, true)!
  expect(viewHolds(stacked, onlyA, 100, here, views)).toBe(true)
  // Only the picture asked for keeps its rooms.
  expect(mosaicOfPieces([room(500, 7)], () => dxt)!.owner).toBeUndefined()
})

// Two levels of a dungeon: the lower one, and the same with a room laid over its middle.
function twoLevels(): Mosaic[] {
  const width = 600, height = 600
  const blocks = (seed: number): Float32Array => {
    const grey = new Float32Array(width * height), kept = new Map<string, number>()
    const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const key = `${Math.floor(x / 9)}:${Math.floor(y / 9)}`
        if (!kept.has(key)) kept.set(key, next() < 0.33 ? 0 : 40 + next() * 200)
        grey[y * width + x] = kept.get(key)!
      }
    }
    return grey
  }
  const lower = blocks(7), over = blocks(99), upper = lower.slice()
  for (let y = 200; y < 400; y++) for (let x = 200; x < 400; x++) upper[y * width + x] = over[y * width + x]!
  return [lower, upper].map((grey, level) => ({ u0: 1000, v0: 2000, width, height, grey, level }))
}
// The minimap as the screen shows it with the character at (u, v) on a picture: so many yards across on 238 pixels.
function shown(m: Mosaic, u: number, v: number, across = 300): Box {
  const size = 238, rgb = new Uint8Array(size * size * 3)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mu = Math.floor(u - m.u0 - across / 2 + ((x + 0.5) * across) / size), mv = Math.floor(v - m.v0 - across / 2 + ((y + 0.5) * across) / size)
      rgb.fill(mu >= 0 && mv >= 0 && mu < m.width && mv < m.height ? m.grey[mv * m.width + mu]! : 0, (y * size + x) * 3, (y * size + x) * 3 + 3)
    }
  }
  return { size, rgb }
}

test('in a dungeon with rooms over rooms the minimap tells the level the character is on', () => {
  const levels = twoLevels(), inside = startInside(() => 'anywhere', () => levels)
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  let now = 3000
  const look = (level: number, u: number, v: number): ReturnType<typeof inside.look> => inside.look(pos, () => shown(levels[level]!, u, v), (now += 600))
  // Under the upper room, then up on it, at the same place of the map.
  // The first look through the whole dungeon is on the picture with every room, which is not what shows down here: the next one finds it.
  expect(look(0, 1300, 2300)).toBeNull()
  now += 2000
  expect(look(0, 1300, 2300)).toMatchObject({ level: 0 })
  expect(look(0, 1302, 2300)).toMatchObject({ level: 0 })
  expect(look(1, 1302, 2301)).toMatchObject({ level: 1 })
  expect(Math.abs(look(1, 1304, 2301)!.u - 1304)).toBeLessThanOrEqual(1.5)
  expect(look(0, 1304, 2302)).toMatchObject({ level: 0 })
})

test('a room whose picture is shorter than its piece is laid whole, and the place in it is found', () => {
  // Rooms of blocks of random greys, a DXT block (2 yards) each. The middle one wants 67 x 67 pixels but its
  // picture is 64 x 64 (two rooms of Blackwing Lair and Caverns of Time are so): it is read at its own size.
  let seed = 5
  const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const picture = (side: number): Uint8Array => {
    const dxt = new Uint8Array((side / 4) * (side / 4) * 8)
    for (let block = 0; block < (side / 4) ** 2; block++) if (next() > 0.3) dxt.set([0, Math.floor(16 + next() * 200), 0, 0, 0, 0, 0, 0], block * 8) // first colour the greater: the block all of it
    return dxt
  }
  const piece = (file: number, u: number, side: number): Piece => ({ file, u, v: 300, width: side, height: side, angle: 0, bottom: 0, top: 5, building: 0, room: file, level: 0 })
  const pictures = new Map([[1, picture(80)], [2, picture(64)], [3, picture(80)]])
  const rooms = [piece(1, 440, 40), piece(2, 500, 33.5), piece(3, 560, 40)]
  const mosaic = mosaicOfPieces(rooms, (file) => pictures.get(file) ?? null)!
  // Its far corner too: a picture read at the size the piece wants would leave it out.
  const lit = (u: number, v: number): number => mosaic.grey[(v - mosaic.v0) * mosaic.width + (u - mosaic.u0)]!
  expect([0, 1, 2, 3].some((d) => lit(516 - d, 316 - d) > 0)).toBe(true)
  const inside = startInside(() => 'anywhere', () => [mosaic])
  const found = inside.look({ inst: { id: 469, kind: 'raid', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }, () => shown(mosaic, 505, 305), 3000)!
  expect(Math.hypot(found.u - 505, found.v - 305)).toBeLessThanOrEqual(1.5)
})

test('a dungeon with one level tells none', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, inside = startInside(() => 'anywhere', () => [only])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  const found = inside.look(pos, () => shown(only, 1300, 2300), 3000)!
  expect(found.level).toBeUndefined()
  expect(Math.abs(found.u - 1300)).toBeLessThanOrEqual(1.5)
})

test('a minimap of an odd width against the top right corner is cut inside the window', () => {
  const inside = startInside(() => 'anywhere', () => twoLevels())
  let at: number[] = []
  // A window 3440 wide: the middle 126.5 from its top and its right edge.
  inside.look({ inst: { id: 209, kind: 'party', mini: { x: 3314, y: 126, size: 253, zoom: 0 } } }, (x, y, size) => ((at = [x, y, size]), null), 3000)
  expect(at[0]).toBeGreaterThanOrEqual(0)
  expect(at[1]).toBeGreaterThanOrEqual(0)
  expect(at[0]! + at[2]!).toBeLessThanOrEqual(3440)
})

test('why the arrow is not there is told: no minimap, a zoom not known, nothing like enough', () => {
  const levels = twoLevels(), inside = startInside(() => 'anywhere', () => levels)
  const mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  inside.look({ inst: { id: 36, kind: 'party' } }, () => null, 3000)
  expect(inside.report()!.report).toMatchObject({ dungeon: 36, why: 'no minimap told' })
  // Told again at every read of the strip, it is the same report: a new one is a new look at the minimap (link.ts, health.ts).
  const first = inside.report()!.report
  inside.look({ inst: { id: 36, kind: 'party' } }, () => null, 3015)
  expect(inside.report()!.report).toBe(first)
  inside.look({ inst: { id: 36, kind: 'party', mini: { ...mini, turns: true } } }, () => null, 4000)
  expect(inside.report()!.report.why).toBe('minimap turns')
  inside.look({ inst: { id: 36, kind: 'party', mini: { ...mini, zoom: 7 } } }, () => null, 5000)
  expect(inside.report()!.report).toMatchObject({ why: 'zoom not known', zoom: 7 })
  // A square of the screen that is no minimap of this dungeon: every level tried, none sure.
  const noise = { size: 238, rgb: Uint8Array.from({ length: 238 * 238 * 3 }, (_, i) => (Math.floor(i / 3) * 37) % 256) }
  expect(inside.look({ inst: { id: 36, kind: 'party', mini } }, () => noise, 9000)).toBeNull()
  const said = inside.report()!
  expect(said.report).toMatchObject({ why: 'not sure', pictures: 2, zoom: 0, size: 238, widths: [300, 466.67] })
  expect(said.report.scores).toHaveLength(2)
  expect(said.seen).toBe(noise)
  // Found: no reason, the level and how sure. Outside again: nothing to tell.
  inside.look({ inst: { id: 36, kind: 'party', mini } }, () => shown(levels[1]!, 1300, 2300), 12000)
  expect(inside.report()!.report).toMatchObject({ level: 1, lostFor: 0 })
  expect(inside.report()!.report.why).toBeUndefined()
  inside.look({ zone: 'Elwynn Forest' }, () => null, 13000)
  expect(inside.report()).toBeNull()
})

test('a place with no rooms is told once, not at every look', () => {
  const inside = startInside(() => 'anywhere', () => []), mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  const told = (id: number, now: number): unknown => (inside.look({ inst: { id, kind: 'party', mini } }, () => null, now), inside.report()!.report)
  const first = told(36, 3000)
  expect(first).toMatchObject({ dungeon: 36, why: 'no rooms' })
  expect(told(36, 9000)).toBe(first)
  expect(told(43, 15000)).toMatchObject({ dungeon: 43, why: 'no rooms' })
})

test('out from under a roof the minimap shows the open ground, and more of it: the place is still found', () => {
  // The rooms, and the ground of the same dungeon, which looks nothing like them.
  const [rooms, other] = twoLevels(), ground: Mosaic = { ...other!, open: true, level: undefined }
  const inside = startInside(() => 'anywhere', () => [{ ...rooms!, level: undefined }, ground])
  const mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  let now = 3000
  const look = (m: Mosaic, u: number, v: number, across: number, r?: number): ReturnType<typeof inside.look> => inside.look({ inst: { id: 36, kind: 'party', mini: { ...mini, r } } }, () => shown(m, u, v, across), (now += 600))
  // Under a roof: 300 yards across, as the addon tells.
  expect(Math.abs(look(rooms!, 1300, 2300, 300, 150)!.u - 1300)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report).toMatchObject({ picture: 0, across: 300 })
  // A step on, in the open: the ground, 467 yards across. Found at once, around the place of a moment ago.
  const out = look(ground, 1302, 2300, 466.67, 233.3)!
  expect(Math.abs(out.u - 1302)).toBeLessThanOrEqual(2.5)
  expect(inside.report()!.report).toMatchObject({ picture: 1, across: 466.6 })
  // An addon that tells no width changes nothing while the picture still fits: the width of a moment ago stays.
  const old = look(ground, 1304, 2300, 466.67)!
  expect(Math.abs(old.u - 1304)).toBeLessThanOrEqual(2.5)
  expect(inside.report()!.report.across).toBe(466.6)
})

test('lost under a roof and found again a few yards on in the open, at the first look', () => {
  const [rooms, other] = twoLevels(), ground: Mosaic = { ...other!, open: true, level: undefined }
  const inside = startInside(() => 'anywhere', () => [{ ...rooms!, level: undefined }, ground]), pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  expect(inside.look(pos, () => shown(rooms!, 1300, 2300), 3000)).not.toBeNull()
  // Lost for some seconds through a door, then out in the open with dots over the minimap: too little alike for the look through the
  // whole dungeon, which starts on the rooms anyway.
  const noise = { size: 238, rgb: Uint8Array.from({ length: 238 * 238 * 3 }, (_, i) => (Math.floor(i / 3) * 37) % 256) }
  inside.look(pos, () => noise, 4000)
  const out = inside.look(pos, () => covered(shown(ground, 1330, 2300, 466.67), 0.15), 9000)
  expect(out && Math.hypot(out.u - 1330, out.v - 2300)).toBeLessThanOrEqual(2.5)
  expect(inside.report()!.report.place!.score).toBeLessThan(0.8)
})

test('with an addon that tells no width, both figures of the zoom are tried', () => {
  const [, other] = twoLevels(), ground: Mosaic = { ...other!, open: true, level: undefined }
  const inside = startInside(() => 'anywhere', () => [ground])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  // The first look through the dungeon is at the width of under a roof, the next at the one of the open.
  expect(inside.look(pos, () => shown(ground, 1300, 2300, 466.67), 3000)).toBeNull()
  expect(Math.abs(inside.look(pos, () => shown(ground, 1300, 2300, 466.67), 6000)!.u - 1300)).toBeLessThanOrEqual(2.5)
  expect(inside.report()!.report.across).toBe(466.67)
})

test('the widths the minimap may show: what the game tells first, then the two figures of its zoom', () => {
  const mini = { x: 0, y: 0, size: 238, zoom: 1 }
  expect(widthsOf(mini)).toEqual([240, 400])
  expect(widthsOf({ ...mini, r: 150 })).toEqual([300, 240, 400])
  expect(widthsOf({ ...mini, r: 121 }), 'told what the table has: once').toEqual([242, 400])
  expect(widthsOf({ ...mini, r: 9000 }), 'a radius that cannot be').toEqual([240, 400])
  expect(widthsOf({ ...mini, zoom: 9 })).toEqual([])
  expect(widthsOf({ ...mini, zoom: 9, r: 100 })).toEqual([200])
})

test('the open ground of a dungeon is laid on one picture, each block where the map has it', () => {
  // Two blocks side by side, of 4 pixels a side: the left one dark, the right one light.
  const flat = (v: number): Uint8Array => new Uint8Array(4 * 4 * 3).fill(v)
  const ground = mosaicOfGround([[30, 31], [31, 31]], (column) => flat(column === 30 ? 40 : 200))!
  const at = (u: number, v: number): number => ground.grey[(v - ground.v0) * ground.width + (u - ground.u0)]!
  expect([ground.u0, ground.v0]).toEqual([16000, 16533])
  expect(ground.width).toBeGreaterThanOrEqual(1066)
  expect(at(16100, 16700)).toBe(40)
  expect(at(16700, 16700)).toBe(200)
  expect(mosaicOfGround([], () => null)).toBeNull()
})

test('a place in the open near the edge of the ground is found where the ground goes on past it', () => {
  let seed = 11
  const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const block = Uint8Array.from({ length: 64 * 64 }, () => 60 + next() * 190), rgb = new Uint8Array(64 * 64 * 3).map((_, i) => block[Math.floor(i / 3)]!)
  const ground = mosaicOfGround([[30, 31]], () => rgb, 140)!, u = 16250, v = 16533 + 100
  const found = locate(levelsOf(ground), shown(ground, u, v, 466.67), 0, undefined, 466.67)!
  expect(Math.hypot(found.u - u, found.v - v)).toBeLessThanOrEqual(2)
})

test('open ground is kept by lots that touch, so a block far off leaves the rest a picture', () => {
  const blocks: [number, number][] = [[30, 31], [31, 32], [32, 32], [0, 61], [61, 19]]
  expect(groundsOf(blocks).map((g) => g.length)).toEqual([3, 1, 1])
  expect(groundsOf([])).toEqual([])
  // Together over the most kept, apart each a picture.
  expect(mosaicOfGround(blocks, () => null)).toBeNull()
  for (const group of groundsOf(blocks)) expect(mosaicOfGround(group, () => null)).not.toBeNull()
})

// The minimap with things over it: a part of its pixels is something else.
function covered(box: Box, share: number): Box {
  const rgb = box.rgb.slice()
  let seed = 3
  for (let p = 0; p < box.size * box.size; p++) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    if (seed / 2147483648 < share) rgb.fill((seed >> 8) % 256, p * 3, p * 3 + 3)
  }
  return { size: box.size, rgb }
}

test('a place being followed is kept with things over the minimap that a first look would not take', () => {
  const only = { ...twoLevels()[0]!, level: undefined }
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  // A third of the minimap covered: too little alike to take as a place with nothing known.
  const lost = startInside(() => 'anywhere', () => [only])
  expect(lost.look(pos, () => covered(shown(only, 1300, 2300), 0.3), 3000)).toBeNull()
  const score = lost.report()!.report.scores![0]!
  expect(score).toBeGreaterThan(0.6)
  expect(score).toBeLessThan(0.75)
  // The same while following: taken, a step on from the place of a moment ago.
  const inside = startInside(() => 'anywhere', () => [only])
  expect(inside.look(pos, () => shown(only, 1300, 2300), 3000)).not.toBeNull()
  const kept = inside.look(pos, () => covered(shown(only, 1303, 2300), 0.3), 3600)!
  expect(Math.abs(kept.u - 1303)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.why).toBeUndefined()
})

test('after losing the place, the level it was on is the first looked through', () => {
  const levels = twoLevels(), inside = startInside(() => 'anywhere', () => levels)
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  const noise = { size: 238, rgb: Uint8Array.from({ length: 238 * 238 * 3 }, (_, i) => (Math.floor(i / 3) * 37) % 256) }
  // Found on the lower level (at the second look through: the picture with every room comes first).
  inside.look(pos, () => shown(levels[0]!, 1300, 2300), 3000)
  expect(inside.look(pos, () => shown(levels[0]!, 1300, 2300), 6000)).toMatchObject({ level: 0 })
  // Nothing of the minimap for a look, then the character is somewhere else on that level (a jump down, a door):
  // found at the first look through, which is on the level it was on.
  expect(inside.look(pos, () => noise, 7000)).not.toBeNull() // the place of a moment ago is still shown
  expect(inside.look(pos, () => shown(levels[0]!, 1380, 2340), 9500)).toMatchObject({ level: 0 })
  expect(inside.report()!.report.lostFor).toBe(0)
})

test('a place less like the minimap is taken once every picture is looked through and none puts it elsewhere', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, inside = startInside(() => 'anywhere', () => [only])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  // A quarter of the minimap covered, and no place known: found at the width of under a roof, but not like enough to be taken from that look alone.
  const box = covered(shown(only, 1300, 2300), 0.25)
  expect(inside.look(pos, () => box, 3000)).toBeNull()
  // At the width of the open nothing is like it. With that every look is made: the next one at the first width takes the place.
  expect(inside.look(pos, () => box, 6000)).toBeNull()
  const found = inside.look(pos, () => box, 9000)!
  expect(Math.hypot(found.u - 1300, found.v - 2300)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.place!.score).toBeLessThan(0.75)
})

test('a place less like the minimap is not taken while another picture puts it elsewhere as well', () => {
  // Two levels with the same rooms a hundred yards apart: the minimap is as like the one as the other.
  const lower = twoLevels()[0]!, grey = new Float32Array(lower.grey.length)
  for (let y = 100; y < lower.height; y++) for (let x = 100; x < lower.width; x++) grey[y * lower.width + x] = lower.grey[(y - 100) * lower.width + x - 100]!
  const inside = startInside(() => 'anywhere', () => [lower, { ...lower, grey, level: 1 }])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  const box = covered(shown(lower, 1300, 2300), 0.25)
  for (let now = 3000; now <= 30000; now += 3000) expect(inside.look(pos, () => box, now)).toBeNull()
  expect(inside.report()!.report.why).toBe('not sure')
  expect(Math.max(...inside.report()!.report.scores!.map((s) => s ?? 0))).toBeGreaterThan(0.65)
})

// A level with a long room in its middle ("0.1") and the rest of it another room ("0.2"), each room as it is laid by itself, and the
// minimap as the game draws it from the long room when it leaves the other out.
function roomAlone(): { level: Mosaic; rooms: Map<string, Mosaic>; minimap: (u: number, v: number) => Box } {
  const level: Mosaic = { ...twoLevels()[0]!, level: undefined, rooms: ['0.1', '0.2'] }
  const inRoom = (x: number, y: number): boolean => x >= 240 && x < 360 && y >= 285 && y < 315
  level.owner = Uint16Array.from({ length: level.width * level.height }, (_, i) => (level.grey[i]! ? (inRoom(i % level.width, Math.floor(i / level.width)) ? 1 : 2) : 0))
  const only = (room: number): Mosaic => ({ ...level, owner: undefined, grey: level.grey.map((g, i) => (level.owner![i] === room ? g : 0)) })
  // The long room on a picture 160 yards wider than it on each side, as mosaicOfPieces lays it.
  const all = only(1), width = 120 + 320, height = 30 + 320, grey = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) grey[y * width + x] = all.grey[(y + 285 - 160) * level.width + x + 240 - 160]!
  return { level, rooms: new Map([['0.1', { u0: level.u0 + 240 - 160, v0: level.v0 + 285 - 160, width, height, grey }], ['0.2', only(2)]]), minimap: (u, v) => shown(all, u, v) }
}

test('a room the game draws alone is found on a picture of its own, and followed there', () => {
  const { level, rooms, minimap } = roomAlone(), pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  // With the level as it is, rooms and all: the minimap is too unlike it where the character is, at every look.
  const without = startInside(() => 'anywhere', () => [level])
  for (let now = 3000; now <= 15000; now += 3000) expect(without.look(pos, () => minimap(1300, 2300), now)).toBeNull()
  // With the table saying the long room is drawn without the other: found, and like its own picture.
  const inside = startInside(() => 'anywhere', () => [{ ...level, alone: roomsAlone(rooms, { '0.1': '0.2' }) }])
  let found = inside.look(pos, () => minimap(1300, 2300), 3000)
  for (let now = 6000; !found && now <= 15000; now += 3000) found = inside.look(pos, () => minimap(1300, 2300), now)
  expect(Math.hypot(found!.u - 1300, found!.v - 2300)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.place!.score).toBeGreaterThan(0.8)
  expect(inside.report()!.report.scores![0]).toBeLessThan(0.65)
  // A few yards on, half a second later: still there.
  const next = inside.look(pos, () => minimap(1304, 2301), 15600)!
  expect(Math.hypot(next.u - 1304, next.v - 2301)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.why).toBeUndefined()
})

test('a place lost in a room drawn alone is found again around where it was, on the picture of that room', () => {
  const { level, rooms, minimap } = roomAlone(), pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  const inside = startInside(() => 'anywhere', () => [{ ...level, alone: roomsAlone(rooms, { '0.1': '0.2' }) }])
  let found = null
  for (let now = 3000; !found && now <= 15000; now += 3000) found = inside.look(pos, () => minimap(1300, 2300), now)
  expect(found).not.toBeNull()
  // Lost for some seconds, then thirty yards on with dots over the minimap: too little alike for a look through the whole
  // dungeon, but found at the first look, around the last place.
  const noise = { size: 238, rgb: Uint8Array.from({ length: 238 * 238 * 3 }, (_, i) => (Math.floor(i / 3) * 37) % 256) }
  inside.look(pos, () => noise, 20000)
  const again = inside.look(pos, () => covered(minimap(1330, 2300), 0.03), 24000)
  expect(again && Math.hypot(again.u - 1330, again.v - 2300)).toBeLessThanOrEqual(1.5)
})

test('a place on the picture of a room drawn alone counts only inside that room', () => {
  const { level, rooms, minimap } = roomAlone(), alone = roomsAlone(rooms, { '0.1': '0.2' })
  expect(alone).toHaveLength(1)
  expect(locateAlone(alone, minimap(1300, 2300), 0, 300)!.score).toBeGreaterThan(0.8)
  // The minimap of the level with every room, from a place in the other room: nothing of the long room's picture is it.
  expect(locateAlone(alone, shown(level, 1150, 2150), 0, 300)).toBeNull()
  // A room the picture does not have, or no table: no rooms drawn alone.
  expect(roomsAlone(rooms, { '0.9': '0.2' })).toHaveLength(0)
  expect(roomsAlone(rooms, undefined)).toHaveLength(0)
  // As wide as in the open, those pictures are not looked through.
  expect(locateAlone(alone, minimap(1300, 2300), 0, 466.67)).toBeNull()
  // A room just like it far off is told as well: the place is not sure with it there.
  const far = new Map([...rooms, ['0.3', { ...rooms.get('0.1')!, u0: rooms.get('0.1')!.u0 + 600 }]]), both = roomsAlone(far, { '0.1': '0.2', '0.3': '0.2' })
  const found = locateAlone(both, minimap(1300, 2300), 0, 300)!
  expect([Math.round(found.u), Math.round(found.elsewhere!.u - found.u)]).toEqual([1300, 600])
  expect(locateAlone(alone, minimap(1300, 2300), 0, 300)!.elsewhere).toBeUndefined()
})

test('with the room on top left out, the one under it shows on the picture', () => {
  const flat = (grey: number): Mosaic => ({ u0: 0, v0: 0, width: 10, height: 10, grey: new Uint8Array(100).fill(grey) })
  const rooms = new Map([['0.1', flat(50)], ['0.2', flat(90)], ['0.3', flat(200)]]), middle = (left: string): number => roomsAlone(rooms, { '0.1': left })[0]!.levels.mosaic.grey[55]!
  expect([middle('0.9'), middle('0.3'), middle('0.2 0.3')]).toEqual([200, 90, 50])
})

test('the place from the flight masters is the arrow while it is fresh, at its height; the minimap goes on from there', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  const noise = { size: 238, rgb: Uint8Array.from({ length: 238 * 238 * 3 }, (_, i) => (Math.floor(i / 3) * 37) % 256) }
  // The addon tells x to the north and y to the west of the instance: u = MIDDLE_YARDS - y, v = MIDDLE_YARDS - x.
  const at = (u: number, v: number, more: Partial<Far> = {}): Position => ({ inst: { id: 36, kind: 'party', mini, far: { x: MIDDLE_YARDS - v, y: MIDDLE_YARDS - u, z: 12.5, r: 0, a: 0.2, ...more } } })
  const near = (got: { u: number; v: number } | null, u: number, v: number): boolean => !!got && Math.hypot(got.u - u, got.v - v) < 0.01

  // Fresh, while the minimap shows nothing to find: the arrow there, at its height.
  const inside = startInside(() => 'anywhere', () => [only])
  expect(inside.look(at(1300, 2300), () => noise, 3000)).toMatchObject({ u: 1300, v: 2300, z: 12.5 })
  // Missed by too much, or too old, or the player turned it off: the minimap's place, here none.
  for (const more of [{ r: 2 }, { a: 2 }]) expect(startInside(() => 'anywhere', () => [only]).look(at(1300, 2300, more), () => noise, 3000)).toBeNull()
  expect(startInside(() => 'anywhere', () => [only], () => false).look(at(1300, 2300), () => noise, 3000)).toBeNull()
  // The place of MapUtils (m) or of Dungeon Maps Navigation (n) is taken by how sure that addon says it is: up to 2 for MapUtils, 4 for
  // Dungeon Maps Navigation, against 1 for ours.
  for (const [more, taken] of [[{ m: true, r: 1.8 }, true], [{ m: true, r: 2.5 }, false], [{ n: true, r: 3.5 }, true], [{ n: true, r: 4.5 }, false], [{ r: 1.5 }, false]] as const)
    expect(near(startInside(() => 'anywhere', () => [only]).look(at(1300, 2300, more), () => noise, 3000), 1300, 2300), JSON.stringify(more)).toBe(taken)
  // From an addon that tells no age: fresh while it changes, not once it stays the same.
  const older = startInside(() => 'anywhere', () => [only])
  expect(near(older.look(at(1300, 2300, { a: undefined }), () => noise, 3000), 1300, 2300)).toBe(true)
  expect(near(older.look(at(1300, 2300, { a: undefined }), () => noise, 4000), 1300, 2300)).toBe(true)
  expect(near(older.look(at(1301, 2300, { a: undefined }), () => noise, 5000), 1301, 2300)).toBe(true)
  // The samples have its age as the app counts it and which locator found it, whether the arrow may stand on it or not.
  const told = startInside(() => 'anywhere', () => [only], () => false)
  told.look(at(1300, 2300, { a: 0.4, m: true }), () => noise, 3000)
  told.look(at(1300, 2300, { a: 0.4, m: true }), () => noise, 5000)
  expect(told.report()!.report.far).toEqual({ x: MIDDLE_YARDS - 2300, y: MIDDLE_YARDS - 1300, z: 12.5, r: 0, a: 2.4, m: true })
  // With no place, the picture and the width it looked at.
  expect(told.report()!.report).toMatchObject({ why: 'not sure', picture: 0 })
  expect(told.report()!.report.across).toBeGreaterThan(0)

  // It stops coming, with a third of the minimap covered: too little alike for a place found anew, but the search goes on
  // from where the arrow was, so the minimap's place follows it at once, a step on.
  const lost = startInside(() => 'anywhere', () => [only])
  lost.look(at(1300, 2300), () => noise, 3000)
  const pos = { inst: { id: 36, kind: 'party', mini } }
  const then = lost.look(pos, () => covered(shown(only, 1302, 2300), 0.3), 3600)
  expect(near(then, 1300, 2300)).toBe(true) // the arrow stays where it was for the moment
  expect(then!.z).toBeUndefined() // its height no longer told: the 3D view keeps the floor it was on
  const next = lost.look(pos, () => covered(shown(only, 1303, 2300), 0.3), 4200)
  expect(next && Math.hypot(next.u - 1303, next.v - 2300)).toBeLessThanOrEqual(1.5)
})

test('where the minimap is sure, the place an addon tells farther off than a few yards is not the arrow', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  const at = (u: number, v: number): Position => ({ inst: { id: 36, kind: 'party', mini, far: { x: MIDDLE_YARDS - v, y: MIDDLE_YARDS - u, z: 12.5, r: 0.3, a: 0.2 } } })
  const inside = startInside(() => 'anywhere', () => [only]), box = (): Box => shown(only, 1300, 2300)
  // Thirty yards off: the minimap's place. Ten: the addon's, with its height.
  expect(Math.hypot(inside.look(at(1330, 2300), box, 3000)!.u - 1300)).toBeLessThanOrEqual(1.5)
  expect(inside.look(at(1310, 2300), box, 3600)).toMatchObject({ u: 1310, v: 2300, z: 12.5 })
  // It stops coming: the minimap goes on from its own place, not from the addon's.
  expect(Math.hypot(inside.look({ inst: { id: 36, kind: 'party', mini } }, box, 4200)!.u - 1300)).toBeLessThanOrEqual(1.5)
})

test('a place lost is looked for around where it was, where a lesser likeness is enough', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, inside = startInside(() => 'anywhere', () => [only])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  expect(inside.look(pos, () => shown(only, 1300, 2300), 3000)).not.toBeNull()
  // Ten seconds on and fifty yards away, a quarter of the minimap covered: a first look would not take it (the test above).
  const found = inside.look(pos, () => covered(shown(only, 1340, 2330), 0.25), 13000)!
  expect(Math.hypot(found.u - 1340, found.v - 2330)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.place!.score).toBeLessThan(0.75)
})

test('a place found by a look longer than a place is kept is still followed at the next look', () => {
  const only = { ...twoLevels()[0]!, level: undefined }, inside = startInside(() => 'anywhere', () => [only])
  const pos = { inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size: 238, zoom: 0 } } }
  let clock = 0
  const slow = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 5000))
  expect(inside.look(pos, () => shown(only, 1300, 2300), 3000)).not.toBeNull()
  const spent = clock - 5000
  slow.mockRestore()
  // Too little alike for anything but a place being followed.
  const next = inside.look(pos, () => covered(shown(only, 1303, 2300), 0.32), 3000 + spent + 500)!
  expect(Math.abs(next.u - 1303)).toBeLessThanOrEqual(1.5)
  expect(inside.report()!.report.place!.score).toBeLessThan(0.65)
})

test('a loading screen is not looked for, and says so', () => {
  // Two plain bands, as the edge of a room or a coast would be.
  const size = 238, rgb = new Uint8Array(size * size * 3)
  for (let i = 0; i < size * size; i++) rgb.set(i < size * size * 0.66 ? [52, 42, 36] : [120, 40, 36], i * 3)
  const only = { ...twoLevels()[0]!, level: undefined }, inside = startInside(() => 'anywhere', () => [only])
  expect(inside.look({ inst: { id: 36, kind: 'party', mini: { x: 2408, y: 187, size, zoom: 0 } } }, () => ({ size, rgb }), 3000)).toBeNull()
  expect(inside.report()!.report.why).toBe('screen not read')
  // One small room on black, its arrow covered, is a minimap all the same.
  const room = new Uint8Array(size * size * 3)
  for (let y = 80; y < 130; y++) for (let x = 100; x < 150; x++) room.fill(150, (y * size + x) * 3, (y * size + x) * 3 + 3)
  expect(noMinimap({ size, rgb: room })).toBe(false)
})

test('on a picture too large to try every corner in full, the place is found the same', () => {
  const width = 3200, height = 3200, grey = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) grey[y * width + x] = 40 + ((Math.imul(Math.floor(x / 14) * 73856093 ^ Math.floor(y / 14) * 19349663, 2654435761) >>> 16) % 200)
  const ground: Mosaic = { u0: 5000, v0: 7000, width, height, grey, open: true }
  const found = locate(levelsOf(ground), covered(shown(ground, 7311, 8642, 466.67), 0.1), 0, undefined, 466.67)!
  expect(Math.hypot(found.u - 7311, found.v - 8642)).toBeLessThanOrEqual(2)
})
